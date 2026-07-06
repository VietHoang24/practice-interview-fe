'use client'

import React, { createContext, useContext, useState, useCallback } from 'react'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export interface FeedbackMetrics {
  technicalSkill: number
  communication: number
  problemSolving: number
  englishSpeaking: number
  confidence: number
}

export interface InterviewSession {
  id: string
  role: string
  level: string
  startTime: Date
  endTime?: Date
  messages: Message[]
  metrics: FeedbackMetrics
  status: 'setup' | 'ongoing' | 'completed'
  transcript?: string
  mode: 'chat' | 'video'
  currentQuestionIndex?: number
  initialGreeting?: string
  videoCallState?: {
    isConnected: boolean
    isMuted: boolean
    isCameraOn: boolean
    remoteStreamId?: string
    localStream?: MediaStream
  }
}

interface InterviewContextType {
  session: InterviewSession | null
  language: 'en-US' | 'vi-VN'
  setLanguage: (lang: 'en-US' | 'vi-VN') => void
  createSession: (role: string, level: string, mode?: 'chat' | 'video', questionIds?: string[]) => Promise<InterviewSession | null>
  addMessage: (message: Message) => void
  updateMessage: (id: string, content: string) => void
  updateMetrics: (metrics: Partial<FeedbackMetrics>) => void
  updateVideoCallState: (state: Partial<InterviewSession['videoCallState']>) => void
  endSession: () => void
  resetSession: () => void
  updateQuestionIndex: (index: number) => void
}

const InterviewContext = createContext<InterviewContextType | undefined>(undefined)

export function InterviewProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<InterviewSession | null>(null)
  const [language, setLanguage] = useState<'en-US' | 'vi-VN'>('en-US')

  const createSession = useCallback(async (role: string, level: string, mode: 'chat' | 'video' = 'chat', questionIds?: string[]) => {
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/interviews';
      const response = await fetch(`${baseUrl}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: role.toLowerCase(),
          level: level.toLowerCase(),
          questionIds,
          language
        })
      });
      
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to start interview');
      console.log('Interview started:', data);
      const newSession: InterviewSession = {
        id: data.sessionId, // Use backend's sessionId
        role,
        level,
        startTime: new Date(),
        initialGreeting: data.message.content,
        messages: mode === 'video' ? [] : [{
          id: data.message.id,
          role: 'assistant',
          content: data.message.content,
          timestamp: new Date(data.message.createdAt)
        }],
        metrics: {
          technicalSkill: 0,
          communication: 0,
          problemSolving: 0,
          englishSpeaking: 0,
          confidence: 0,
        },
        status: 'ongoing', // Auto-start the interview
        mode,
        currentQuestionIndex: -1, // Start in self-introduction phase (-1)
        videoCallState: mode === 'video' ? {
          isConnected: false,
          isMuted: false,
          isCameraOn: true,
        } : undefined,
      }
      setSession(newSession)
      return newSession
    } catch (error) {
      console.error('Error starting session:', error);
      return null
    }
  }, [])

  const addMessage = useCallback((message: Message) => {
    setSession((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        messages: [...prev.messages, message],
        status: prev.status === 'setup' ? 'ongoing' : prev.status,
      }
    })
  }, [])

  const updateMessage = useCallback((id: string, content: string) => {
    setSession((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        messages: prev.messages.map((m) => (m.id === id ? { ...m, content } : m)),
      }
    })
  }, [])

  const updateMetrics = useCallback((metrics: Partial<FeedbackMetrics>) => {
    setSession((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        metrics: { ...prev.metrics, ...metrics },
      }
    })
  }, [])

  const endSession = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        endTime: new Date(),
        status: 'completed',
      }
    })
  }, [])

  const updateVideoCallState = useCallback((state: Partial<InterviewSession['videoCallState']>) => {
    setSession((prev) => {
      if (!prev || !prev.videoCallState) return prev
      return {
        ...prev,
        videoCallState: { ...prev.videoCallState, ...state },
      }
    })
  }, [])

  const resetSession = useCallback(() => {
    setSession(null)
  }, [])

  const updateQuestionIndex = useCallback((index: number) => {
    setSession((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        currentQuestionIndex: index,
      }
    })
  }, [])

  return (
    <InterviewContext.Provider
      value={{ session, createSession, addMessage, updateMessage, updateMetrics, updateVideoCallState, endSession, resetSession, updateQuestionIndex, language, setLanguage }}
    >
      {children}
    </InterviewContext.Provider>
  )
}

export function useInterview() {
  const context = useContext(InterviewContext)
  if (context === undefined) {
    throw new Error('useInterview must be used within an InterviewProvider')
  }
  return context
}
