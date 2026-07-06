'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useInterview } from '@/contexts/interview-context'
import { VideoPermissionScreen } from '@/components/video-permission-screen'
import { VideoCenterWorkspace } from '@/components/video-center-workspace'
import { VideoLeftSidebar } from '@/components/video-left-sidebar'
import { TranscriptSidebar } from '@/components/transcript-sidebar'
import { useOpenAIRealtime } from '@/hooks/use-openai-realtime'
import { ArrowLeft, Settings } from 'lucide-react'
import { LanguageSelector } from '@/components/language-selector'

export default function VideoCallPage() {
  const router = useRouter()
  const { session, endSession, updateVideoCallState, addMessage, updateMetrics, updateQuestionIndex, language, setLanguage } = useInterview()
  const [showPermissionScreen, setShowPermissionScreen] = useState(true)
  const [isInitializing, setIsInitializing] = useState(false)
  const [isPaused, setIsPaused] = useState(false)

  // Get video/audio state from global session context
  const isMuted = session?.videoCallState?.isMuted ?? false
  const isCameraOn = session?.videoCallState?.isCameraOn ?? true
  const localVideoStream = session?.videoCallState?.localStream ?? null

  const localVideoStreamRef = useRef<MediaStream | null>(null)
  const hasSpokenInitialRef = useRef(false)

  // Browser TTS Fallback Configuration
  const [useBrowserTTS, setUseBrowserTTS] = useState(false)

  const [isInterviewEnding, setIsInterviewEnding] = useState(false)
  const goodbyeStartedRef = useRef(false)

  const speakText = (text: string, lang: 'en-US' | 'vi-VN') => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel() // Stop any current speech
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = lang
      window.speechSynthesis.speak(utterance)
    }
  }

  // Setup evaluation endpoint base URL
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/interviews'

  // Initialize OpenAI Realtime API Hook
  const {
    status: realtimeStatus,
    isListening,
    isSpeaking,
    aiTranscript,
    userTranscript,
    startSession,
    endSession: endRealtimeSession,
    sendClientEvent
  } = useOpenAIRealtime({
    sessionId: session?.id || '',
    isMuted: isMuted,
    language: language,
    onUserMessage: (text) => {
      console.log('[Page] User answer finalized:', text)
      addMessage({
        id: `msg_user_${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: new Date()
      })

      // Send user message text to backend for standard console output logging
      fetch(`${baseUrl}/${session?.id}/log-message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'user', content: text })
      }).catch((err) => console.error('[Page] Failed to log user message to backend:', err))

      // Get the last assistant message (the question the user just answered)
      const lastAiMessage = session?.messages
        ? [...session.messages].reverse().find((m) => m.role === 'assistant')
        : null
      const questionText = lastAiMessage?.content || session?.initialGreeting || ''

      console.log('[Page] Running evaluation for user answer:', text, 'to question:', questionText)
      fetch(`${baseUrl}/${session?.id}/evaluate-turn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionText, userText: text, language })
      })
        .then((res) => {
          if (!res.ok) throw new Error('Turn evaluation failed')
          return res.json()
        })
        .then((data) => {
          console.log('[Page] Async evaluation succeeded. Next Index:', data.currentQuestionIndex)
          if (data.currentQuestionIndex !== undefined) {
            updateQuestionIndex(data.currentQuestionIndex)
          }
          if (data.evaluation) {
            const mapScore = (score: number) => (score || 0) * 10
            updateMetrics({
              technicalSkill: mapScore(data.evaluation.technical_score),
              communication: mapScore(data.evaluation.communication_score),
              confidence: mapScore(data.evaluation.confidence_score),
            })
          }
          
          if (data.status === 'completed') {
            console.log('[Page] Session marked as completed. Triggering goodbye...')
            setIsInterviewEnding(true)
            sendClientEvent({
              type: 'conversation.item.create',
              item: {
                type: 'message',
                role: 'user',
                content: [
                  {
                    type: 'input_text',
                    text: language === 'en-US'
                      ? '[System: The interview has concluded. Please thank the candidate, and end the conversation by saying: "The interview concludes here, I will report the results back to you later."]'
                      : '[Hệ thống: Buổi phỏng vấn đã kết thúc. Hãy cảm ơn ứng viên, chào tạm biệt chuyên nghiệp và kết thúc buổi phỏng vấn bằng câu: "Buổi phỏng vấn đến đây là kết thúc, tôi sẽ báo kết quả lại cho bạn sau."]'
                  }
                ]
              }
            })
            sendClientEvent({ type: 'response.cancel' })
            sendClientEvent({ type: 'response.create' })
          } else if (data.action === 'move_next') {
            console.log('[Page] Forced transition to the next topic by backend')
            sendClientEvent({
              type: 'conversation.item.create',
              item: {
                type: 'message',
                role: 'user',
                content: [
                  {
                    type: 'input_text',
                    text: language === 'en-US'
                      ? '[System: The candidate has completed this topic or failed to answer. Please transition to the next technical topic/question immediately.]'
                      : '[Hệ thống: Ứng viên đã trả lời xong hoặc không trả lời được chủ đề này. Hãy chuyển sang câu hỏi/chủ đề kỹ thuật tiếp theo ngay lập tức.]'
                  }
                ]
              }
            })
            sendClientEvent({ type: 'response.cancel' })
            sendClientEvent({ type: 'response.create' })
          } else {
            // Normal followup — just trigger AI response (auto-response is disabled)
            console.log('[Page] Normal followup, triggering AI response...')
            sendClientEvent({ type: 'response.create' })
          }
        })
        .catch((err) => {
          console.error('[Page] Failed to evaluate turn:', err)
        })
    },
    onAIMessage: (text) => {
      console.log('[Page] AI question finalized:', text)
      addMessage({
        id: `msg_ai_${Date.now()}`,
        role: 'assistant',
        content: text,
        timestamp: new Date()
      })
      
      // Send AI message text to backend for standard console output logging
      fetch(`${baseUrl}/${session?.id}/log-message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'assistant', content: text })
      }).catch((err) => console.error('[Page] Failed to log AI message to backend:', err))

      // Fallback TTS if enabled
      if (useBrowserTTS) {
        speakText(text, language)
      }
    },
    onMuteChange: (muted) => {
      updateVideoCallState({ isMuted: muted })
    },
    onConnectionChange: (state) => {
      updateVideoCallState({ isConnected: state === 'connected' })
    },
    onError: (err) => {
      console.warn('[Page] OpenAI Realtime Error:', err)
      fetch(`${baseUrl}/${session?.id}/log-message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'error', content: `OpenAI Realtime Error: [${err?.code || 'unknown'}] ${err?.message || JSON.stringify(err)}` })
      }).catch((error) => console.error('[Page] Failed to log error to backend:', error))
    }
  })

  // Track AI starting to speak its goodbye
  useEffect(() => {
    if (isInterviewEnding && isSpeaking) {
      goodbyeStartedRef.current = true
    }
  }, [isInterviewEnding, isSpeaking])

  // Redirect to report page when the AI finishes speaking its goodbye
  // or after a 10s fallback timeout to prevent getting stuck
  useEffect(() => {
    if (!isInterviewEnding) return

    let fallbackTimer: NodeJS.Timeout
    let finishTimer: NodeJS.Timeout

    if (goodbyeStartedRef.current && !isSpeaking) {
      console.log('[Page] AI finished goodbye speech. Redirecting to report...')
      finishTimer = setTimeout(() => {
        endRealtimeSession()
        endSession()
        router.push('/interview/report')
      }, 1000)
    } else {
      // Set a 10s fallback timer just in case speech finishes but we miss it, or it never starts speaking
      console.log('[Page] Setting 10s fallback redirect timer...')
      fallbackTimer = setTimeout(() => {
        console.log('[Page] Fallback redirect triggered after 10s.')
        endRealtimeSession()
        endSession()
        router.push('/interview/report')
      }, 10000)
    }

    return () => {
      if (finishTimer) clearTimeout(finishTimer)
      if (fallbackTimer) clearTimeout(fallbackTimer)
    }
  }, [isInterviewEnding, isSpeaking, endRealtimeSession, endSession, router])

  // Verify session exists
  useEffect(() => {
    if (!session || session.mode !== 'video') {
      router.push('/interview/setup')
    }
  }, [session, router])

  // Play the initial assistant message once connected
  useEffect(() => {
    if (realtimeStatus === 'connected' && !hasSpokenInitialRef.current) {
      hasSpokenInitialRef.current = true
      if (useBrowserTTS) {
        const initialAiMessage = session?.messages.find(m => m.role === 'assistant')
        if (initialAiMessage) {
          console.log('[Page] Automatically playing initial question via Browser TTS:', initialAiMessage.content)
          speakText(initialAiMessage.content, language)
        }
      } else {
        // Trigger OpenAI Realtime to generate the first greeting response natively
        console.log('[Page] Triggering initial greeting response from OpenAI Realtime...')
        sendClientEvent({ type: 'response.create' })
      }
    }
  }, [realtimeStatus, session, language, useBrowserTTS, sendClientEvent])

  // Handle skip introduction action
  const handleSkipIntro = async () => {
    if (!session) return

    try {
      console.log('[Page] Requesting skip intro from backend...')
      const res = await fetch(`${baseUrl}/${session.id}/skip-intro`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language })
      })

      if (!res.ok) throw new Error('Failed to skip introduction')
      const data = await res.json()
      // console.log('[Page] Skip intro response:', data)

      // Add skip messages to local context so they render in chat list
      addMessage({
        id: `msg_user_skip_${Date.now()}`,
        role: 'user',
        content: language === 'en-US' ? '[Skipped self-introduction]' : '[Bỏ qua phần giới thiệu bản thân]',
        timestamp: new Date(),
      })

      // Update currentQuestionIndex in local state
      updateQuestionIndex(0)

      // Send events to OpenAI Realtime over the WebRTC data channel
      sendClientEvent({ type: 'response.cancel' })

      // Insert user's skip instruction to OpenAI conversation
      sendClientEvent({
        type: 'conversation.item.create',
        item: {
          type: 'message',
          role: 'user',
          content: [
            {
              type: 'input_text',
              text: language === 'en-US' 
                ? 'I want to skip the introduction and go straight to the main questions.'
                : 'Tôi muốn bỏ qua phần giới thiệu bản thân, đi thẳng vào các câu hỏi chính.'
            }
          ]
        }
      })

      // Trigger response so AI speaks transition and first question
      sendClientEvent({ type: 'response.create' })

    } catch (err) {
      console.error('[Page] Failed to skip introduction:', err)
      alert('Failed to skip introduction. Please try again.')
    }
  }

  // Handle permission granted and start sessions
  const handlePermissionGranted = async () => {
    try {
      setIsInitializing(true)
      
      // 1. Initialize local camera feed
      console.log('[Page] Initializing local camera stream...')
      const videoStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } }
      })
      localVideoStreamRef.current = videoStream

      // 2. Start WebRTC connection to OpenAI with selected language
      await startSession(language)

      setShowPermissionScreen(false)
      updateVideoCallState({
        isConnected: false,
        isMuted: false,
        isCameraOn: true,
        localStream: videoStream,
      })
    } catch (err) {
      console.error('[Page] Media/Realtime initialization failed:', err)
      alert('Failed to access media devices or connect to server. Please try again.')
    } finally {
      setIsInitializing(false)
    }
  }

  // Handle end call
  const handleEndCall = () => {
    endRealtimeSession()
    
    // Stop local camera tracks
    if (localVideoStreamRef.current) {
      localVideoStreamRef.current.getTracks().forEach((track) => track.stop())
    }

    endSession()
    router.push(`/interview/report`)
  }

  const handleBack = () => {
    handleEndCall()
    router.push('/interview/setup')
  }

  const handleTogglePause = () => {
    setIsPaused((prev) => !prev)
  }

  const handleToggleCamera = () => {
    if (localVideoStreamRef.current) {
      const nextCameraState = !isCameraOn
      localVideoStreamRef.current.getVideoTracks().forEach((track) => {
        track.enabled = nextCameraState
      })
      updateVideoCallState({ isCameraOn: nextCameraState })
    }
  }

  const handleToggleMute = () => {
    updateVideoCallState({ isMuted: !isMuted })
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (localVideoStreamRef.current) {
        localVideoStreamRef.current.getTracks().forEach((track) => track.stop())
      }
      endRealtimeSession()
    }
  }, [endRealtimeSession])

  if (!session) {
    return null
  }

  if (showPermissionScreen) {
    return (
      <VideoPermissionScreen
        onPermissionGranted={handlePermissionGranted}
        isLoading={isInitializing}
        error={null}
      />
    )
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-background text-foreground">
      {/* Top Header */}
      <header className="border-b border-border bg-[#0a0e27]/90 px-6 py-4 flex items-center justify-between">
        {/* Left: Back button + Title */}
        <div className="flex items-center gap-4">
          <button 
            onClick={handleBack} 
            className="text-muted-foreground hover:text-foreground transition-colors p-1.5 hover:bg-card rounded-lg cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-bold text-lg text-foreground tracking-tight">Interview Studio</h1>
        </div>
        
        {/* Middle/Right: Audio Testing & Fallback */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              const lastAiMessage = session?.messages
                ? [...session.messages].reverse().find((m) => m.role === 'assistant')
                : null
              if (lastAiMessage) {
                speakText(lastAiMessage.content, language)
              } else {
                speakText("Hello, this is a test of browser text to speech.", 'en-US')
              }
            }}
            className="text-xs px-3 py-1.5 bg-primary/20 border border-primary/30 text-primary rounded-full hover:bg-primary/30 transition-colors flex items-center gap-1.5 cursor-pointer font-medium"
            title="Click to test output speaker or read the last question out loud"
          >
            🔊 Test TTS
          </button>
          
          <button
            onClick={() => setUseBrowserTTS(prev => !prev)}
            className={`text-xs px-3 py-1.5 border rounded-full transition-colors flex items-center gap-1.5 cursor-pointer font-medium ${
              useBrowserTTS
                ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {useBrowserTTS ? '🟢 Browser TTS: ON' : '⚫ Browser TTS: OFF'}
          </button>

          <LanguageSelector />

          <div className="bg-[#ef4444]/10 border border-destructive/20 text-[#ef4444] font-semibold text-xs tracking-wider px-3.5 py-1.5 rounded-full flex items-center gap-2 uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-destructive animate-pulse" />
            Live Session
          </div>
          
          <button 
            onClick={() => alert('Settings coming soon')} 
            className="text-muted-foreground hover:text-foreground transition-colors p-1.5 hover:bg-card rounded-lg cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main 3-Column Layout */}
      <main className="flex-1 flex overflow-hidden">
        {/* Column 1: Left Sidebar */}
        <VideoLeftSidebar />

        {/* Column 2: Center Main Workspace */}
        <VideoCenterWorkspace
          localStream={localVideoStream}
          isMuted={isMuted}
          isCameraOn={isCameraOn}
          onToggleMute={handleToggleMute}
          onToggleCamera={handleToggleCamera}
          onEndCall={handleEndCall}
          isPaused={isPaused}
          onTogglePause={handleTogglePause}
          isSpeaking={isSpeaking}
          isIntroPhase={session?.currentQuestionIndex === -1}
          onSkipIntro={handleSkipIntro}
        />

        {/* Column 3: Right Sidebar */}
        <TranscriptSidebar
          isListening={isListening}
          isSpeaking={isSpeaking}
          aiTranscript={aiTranscript}
          userTranscript={userTranscript}
          realtimeStatus={realtimeStatus}
        />
      </main>
    </div>
  )
}
