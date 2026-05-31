'use client'

import React, { useEffect, useRef, useCallback, useState } from 'react'
import { useInterview } from '@/contexts/interview-context'
import { TypewriterText } from '@/components/typewriter-text'
import { Languages, Share, User, Sparkles, TrendingUp, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'

interface TranscriptSidebarProps {
  isListening: boolean
  transcript: string
  interimTranscript: string
  resetTranscript: () => void
  language: 'en-US' | 'vi-VN'
  setLanguage: (lang: 'en-US' | 'vi-VN') => void
  startListening: () => void
  stopListening: () => void
  onClose?: () => void
}

export function TranscriptSidebar({
  isListening,
  transcript,
  interimTranscript,
  resetTranscript,
  language,
  setLanguage,
  startListening,
  stopListening,
  onClose,
}: TranscriptSidebarProps) {
  const router = useRouter()
  const { session, addMessage, updateMessage, updateMetrics, endSession } = useInterview()
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const spokenMessagesRef = useRef<Set<string>>(new Set())
  const scrollRef = useRef<HTMLDivElement>(null)

  // MediaRecorder Refs & States
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const isSilentSubmitRef = useRef(false)
  const streamRef = useRef<MediaStream | null>(null)
  const [isProcessingAudio, setIsProcessingAudio] = useState(false)

  // Speech synthesis configuration
  const speakMessage = useCallback((text: string) => {
    if ('speechSynthesis' in window) {
      const speak = () => {
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = language
        
        const voices = window.speechSynthesis.getVoices()
        const voicePrefix = language === 'vi-VN' ? 'vi' : 'en'
        const suitableVoice = voices.find(v => v.lang === language && (v.name.includes('Google') || v.name.includes('Natural'))) 
          || voices.find(v => v.lang === language)
          || voices.find(v => v.lang.startsWith(voicePrefix))

        if (suitableVoice) {
          utterance.voice = suitableVoice
        }
        
        utterance.onstart = () => {
          stopListening()
        }

        utterance.onend = () => {
          setTimeout(() => {
            startListening()
          }, 500)
        }

        utterance.onerror = () => {
          startListening()
        }
        
        window.speechSynthesis.cancel()
        stopListening()
        window.speechSynthesis.speak(utterance)
      }

      if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = () => {
          speak()
          window.speechSynthesis.onvoiceschanged = null
        }
      } else {
        speak()
      }
    }
  }, [language, stopListening, startListening])

  // Speak new assistant messages
  useEffect(() => {
    if (!session?.messages || session.messages.length === 0) return

    const latestMessage = session.messages[session.messages.length - 1]
    
    if (latestMessage.role === 'assistant' && !spokenMessagesRef.current.has(latestMessage.id)) {
      spokenMessagesRef.current.add(latestMessage.id)
      speakMessage(latestMessage.content)
    }
  }, [session?.messages, speakMessage])

  // Start recording audio
  const startRecording = useCallback(async () => {
    try {
      console.log('[Recorder] Requesting microphone stream...')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' })
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = async () => {
        console.log('[Recorder] MediaRecorder stopped.')
        
        // Stop all tracks on the stream to release the mic
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop())
          streamRef.current = null
        }

        if (isSilentSubmitRef.current) {
          isSilentSubmitRef.current = false
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
          await processAudioAndSubmit(audioBlob)
        } else {
          console.log('[Recorder] Discarding audio chunk (not a silent submit).')
        }
      }

      mediaRecorder.start()
      console.log('[Recorder] MediaRecorder started.')
    } catch (err) {
      console.error('[Recorder] Failed to start MediaRecorder:', err)
    }
  }, [session?.id])

  // Stop recording audio
  const stopRecording = useCallback((isSilence = false) => {
    isSilentSubmitRef.current = isSilence
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
  }, [])

  // Sync MediaRecorder with isListening state
  useEffect(() => {
    if (isListening) {
      startRecording()
    } else {
      stopRecording(isSilentSubmitRef.current)
    }

    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop()
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [isListening, startRecording, stopRecording])

  // Send audio to Whisper API and then submit the final answer
  const processAudioAndSubmit = async (audioBlob: Blob) => {
    // Get the browser transcript we accumulated
    const browserText = (transcript + ' ' + interimTranscript).trim()
    const userMessageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // If we have browser text, add it to the UI immediately so the user sees it without latency
    if (browserText) {
      console.log('[UI] Instantly displaying browser transcript:', browserText)
      addMessage({
        id: userMessageId,
        role: 'user',
        content: browserText,
        timestamp: new Date()
      })
    }

    try {
      setIsProcessingAudio(true)
      console.log('[API] Transcribing audio blob with Whisper API...')
      
      const formData = new FormData()
      formData.append('file', audioBlob, 'audio.webm')

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/interviews';
      
      // 1. Send audio to transcribe endpoint (Whisper)
      const transcribeResponse = await fetch(`${baseUrl}/${session?.id}/transcribe`, {
        method: 'POST',
        body: formData,
      });

      if (!transcribeResponse.ok) {
        throw new Error('Transcription failed');
      }

      const transcribeData = await transcribeResponse.json();
      const whisperText = transcribeData.text;
      console.log('[API] Received Whisper transcription:', whisperText);

      let finalUserText = browserText;

      if (whisperText && whisperText.trim() !== '') {
        finalUserText = whisperText;
        if (browserText) {
          // Update the existing user message in the UI with Whisper's more accurate text!
          console.log('[UI] Updating message with corrected Whisper text')
          updateMessage(userMessageId, whisperText);
        } else {
          // If there was no browser text, add the message now
          addMessage({
            id: userMessageId,
            role: 'user',
            content: whisperText,
            timestamp: new Date()
          });
        }
      } else if (!browserText) {
        console.warn('[API] Both browser and Whisper transcriptions are empty');
        resetTranscript()
        setIsProcessingAudio(false)
        startListening()
        return
      }

      // 2. Send answer to server to get AI response
      console.log('[API] Sending answer to server:', finalUserText)
      const response = await fetch(`${baseUrl}/${session?.id}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer: finalUserText })
      });
      const data = await response.json();
      
      if (response.ok) {
        if (data.status === 'completed') {
          console.log('[API] Interview completed received:', data)
          const concludedText = typeof data.message === 'string'
            ? data.message
            : (data.message?.content || 'Interview has concluded. Thank you!');
          
          if (data.message && typeof data.message !== 'string') {
            addMessage({
              id: data.message.id || `msg_${Date.now()}_concluded`,
              role: 'assistant',
              content: concludedText,
              timestamp: new Date(data.message.createdAt || Date.now())
            });
          } else {
            addMessage({
              id: `msg_${Date.now()}_concluded`,
              role: 'assistant',
              content: concludedText,
              timestamp: new Date()
            });
          }

          if (data.evaluation) {
            const mapScore = (score: number) => (score || 0) * 10;
            updateMetrics({
              technicalSkill: mapScore(data.evaluation.technical_score),
              communication: mapScore(data.evaluation.communication_score),
              confidence: mapScore(data.evaluation.confidence_score),
            });
          }

          stopListening();
          setTimeout(() => {
            endSession();
            router.push('/interview/report');
          }, 6000);
          return;
        }

        if (data.message) {
          const aiResponseText = typeof data.message === 'string' ? data.message : data.message.content;
          
          if (data.evaluation) {
            const mapScore = (score: number) => (score || 0) * 10;
            updateMetrics({
              technicalSkill: mapScore(data.evaluation.technical_score),
              communication: mapScore(data.evaluation.communication_score),
              confidence: mapScore(data.evaluation.confidence_score),
            });
          }
          
          addMessage({
            id: data.message.id || `msg_${Date.now()}_ai`,
            role: 'assistant',
            content: aiResponseText,
            timestamp: new Date(data.message.createdAt || Date.now())
          });
        }
      } else {
        console.error('API Error:', data);
        startListening()
      }
    } catch (error) {
      console.error('API call error:', error)
      startListening()
    } finally {
      setIsProcessingAudio(false)
      resetTranscript()
    }
  }

  // Silence detection & answer submission
  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    if (transcript || interimTranscript) {
      timeoutRef.current = setTimeout(() => {
        const fullText = (transcript + ' ' + interimTranscript).trim()
        if (fullText) {
          console.log('[Silence] Detected silence, stopping recorders and transcribing...')
          isSilentSubmitRef.current = true
          stopListening()
        }
      }, 1500) // 1.5-second silence detection
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [transcript, interimTranscript, stopListening])

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [session?.messages, transcript, interimTranscript, isProcessingAudio])

  // Format message timestamps
  const formatTime = (dateInput?: Date | string) => {
    if (!dateInput) return '12:00'
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
  }

  return (
    <div className="w-80 bg-background border-l border-border flex flex-col h-full shrink-0 select-none">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-border">
        <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
          Live Transcript
        </h3>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-card/60 border border-border/60 rounded-lg px-2 py-1">
            <Languages className="w-3.5 h-3.5 text-muted-foreground" />
            <select
              className="bg-transparent text-xs outline-none border-none cursor-pointer text-foreground font-medium"
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'en-US' | 'vi-VN')}
            >
              <option value="en-US">EN</option>
              <option value="vi-VN">VI</option>
            </select>
          </div>
          <button 
            className="text-muted-foreground hover:text-foreground transition-colors p-1"
            onClick={() => alert('Share transcript feature is coming soon')}
          >
            <Share className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages / Chat Bubbles */}
      <div className="flex-1 p-6 overflow-y-auto min-h-0 scroll-smooth space-y-6" ref={scrollRef}>
        <div className="flex flex-col gap-6">
          {session?.messages.map((msg) => (
            <div 
              key={msg.id} 
              className={`flex flex-col space-y-1.5 max-w-[85%] ${
                msg.role === 'user' ? 'self-end items-end' : 'self-start items-start'
              }`}
            >
              {/* Message Header */}
              <div className={`flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground tracking-widest uppercase ${
                msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
              }`}>
                {msg.role === 'user' ? (
                  <>
                    <User className="w-3 h-3 text-indigo-400" />
                    <span>You</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3 text-emerald-400" />
                    <span>AI Interviewer</span>
                  </>
                )}
                <span className="text-muted-foreground/60 font-normal px-1">•</span>
                <span className="font-normal text-muted-foreground/60">{formatTime(msg.timestamp)}</span>
              </div>

              {/* Message Body */}
              <div className={`rounded-2xl p-3.5 text-[15px] leading-relaxed border ${
                msg.role === 'user'
                  ? 'bg-indigo-600/15 border-indigo-500/20 text-indigo-100 rounded-tr-none'
                  : 'bg-[#13162b]/85 border-border/40 text-foreground/90 rounded-tl-none'
              }`}>
                {msg.role === 'assistant' ? (
                  <TypewriterText text={msg.content} speed={15} />
                ) : (
                  msg.content
                )}
              </div>
            </div>
          ))}

          {/* Current Live Transcribing Bubble */}
          {(transcript || interimTranscript) && (
            <div className="flex flex-col space-y-1.5 max-w-[85%] self-end items-end animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-1.5 flex-row-reverse text-[10px] font-bold text-muted-foreground tracking-widest uppercase">
                <span className="flex h-1.5 w-1.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-indigo-500"></span>
                </span>
                <span>Transcribing...</span>
              </div>
              <div className="rounded-2xl rounded-tr-none p-3.5 text-[15px] leading-relaxed border border-dashed border-indigo-500/30 bg-indigo-500/5 text-indigo-200/80 italic">
                "{(transcript + ' ' + interimTranscript).trim()}"
              </div>
            </div>
          )}

          {/* Whisper API Loading State */}
          {isProcessingAudio && (
            <div className="flex flex-col space-y-1.5 max-w-[85%] self-end items-end animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-1.5 flex-row-reverse text-[10px] font-bold text-muted-foreground tracking-widest uppercase">
                <span className="flex h-1.5 w-1.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                </span>
                <span>OpenAI Transcribing...</span>
              </div>
              <div className="rounded-2xl rounded-tr-none p-3.5 text-[15px] leading-relaxed border border-dashed border-emerald-500/30 bg-emerald-500/5 text-emerald-200/80 italic">
                "Processing audio for higher accuracy..."
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
