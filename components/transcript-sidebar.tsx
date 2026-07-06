'use client'

import React, { useEffect, useRef } from 'react'
import { useInterview } from '@/contexts/interview-context'
import { User, Sparkles, Zap } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface TranscriptSidebarProps {
  isListening: boolean
  isSpeaking: boolean
  aiTranscript: string
  userTranscript: string
  realtimeStatus: string
  onClose?: () => void
}

export function TranscriptSidebar({
  isListening,
  isSpeaking,
  aiTranscript,
  userTranscript,
  realtimeStatus,
  onClose,
}: TranscriptSidebarProps) {
  const router = useRouter()
  const { session } = useInterview()
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [session?.messages, aiTranscript, userTranscript, isListening, isSpeaking])

  // Format message timestamps
  const formatTime = (dateInput?: Date | string) => {
    if (!dateInput) return '12:00'
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
  }

  return (
    <div className="w-80 bg-background border-l border-border flex flex-col h-full shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-border">
        <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
          <span>Live Transcript</span>
          <div className="flex items-center gap-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[9px] px-1.5 py-0.5 rounded font-mono uppercase tracking-normal">
            <Zap className="w-2.5 h-2.5" />
            <span>{realtimeStatus}</span>
          </div>
        </h3>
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

              {/* Chat Bubble content */}
              <div className={`rounded-2xl p-4 text-[15px] leading-relaxed border ${
                msg.role === 'user'
                  ? 'rounded-tr-none bg-indigo-500/10 border-indigo-500/20 text-indigo-100 shadow-sm shadow-indigo-500/5'
                  : 'rounded-tl-none bg-card border-border/80 text-foreground'
              }`}>
                {msg.content}
              </div>
            </div>
          ))}

          {/* Current Live AI Speaking Bubble */}
          {isSpeaking && aiTranscript && (
            <div className="flex flex-col space-y-1.5 max-w-[85%] self-start items-start animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground tracking-widest uppercase">
                <Sparkles className="w-3 h-3 text-emerald-400 animate-pulse" />
                <span>Interviewer is speaking...</span>
              </div>
              <div className="rounded-2xl rounded-tl-none p-3.5 text-[15px] leading-relaxed border border-indigo-500/20 bg-indigo-500/5 text-indigo-200/90 shadow-sm">
                "{aiTranscript}"
              </div>
            </div>
          )}

          {/* Current Live User Speaking Bubble */}
          {(isListening || userTranscript) && (
            <div className="flex flex-col space-y-1.5 max-w-[85%] self-end items-end animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-1.5 flex-row-reverse text-[10px] font-bold text-muted-foreground tracking-widest uppercase">
                {isListening ? (
                  <>
                    <span className="flex h-1.5 w-1.5 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-500"></span>
                    </span>
                    <span>Listening...</span>
                  </>
                ) : (
                  <>
                    <span className="flex h-1.5 w-1.5 relative">
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500 animate-pulse"></span>
                    </span>
                    <span>Processing...</span>
                  </>
                )}
              </div>
              {userTranscript && (
                <div className="rounded-2xl rounded-tr-none p-3.5 text-[15px] leading-relaxed border border-dashed border-indigo-500/30 bg-indigo-500/5 text-indigo-200/80 italic">
                  "{userTranscript}"
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
