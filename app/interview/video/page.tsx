'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useInterview } from '@/contexts/interview-context'
import { VideoPermissionScreen } from '@/components/video-permission-screen'
import { VideoCenterWorkspace } from '@/components/video-center-workspace'
import { VideoLeftSidebar } from '@/components/video-left-sidebar'
import { useWebRTC } from '@/hooks/use-webrtc'
import { TranscriptSidebar } from '@/components/transcript-sidebar'
import { useSpeechRecognition } from '@/hooks/use-speech-recognition'
import { ArrowLeft, Settings } from 'lucide-react'

export default function VideoCallPage() {
  const router = useRouter()
  const { session, endSession, updateVideoCallState, addMessage } = useInterview()
  const [showPermissionScreen, setShowPermissionScreen] = useState(true)
  const [isInitializing, setIsInitializing] = useState(false)
  const [isPaused, setIsPaused] = useState(false)

  const {
    localStream,
    remoteStream,
    isMuted,
    isCameraOn,
    isLoading,
    error: webrtcError,
    connectionState,
    initializeMedia,
    initializePeerConnection,
    createOffer,
    toggleAudio,
    toggleVideo,
    endCall,
  } = useWebRTC({
    onRemoteStream: (stream) => {
      console.log('[v0] Remote stream received')
      updateVideoCallState({ remoteStreamId: 'remote' })
    },
    onIceCandidate: (candidate) => {
      console.log('[v0] ICE candidate:', candidate)
    },
    onConnectionStateChange: (state) => {
      updateVideoCallState({ isConnected: state === 'connected' })
      if (state === 'connected') {
        console.log('[v0] Video call connected')
        addMessage({
          id: `msg_${Date.now()}`,
          role: 'assistant',
          content: 'Video call connected. Interview starting now.',
          timestamp: new Date(),
        })
      }
    },
  })

  const {
    isListening,
    transcript,
    interimTranscript,
    language,
    setLanguage,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition()

  // Verify session exists
  useEffect(() => {
    if (!session || session.mode !== 'video') {
      router.push('/interview/setup')
    }
  }, [session, router])

  // Sync speech recognition state with session pause / WebRTC mute
  useEffect(() => {
    if (showPermissionScreen) return

    if (isPaused || isMuted) {
      stopListening()
    } else {
      startListening()
    }
  }, [showPermissionScreen, isPaused, isMuted, startListening, stopListening])

  // Handle permission granted
  const handlePermissionGranted = async () => {
    try {
      setIsInitializing(true)
      setShowPermissionScreen(false)

      let stream: MediaStream | null = null
      let retries = 0
      const maxRetries = 3

      while (!stream && retries < maxRetries) {
        try {
          stream = await initializeMedia()
          console.log('[v0] Media initialized:', stream?.getTracks().length, 'tracks')
        } catch (err) {
          retries++
          if (retries < maxRetries) {
            console.log(`[v0] Media init failed (attempt ${retries}/${maxRetries}), retrying...`)
            await new Promise(resolve => setTimeout(resolve, 500))
          } else {
            throw err
          }
        }
      }

      if (!stream) {
        throw new Error('Failed to initialize media after multiple attempts')
      }

      initializePeerConnection()
      const offer = await createOffer()
      console.log('[v0] Offer created:', offer?.type)

      updateVideoCallState({
        isConnected: false,
        isMuted: false,
        isCameraOn: true,
        localStream: stream,
      })
    } catch (err) {
      console.error('[v0] Permission granted but initialization failed:', err)
      setShowPermissionScreen(true)
    } finally {
      setIsInitializing(false)
    }
  }

  // Handle end call
  const handleEndCall = () => {
    endCall()
    endSession()
    router.push(`/interview/report`)
  }

  const handleBack = () => {
    router.push('/interview/setup')
  }

  const handleTogglePause = () => {
    setIsPaused((prev) => !prev)
  }

  if (!session) {
    return null
  }

  if (showPermissionScreen) {
    return (
      <VideoPermissionScreen
        onPermissionGranted={handlePermissionGranted}
        isLoading={isInitializing || isLoading}
        error={webrtcError}
      />
    )
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-background text-foreground">
      {/* Top Header */}
      <header className="border-b border-border bg-[#0a0e27]/90 px-6 py-4 flex items-center justify-between select-none">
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
        
        {/* Right: Live Session badge + Settings */}
        <div className="flex items-center gap-4">
          <div className="bg-[#ef4444]/10 border border-destructive/20 text-[#ef4444] font-semibold text-xs tracking-wider px-3.5 py-1.5 rounded-full flex items-center gap-2 uppercase select-none">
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
          localStream={localStream}
          isMuted={isMuted}
          isCameraOn={isCameraOn}
          onToggleMute={toggleAudio}
          onToggleCamera={toggleVideo}
          onEndCall={handleEndCall}
          isPaused={isPaused}
          onTogglePause={handleTogglePause}
        />

        {/* Column 3: Right Sidebar */}
        <TranscriptSidebar
          isListening={isListening}
          transcript={transcript}
          interimTranscript={interimTranscript}
          resetTranscript={resetTranscript}
          language={language}
          setLanguage={setLanguage}
          startListening={startListening}
          stopListening={stopListening}
        />
      </main>
    </div>
  )
}

