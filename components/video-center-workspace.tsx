'use client'

import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Video, VideoOff, Pause, Play, Phone, FileText, MoreHorizontal, User, Volume2, Maximize2 } from 'lucide-react'
import { useInterview } from '@/contexts/interview-context'

interface VideoCenterWorkspaceProps {
  localStream?: MediaStream | null
  isMuted: boolean
  isCameraOn: boolean
  onToggleMute: () => void
  onToggleCamera: () => void
  onEndCall: () => void
  isPaused: boolean
  onTogglePause: () => void
  isSpeaking: boolean
  isIntroPhase?: boolean
  onSkipIntro?: () => void
}

export function VideoCenterWorkspace({
  localStream,
  isMuted,
  isCameraOn,
  onToggleMute,
  onToggleCamera,
  onEndCall,
  isPaused,
  onTogglePause,
  isSpeaking,
  isIntroPhase = false,
  onSkipIntro,
}: VideoCenterWorkspaceProps) {
  const { session } = useInterview()
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  
  // Dragging & Resizing States
  const [pipPos, setPipPos] = useState({ x: 24, y: 112 }) // distance in px from right, bottom
  const [pipWidth, setPipWidth] = useState(192) // default width 192px (w-48)

  const isDragging = useRef(false)
  const isResizing = useRef(false)
  const dragStart = useRef({ x: 0, y: 0 })
  const initialPos = useRef({ x: 0, y: 0 })
  const resizeStart = useRef({ x: 0, w: 0 })
  const containerWidth = useRef(0)
  const containerHeight = useRef(0)

  // Stream local video
  useEffect(() => {
    if (localVideoRef.current && localStream && isCameraOn) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream, isCameraOn])

  // Draggable Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement
    if (target.closest('.resize-handle') || target.closest('.no-drag')) return

    isDragging.current = true
    dragStart.current = { x: e.clientX, y: e.clientY }
    initialPos.current = { ...pipPos }

    const container = containerRef.current
    if (container) {
      containerWidth.current = container.clientWidth
      containerHeight.current = container.clientHeight
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  const handleMouseMove = (e: MouseEvent) => {
    if (isDragging.current) {
      const dx = e.clientX - dragStart.current.x
      const dy = e.clientY - dragStart.current.y

      const maxX = containerWidth.current - pipWidth - 16
      const maxY = containerHeight.current - (pipWidth / 1.5) - 16

      setPipPos({
        x: Math.max(16, Math.min(maxX, initialPos.current.x - dx)),
        y: Math.max(16, Math.min(maxY, initialPos.current.y - dy))
      })
    }
  }

  const handleMouseUp = () => {
    isDragging.current = false
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseup', handleMouseUp)
  }

  // Resizable Handlers
  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation()
    isResizing.current = true
    resizeStart.current = { x: e.clientX, w: pipWidth }

    document.addEventListener('mousemove', handleResizeMouseMove)
    document.addEventListener('mouseup', handleResizeMouseUp)
  }

  const handleResizeMouseMove = (e: MouseEvent) => {
    if (isResizing.current) {
      const dx = resizeStart.current.x - e.clientX
      const newWidth = Math.max(140, Math.min(480, resizeStart.current.w + dx))
      setPipWidth(newWidth)
    }
  }

  const handleResizeMouseUp = () => {
    isResizing.current = false
    document.removeEventListener('mousemove', handleResizeMouseMove)
    document.removeEventListener('mouseup', handleResizeMouseUp)
  }

  // Get latest AI message
  const getLatestAIMessage = () => {
    if (!session?.messages) return 'Welcome to the interview! Let\'s get started.'
    const aiMessages = session.messages.filter((m) => m.role === 'assistant')
    if (aiMessages.length === 0) return 'Welcome to the interview! Let\'s get started.'
    return aiMessages[aiMessages.length - 1].content
  }

  const latestAIMessage = getLatestAIMessage()

  return (
    <div 
      ref={containerRef}
      className="flex-1 bg-[#0f1226] relative flex flex-col items-center justify-center p-8 overflow-hidden"
    >
      {/* Waveform Keyframes */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes wave {
          0%, 100% { transform: scaleY(0.3); }
          50% { transform: scaleY(1); }
        }
        .animate-wave-1 { animation: wave 1.2s ease-in-out infinite; }
        .animate-wave-2 { animation: wave 0.9s ease-in-out infinite 0.2s; }
        .animate-wave-3 { animation: wave 1.1s ease-in-out infinite 0.4s; }
        .animate-wave-4 { animation: wave 0.8s ease-in-out infinite 0.1s; }
        .animate-wave-5 { animation: wave 1.0s ease-in-out infinite 0.3s; }
      `}} />

      {/* AI Visualizer */}
      <div className="flex flex-col items-center justify-center flex-1 max-w-2xl w-full">
        {/* Central Circle with Waveform */}
        <div className="w-56 h-56 rounded-full bg-[#181d3f] border border-border/40 flex items-center justify-center relative shadow-2xl group transition-all duration-500 hover:scale-105">
          {/* Inner pulse effect */}
          {isSpeaking && (
            <div className="absolute inset-0 rounded-full bg-primary/10 animate-ping" />
          )}

          {/* Waveform Bars */}
          <div className="flex items-center gap-2 h-16 justify-center">
            <div 
              style={{ transformOrigin: 'center', transition: 'transform 0.3s' }}
              className={`w-1.5 bg-[#5EEAD4] rounded-full h-8 ${isSpeaking ? 'animate-wave-1' : 'scale-y-[0.3]'}`} 
            />
            <div 
              style={{ transformOrigin: 'center', transition: 'transform 0.3s' }}
              className={`w-1.5 bg-[#818CF8] rounded-full h-14 ${isSpeaking ? 'animate-wave-2' : 'scale-y-[0.3]'}`} 
            />
            <div 
              style={{ transformOrigin: 'center', transition: 'transform 0.3s' }}
              className={`w-1.5 bg-[#C084FC] rounded-full h-10 ${isSpeaking ? 'animate-wave-3' : 'scale-y-[0.3]'}`} 
            />
            <div 
              style={{ transformOrigin: 'center', transition: 'transform 0.3s' }}
              className={`w-1.5 bg-[#818CF8] rounded-full h-12 ${isSpeaking ? 'animate-wave-4' : 'scale-y-[0.3]'}`} 
            />
            <div 
              style={{ transformOrigin: 'center', transition: 'transform 0.3s' }}
              className={`w-1.5 bg-[#5EEAD4] rounded-full h-6 ${isSpeaking ? 'animate-wave-5' : 'scale-y-[0.3]'}`} 
            />
          </div>
        </div>

        {/* AI Status */}
        <div className="mt-8 flex flex-col items-center gap-3">
          <div className="bg-[#1e2345]/60 border border-border/50 px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2 shadow-sm animate-in fade-in">
            <span className={`w-2 h-2 rounded-full ${
              isMuted 
                ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e]' 
                : isSpeaking 
                  ? 'bg-emerald-400 animate-pulse' 
                  : 'bg-indigo-400'
            }`} />
            {isMuted 
              ? 'Microphone is muted' 
              : isSpeaking 
                ? 'Interviewer is speaking' 
                : 'Interviewer is listening'}
          </div>

          {isIntroPhase && onSkipIntro && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <button
                onClick={onSkipIntro}
                className="px-5 py-2 bg-indigo-500/20 border border-indigo-500/40 hover:bg-indigo-500/30 hover:border-indigo-500/60 text-indigo-300 hover:text-white font-semibold rounded-full transition-all text-xs tracking-wider uppercase shadow-md active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                <span>⏩ Skip Introduction</span>
              </button>
            </div>
          )}
        </div>

        {/* Subtitles */}
        <div className="mt-8 text-center max-w-xl px-4 min-h-[5.5rem] flex items-center justify-center">
          <p className="text-xl font-medium leading-relaxed text-foreground/90 font-sans tracking-wide">
            "{latestAIMessage}"
          </p>
        </div>
      </div>

      {/* Paused Overlay */}
      {isPaused && (
        <div className="absolute inset-0 bg-background/80 backdrop-blur-md z-40 flex flex-col items-center justify-center gap-4 animate-in fade-in">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center border border-primary/40 animate-pulse">
            <Pause className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Session Paused</h2>
          <p className="text-muted-foreground text-sm">Click resume in the dock below to continue.</p>
        </div>
      )}

      {/* Local Webcam View (Draggable & Resizable PiP) */}
      <div 
        style={{ 
          right: `${pipPos.x}px`, 
          bottom: `${pipPos.y}px`,
          width: `${pipWidth}px`
        }}
        onMouseDown={handleMouseDown}
        className="absolute aspect-[1.5] bg-[#181d3f]/85 border border-border/60 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-sm z-30 cursor-move active:cursor-grabbing transition-shadow hover:shadow-primary/10 select-none group"
      >
        {/* Resize Handle (Top-Left Corner) */}
        <div 
          onMouseDown={handleResizeMouseDown}
          className="resize-handle absolute top-2 left-2 w-6 h-6 bg-black/40 hover:bg-black/70 rounded-lg flex items-center justify-center cursor-nwse-resize text-white/80 hover:text-white transition-all z-40 select-none border border-white/5 opacity-0 group-hover:opacity-100"
          title="Drag to resize camera"
        >
          <Maximize2 className="w-3.5 h-3.5 transform -rotate-45" />
        </div>

        {/* Audio Widget inside PiP (Top-Right) */}
        <div className="no-drag absolute top-2.5 right-2.5 bg-black/60 px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wider text-white uppercase flex items-center gap-1 select-none border border-white/5 shadow-sm">
          <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
          Audio: Stable
        </div>

        {/* Video feed */}
        {localStream && isCameraOn ? (
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover transform scale-x-[-1]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#151934]/60">
            <User className="w-8 h-8 text-muted-foreground/30" />
          </div>
        )}

        {/* Label (Bottom-Left) */}
        <div className="absolute bottom-2.5 left-2.5 bg-black/60 px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wider text-white uppercase flex items-center gap-1 select-none border border-white/5 shadow-sm">
          <span className={`w-1.5 h-1.5 rounded-full ${isCameraOn ? 'bg-green-500' : 'bg-red-500'}`} />
          You
        </div>
      </div>

      {/* Floating Control Dock */}
      <div className="absolute bottom-8 bg-[#10142c]/90 backdrop-blur-md border border-border/80 px-6 py-3.5 rounded-full flex items-center gap-6 shadow-2xl z-30">
        {/* Mute Button */}
        <button
          onClick={onToggleMute}
          className="flex flex-col items-center gap-1 group text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <div className={`p-2 rounded-full border transition-all ${isMuted ? 'border-red-500/30 bg-red-500/10 text-red-400' : 'border-transparent hover:bg-white/5'}`}>
            {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </div>
          <span className="text-[10px] font-bold tracking-widest uppercase">Mute</span>
        </button>

        {/* Camera Button */}
        <button
          onClick={onToggleCamera}
          className="flex flex-col items-center gap-1 group text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <div className={`p-2 rounded-full border transition-all ${!isCameraOn ? 'border-red-500/30 bg-red-500/10 text-red-400' : 'border-transparent hover:bg-white/5'}`}>
            {isCameraOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
          </div>
          <span className="text-[10px] font-bold tracking-widest uppercase">Video</span>
        </button>

        {/* Divider */}
        <div className="w-px h-8 bg-border/60" />

        {/* Pause Button */}
        <button
          onClick={onTogglePause}
          className="w-12 h-12 rounded-full bg-[#1e2345] hover:bg-[#282f5c] border border-border/60 flex items-center justify-center text-foreground transition-all duration-300 relative group cursor-pointer shadow-md"
        >
          {isPaused ? <Play className="w-5 h-5 ml-0.5 fill-foreground" /> : <Pause className="w-5 h-5" />}
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-400 shadow-sm border border-[#10142c]" />
        </button>

        {/* End Session Button */}
        <button
          onClick={onEndCall}
          className="bg-gradient-to-r from-rose-400 to-orange-400 hover:from-rose-500 hover:to-orange-500 text-white font-semibold text-xs tracking-wider uppercase px-6 py-3.5 rounded-full flex items-center gap-2 transition-all duration-300 shadow-lg shadow-rose-500/20 active:scale-95 cursor-pointer"
        >
          <Phone className="w-4 h-4 fill-white" />
          <span>End Session</span>
        </button>

        {/* Divider */}
        <div className="w-px h-8 bg-border/60" />

        {/* Notes Button */}
        <button
          onClick={() => alert('Notes tool is currently a placeholder')}
          className="flex flex-col items-center gap-1 group text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <div className="p-2 rounded-full border border-transparent hover:bg-white/5 transition-all">
            <FileText className="w-4 h-4" />
          </div>
          <span className="text-[10px] font-bold tracking-widest uppercase">Notes</span>
        </button>

        {/* More Button */}
        <button
          onClick={() => alert('More options are coming soon')}
          className="flex flex-col items-center gap-1 group text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <div className="p-2 rounded-full border border-transparent hover:bg-white/5 transition-all">
            <MoreHorizontal className="w-4 h-4" />
          </div>
          <span className="text-[10px] font-bold tracking-widest uppercase">More</span>
        </button>
      </div>
    </div>
  )
}
