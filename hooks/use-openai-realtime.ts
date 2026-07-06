'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

export interface UseOpenAIRealtimeOptions {
  sessionId: string
  isMuted?: boolean
  language?: 'en-US' | 'vi-VN'
  onUserMessage?: (text: string) => void
  onAIMessage?: (text: string) => void
  onConnectionChange?: (state: string) => void
  onMuteChange?: (muted: boolean) => void
  onError?: (error: any) => void
}

export function useOpenAIRealtime({
  sessionId,
  isMuted = false,
  language = 'en-US',
  onUserMessage,
  onAIMessage,
  onConnectionChange,
  onMuteChange,
  onError
}: UseOpenAIRealtimeOptions) {
  const [status, setStatus] = useState<string>('disconnected') // disconnected, connecting, connected, error
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [aiTranscript, setAiTranscript] = useState('')
  const [userTranscript, setUserTranscript] = useState('')

  const pcRef = useRef<RTCPeerConnection | null>(null)
  const dcRef = useRef<RTCDataChannel | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const audioElRef = useRef<HTMLAudioElement | null>(null)
  const audioTrackRef = useRef<MediaStreamTrack | null>(null)
  const isSpeakingRef = useRef(false)
  const recognitionRef = useRef<any>(null)
  const finalTranscriptRef = useRef('')
  const languageRef = useRef(language)
  languageRef.current = language

  // Debounce timer for speech_stopped — prevents premature finalization when user pauses mid-sentence
  const speechStopDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Cooling-off state — true while AI audio is still playing through speakers (echo suppression)
  const coolingOffRef = useRef(false)
  // Fallback timer for cooling-off period
  const coolingOffTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Flag to check if we stopped the SpeechRecognition intentionally (when debounce expires)
  const isIntentionalStopRef = useRef(false)
  // Flag to track if the current AI speaking turn was interrupted by the user
  const wasInterruptedRef = useRef(false)
  const instructionsRef = useRef('')

  // Create refs for callbacks to avoid re-triggering effects/recreating callbacks on inline definition changes
  const onUserMessageRef = useRef(onUserMessage)
  onUserMessageRef.current = onUserMessage

  const onAIMessageRef = useRef(onAIMessage)
  onAIMessageRef.current = onAIMessage

  const onConnectionChangeRef = useRef(onConnectionChange)
  onConnectionChangeRef.current = onConnectionChange

  const onMuteChangeRef = useRef(onMuteChange)
  onMuteChangeRef.current = onMuteChange

  const onErrorRef = useRef(onError)
  onErrorRef.current = onError

  const updateSessionConfig = useCallback((updates: Record<string, any> = {}) => {
    if (!dcRef.current || dcRef.current.readyState !== 'open') {
      console.warn('[Realtime] Cannot update session config, data channel is not open')
      return
    }

    if (updates.instructions !== undefined) {
      instructionsRef.current = updates.instructions
    }

    const turnDetectionConfig = {
      type: 'server_vad',
      threshold: 0.85,            // Higher threshold = less sensitive to noise/echo
      prefix_padding_ms: 500,     // More padding before speech start = capture full utterance
      silence_duration_ms: 2000,  // 2s silence before ending turn = naturally paced
      create_response: false      // Don't auto-respond — we trigger manually after evaluate-turn
    }

    const sessionUpdate: any = {
      type: 'session.update',
      session: {
        type: 'realtime',
        modalities: ['text', 'audio'],
        audio: {
          input: {
            transcription: {
              model: 'whisper-1'
            },
            turn_detection: turnDetectionConfig
          },
          output: {
            voice: 'alloy'
          }
        },
        ...updates
      }
    }

    if (instructionsRef.current) {
      sessionUpdate.session.instructions = instructionsRef.current
    }

    dcRef.current.send(JSON.stringify(sessionUpdate))
    console.log('[Realtime] Sent session.update configuration:', JSON.stringify(sessionUpdate, null, 2))
  }, [])

  // Force isListening to false if muted
  useEffect(() => {
    if (isMuted) {
      setIsListening(false)
    }
  }, [isMuted])

  // Sync mute state with local microphone track, WebRTC senders, and browser SpeechRecognition
  useEffect(() => {
    const shouldBeEnabled = !isMuted && !isSpeaking
    // console.log('[Realtime] Syncing microphone enabled state to:', shouldBeEnabled, '(isMuted:', isMuted, 'isSpeaking:', isSpeaking, ')')

    // 1. Mute/unmute local stream tracks (WebRTC handles this directly at packet level, no need to detach tracks)
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = shouldBeEnabled
      })
    }

    // 2. Mute/unmute WebRTC RTCRtpSenders directly to ensure no packets leak
    if (pcRef.current) {
      pcRef.current.getSenders().forEach((sender) => {
        if (sender.track && sender.track.kind === 'audio') {
          sender.track.enabled = shouldBeEnabled
        }
      })
    }

    // 3. Abort local browser SpeechRecognition if muted or AI is speaking to prevent transcribing AI speech
    if (!shouldBeEnabled) {
      if (recognitionRef.current) {
        console.log('[Realtime] Muting: Aborting active browser SpeechRecognition to prevent self-recording')
        try {
          finalTranscriptRef.current = ''
          setUserTranscript('')
          isIntentionalStopRef.current = true
          recognitionRef.current.abort()
        } catch (e) { /* ignore */ }
      }
    }
  }, [isMuted, isSpeaking])

  // Dynamically update session instructions when language changes
  useEffect(() => {
    if (status !== 'connected' || !dcRef.current || dcRef.current.readyState !== 'open') {
      return
    }

    console.log('[Realtime] Language changed to:', language, '. Fetching new instructions...')
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/interviews'

    fetch(`${backendUrl}/${sessionId}/instructions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language })
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch new instructions')
        return res.json()
      })
      .then((data) => {
        if (data.instructions && dcRef.current && dcRef.current.readyState === 'open') {
          updateSessionConfig({ instructions: data.instructions })
          console.log('[Realtime] Sent session.update with new instructions for language:', language)
        }
      })
      .catch((err) => {
        console.error('[Realtime] Failed to update instructions on language change:', err)
      })
  }, [language, status, sessionId, updateSessionConfig])

  // Clean up resources
  const endSession = useCallback(() => {
    console.log('[Realtime] Ending OpenAI Realtime session...')

    // Clear debounce and cooling-off timers
    if (speechStopDebounceRef.current) {
      clearTimeout(speechStopDebounceRef.current)
      speechStopDebounceRef.current = null
    }
    if (coolingOffTimerRef.current) {
      clearTimeout(coolingOffTimerRef.current)
      coolingOffTimerRef.current = null
    }
    coolingOffRef.current = false

    // Stop browser SpeechRecognition
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort()
      } catch (e) { /* ignore */ }
      recognitionRef.current = null
    }

    if (dcRef.current) {
      dcRef.current.close()
      dcRef.current = null
    }

    if (pcRef.current) {
      pcRef.current.close()
      pcRef.current = null
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop())
      localStreamRef.current = null
    }

    if (audioElRef.current) {
      audioElRef.current.pause()
      audioElRef.current.srcObject = null
      audioElRef.current.remove() // Remove from DOM
      audioElRef.current = null
    }

    setIsListening(false)
    setIsSpeaking(false)
    setStatus('disconnected')
    if (onConnectionChangeRef.current) {
      onConnectionChangeRef.current('disconnected')
    }
  }, [])

  // Establish WebRTC connection
  const startSession = useCallback(async (lang?: 'en-US' | 'vi-VN') => {
    try {
      setStatus('connecting')
      if (onConnectionChangeRef.current) {
        onConnectionChangeRef.current('connecting')
      }
      console.log('[Realtime] Requesting ephemeral token from backend for session:', sessionId, 'with language:', lang)

      const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/interviews'

      // 1. Fetch ephemeral token from backend
      const tokenResponse = await fetch(`${backendUrl}/${sessionId}/realtime-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: lang })
      })

      if (!tokenResponse.ok) {
        throw new Error(`Failed to fetch session token: ${tokenResponse.statusText}`)
      }

      const tokenData = await tokenResponse.json()
      const EPHEMERAL_KEY = tokenData.client_secret?.value || tokenData.value
      if (!EPHEMERAL_KEY) {
        throw new Error('No client secret returned from OpenAI sessions API')
      }

      console.log('[Realtime] Received ephemeral token, initializing WebRTC...')

      // 2. Create peer connection
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      })
      pcRef.current = pc

      // 3. Set up remote audio element
      const audioEl = document.createElement('audio')
      audioEl.autoplay = true
      audioEl.muted = false
      audioEl.volume = 1.0
      // Do NOT set display = 'none' as some browsers suspend media playback for non-rendered elements.
      // An <audio> element without the 'controls' attribute is already completely invisible in the layout.
      audioEl.setAttribute('playsinline', 'true')
      document.body.appendChild(audioEl) // Append to body to ensure it plays in all browsers
      audioElRef.current = audioEl

      pc.ontrack = (event) => {
        console.log('[Realtime] Received remote audio track from OpenAI')
        const remoteStream = event.streams[0] || new MediaStream([event.track])
        audioEl.srcObject = remoteStream

        // Explicitly trigger play to handle browser autoplay policies
        audioEl.play().then(() => {
          console.log('[Realtime] Remote audio track playing successfully')
        }).catch((err) => {
          console.error('[Realtime] Autoplay blocked or failed for remote audio track:', err)
        })
      }

      // 4. Capture microphone stream
      console.log('[Realtime] Capturing microphone stream...')
      const localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 24000,
          channelCount: 1
        }
      })
      localStreamRef.current = localStream
      const audioTrack = localStream.getAudioTracks()[0]
      audioTrackRef.current = audioTrack

      // Sync initial mute state
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = !isMuted
      })

      // Add local track to peer connection (remains attached, muted dynamically via enabled = false/true)
      localStream.getTracks().forEach((track) => {
        pc.addTrack(track, localStream)
      })

      // 5. Create data channel for OpenAI events
      const dc = pc.createDataChannel('oai-events')
      dcRef.current = dc

      let initialUpdateSent = false
      const sendInitialSessionUpdate = () => {
        if (initialUpdateSent) return
        if (dc.readyState !== 'open' || pc.connectionState !== 'connected') return

        initialUpdateSent = true

        updateSessionConfig()

        setStatus('connected')
        if (onConnectionChangeRef.current) {
          onConnectionChangeRef.current('connected')
        }
      }

      dc.addEventListener('open', () => {
        console.log('[Realtime] Data channel opened')
        sendInitialSessionUpdate()
      })

      pc.addEventListener('connectionstatechange', () => {
        console.log('[Realtime] PeerConnection state changed to:', pc.connectionState)
        if (pc.connectionState === 'connected') {
          sendInitialSessionUpdate()
        }
      })

      dc.addEventListener('message', (event) => {
        try {
          const oaiEvent = JSON.parse(event.data)
          // console.log('[Realtime] Server event:', oaiEvent.type)

          switch (oaiEvent.type) {
            case 'response.created': {
              console.log('[Realtime] AI response generation started')
              setIsSpeaking(true)
              isSpeakingRef.current = true
              break
            }

            case 'input_audio_buffer.speech_started': {
              // ECHO SUPPRESSION: Skip if we are in cooling-off period (likely echo from AI speaker)
              if (coolingOffRef.current) {
                console.log('[Realtime] Ignoring speech_started because we are in cooling-off')
                break
              }

              console.log('[Realtime] User speech started detected (VAD)')

              // Cancel any pending speech_stopped debounce — user resumed speaking
              if (speechStopDebounceRef.current) {
                clearTimeout(speechStopDebounceRef.current)
                speechStopDebounceRef.current = null
                console.log('[Realtime] Cancelled speech_stopped debounce (user resumed speaking)')
                break
              }

              setIsListening(true)
              setUserTranscript('') // Clear previous transcript for new speech turn
              finalTranscriptRef.current = ''

              // Handle user interrupting AI (barge-in)
              if (isSpeakingRef.current) {
                console.log('[Realtime] User interrupted AI. Pausing playback and cancelling response.')
                wasInterruptedRef.current = true
                if (audioElRef.current) {
                  audioElRef.current.pause()
                  audioElRef.current.currentTime = 0
                }
                setIsSpeaking(false)
                isSpeakingRef.current = false

                if (dcRef.current && dcRef.current.readyState === 'open') {
                  dcRef.current.send(JSON.stringify({ type: 'response.cancel' }))
                  console.log('[Realtime] Sent response.cancel to OpenAI (AI was speaking)')
                }
              }

              // Start browser SpeechRecognition for live bubble transcription only
              try {
                const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
                if (SpeechRecognition) {
                  // Abort previous instance if any
                  if (recognitionRef.current) {
                    try { recognitionRef.current.abort() } catch (e) { /* ignore */ }
                  }

                  isIntentionalStopRef.current = false
                  const recognition = new SpeechRecognition()
                  recognition.lang = languageRef.current || 'en-US'
                  recognition.interimResults = true
                  recognition.continuous = true
                  recognition.maxAlternatives = 1

                  recognition.onresult = (e: any) => {
                    let interim = ''
                    let final = ''
                    for (let i = 0; i < e.results.length; i++) {
                      const result = e.results[i]
                      if (result.isFinal) {
                        final += result[0].transcript
                      } else {
                        interim += result[0].transcript
                      }
                    }
                    if (final) {
                      finalTranscriptRef.current += final
                    }
                    // Show accumulated final + current interim as live transcript
                    setUserTranscript((finalTranscriptRef.current + ' ' + interim).trim())
                  }

                  recognition.onerror = (e: any) => {
                    if (e.error !== 'aborted' && e.error !== 'no-speech') {
                      console.warn('[SpeechRecognition] Error:', e.error)
                    }
                  }

                  recognition.onend = () => {
                    if (recognitionRef.current !== recognition) {
                      console.log('[SpeechRecognition] Ignored onend from obsolete instance')
                      return
                    }

                    console.log('[SpeechRecognition] onend fired. Intentional:', isIntentionalStopRef.current)

                    if (isIntentionalStopRef.current) {
                      isIntentionalStopRef.current = false
                    } else {
                      // Unintentional stop: restart to keep listening for live bubble
                      if (pcRef.current && pcRef.current.connectionState === 'connected' && !isSpeakingRef.current && !coolingOffRef.current) {
                        console.log('[SpeechRecognition] Unintentional stop. Restarting SpeechRecognition to continue listening...')
                        try {
                          recognition.start()
                        } catch (e) {
                          console.warn('[SpeechRecognition] Failed to restart:', e)
                        }
                      }
                    }
                  }

                  recognition.start()
                  recognitionRef.current = recognition
                  console.log('[SpeechRecognition] Started with lang:', recognition.lang)
                } else {
                  console.warn('[SpeechRecognition] Not supported in this browser')
                }
              } catch (e) {
                console.warn('[SpeechRecognition] Failed to start:', e)
              }
              break
            }

            case 'input_audio_buffer.speech_stopped': {
              console.log('[Realtime] User speech stopped (VAD) — starting 2s debounce before finalizing')

              // DEBOUNCE: Wait 2s before finalizing — if user resumes speaking, cancel
              if (speechStopDebounceRef.current) {
                clearTimeout(speechStopDebounceRef.current)
              }

              speechStopDebounceRef.current = setTimeout(() => {
                speechStopDebounceRef.current = null
                console.log('[Realtime] Debounce expired — finalizing user speech turn')
                setIsListening(false)

                // Stop browser SpeechRecognition — this triggers onend
                if (recognitionRef.current) {
                  try {
                    isIntentionalStopRef.current = true
                    recognitionRef.current.stop()
                  } catch (e) { /* ignore */ }
                }
              }, 2000)

              break
            }

            case 'conversation.item.input_audio_transcription.completed': {
              const transcript = oaiEvent.transcript?.trim()
              console.log('[Realtime] Server transcription completed event received. Transcript:', transcript)
              if (transcript) {
                console.log('[Realtime] Finalizing user speech turn with Whisper transcript:', transcript)
                setUserTranscript(transcript)
                if (onUserMessageRef.current) {
                  onUserMessageRef.current(transcript)
                }
                // Clear live bubble after message is added
                setTimeout(() => {
                  setUserTranscript('')
                }, 300)
                finalTranscriptRef.current = ''
              }
              break
            }

            case 'response.output_audio_transcript.delta': {
              const delta = oaiEvent.delta
              if (delta) {
                setAiTranscript((prev) => prev + delta)
                setIsSpeaking(true)
                isSpeakingRef.current = true

                // Resume audio element playback if it was paused by user speaking (VAD interrupt)
                if (audioElRef.current && audioElRef.current.paused) {
                  audioElRef.current.play().catch((err) => {
                    console.log('[Realtime] Failed to resume audio playback on delta (autoplay check):', err)
                  })
                }
              }
              break
            }

            case 'response.output_audio_transcript.done': {
              const fullText = oaiEvent.transcript?.trim()
              if (fullText) {
                console.log('[Realtime] AI transcript completed:', fullText)
                if (onAIMessageRef.current) {
                  onAIMessageRef.current(fullText)
                }
              }
              break
            }

            case 'response.done': {
              console.log('[Realtime] AI finished response turn (server side)')
              setAiTranscript('') // Reset current streaming delta container

              if (wasInterruptedRef.current) {
                console.log('[Realtime] AI turn was interrupted by user, skipping cooling-off.')
                wasInterruptedRef.current = false
                isSpeakingRef.current = false
                setIsSpeaking(false)
                break
              }

              // SMART COOLING-OFF: Monitor audio element to know when client-side playback
              // actually finishes, then add extra buffer for echo to dissipate.
              coolingOffRef.current = true
              console.log('[Realtime] Cooling-off started (waiting for audio playback to finish)')

              const finishCoolingOff = () => {
                // Add 1.5s extra buffer after audio stops for echo to dissipate
                if (coolingOffTimerRef.current) {
                  clearTimeout(coolingOffTimerRef.current)
                }
                coolingOffTimerRef.current = setTimeout(() => {
                  coolingOffTimerRef.current = null
                  coolingOffRef.current = false
                  isSpeakingRef.current = false // Sync ref
                  setIsSpeaking(false) // Sync React state
                  console.log('[Realtime] Cooling-off finished — microphone unmuted')
                }, 1500)
              }

              // Listen for audio element pause/ended to detect actual playback completion
              const audioEl = audioElRef.current
              if (audioEl) {
                const onAudioPause = () => {
                  console.log('[Realtime] Audio element paused/ended — finishing cooling-off')
                  audioEl.removeEventListener('pause', onAudioPause)
                  audioEl.removeEventListener('ended', onAudioPause)
                  finishCoolingOff()
                }
                audioEl.addEventListener('pause', onAudioPause)
                audioEl.addEventListener('ended', onAudioPause)

                // If audio is already paused (e.g., very short response), finish immediately
                if (audioEl.paused) {
                  audioEl.removeEventListener('pause', onAudioPause)
                  audioEl.removeEventListener('ended', onAudioPause)
                  finishCoolingOff()
                }
              } else {
                // No audio element — just use fixed delay
                finishCoolingOff()
              }

              // FALLBACK: Maximum 8s cooling-off in case audio events never fire
              setTimeout(() => {
                if (coolingOffRef.current) {
                  console.log('[Realtime] Fallback: Force-ending cooling-off after 8s')
                  coolingOffRef.current = false
                  isSpeakingRef.current = false // Sync ref
                  if (coolingOffTimerRef.current) {
                    clearTimeout(coolingOffTimerRef.current)
                    coolingOffTimerRef.current = null
                  }
                  setIsSpeaking(false) // Sync React state
                }
              }, 8000)

              break
            }

            case 'session.updated': {
              console.log('[Realtime] Session config updated by OpenAI:', JSON.stringify(oaiEvent.session, null, 2))
              break
            }

            case 'session.created': {
              console.log('[Realtime] Session created by server')
              break
            }

            case 'error': {
              const errMsg = oaiEvent.error?.message || ''
              const isBenignCancelError = errMsg.includes('cancel') || errMsg.includes('active response') || errMsg.includes('cancellation')
              if (isBenignCancelError) {
                console.log('[Realtime] Benign cancellation error from server (ignored):', errMsg)
              } else {
                // Use console.log for high visibility to bypass console filters, and trigger onError callback
                console.log('[Realtime] ⚠️ OpenAI Error Event:', JSON.stringify(oaiEvent.error, null, 2))
                console.log(`[Realtime] ⚠️ OpenAI Error Detail: [${oaiEvent.error?.code || 'unknown_code'}] ${oaiEvent.error?.message || 'No message'}`)
                if (onErrorRef.current) {
                  onErrorRef.current(oaiEvent.error)
                }
              }
              setIsSpeaking(false)
              isSpeakingRef.current = false
              break
            }

            default:
              break
          }
        } catch (err) {
          console.error('[Realtime] Error parsing event message:', err)
        }
      })

      // 6. Generate local offer and SDP negotiation
      console.log('[Realtime] Generating SDP Offer...')
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)

      const sdpUrl = 'https://api.openai.com/v1/realtime/calls'

      const sdpResponse = await fetch(sdpUrl, {
        method: 'POST',
        body: offer.sdp,
        headers: {
          'Authorization': `Bearer ${EPHEMERAL_KEY}`,
          'Content-Type': 'application/sdp'
        }
      })

      if (!sdpResponse.ok) {
        const errSdp = await sdpResponse.text()
        console.error('[Realtime] OpenAI SDP response error:', errSdp)
        throw new Error(`OpenAI SDP negotiation failed: ${sdpResponse.statusText}`)
      }

      const answerSdp = await sdpResponse.text()
      console.log('[Realtime] SDP negotiation successful, setting remote description...')
      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp })
      console.log('[Realtime] OpenAI Realtime WebRTC connection established')

    } catch (err) {
      console.error('[Realtime] Failed to connect to OpenAI Realtime:', err)
      setStatus('error')
      if (onConnectionChangeRef.current) {
        onConnectionChangeRef.current('error')
      }
      endSession()
    }
  }, [sessionId, isMuted, endSession])

  const sendClientEvent = useCallback((event: any) => {
    if (dcRef.current && dcRef.current.readyState === 'open') {
      dcRef.current.send(JSON.stringify(event))
      console.log('[Realtime] Sent client event:', event.type)
    } else {
      console.warn('[Realtime] Cannot send client event, data channel is not open')
    }
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      endSession()
    }
  }, [endSession])

  return {
    status,
    isListening: isListening && !isMuted,
    isSpeaking,
    aiTranscript,
    userTranscript,
    startSession,
    endSession,
    sendClientEvent
  }
}
