'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { MessageList } from '@/components/message-list'
import { FeedbackMetricsComponent } from '@/components/feedback-metrics'
import { useInterview, Message } from '@/contexts/interview-context'

export default function ChatPage() {
  const router = useRouter()
  const { session, addMessage, updateMetrics, endSession } = useInterview()
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [interviewStarted, setInterviewStarted] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Redirect if no session
  useEffect(() => {
    if (!session) {
      router.push('/interview/setup')
      return
    }

    // Start interview by sending initial question
    if (!interviewStarted && session.messages.length === 0) {
      startInterview()
    }
  }, [session, interviewStarted, router])

  const startInterview = async () => {
    setIsLoading(true)
    setInterviewStarted(true)

    try {
      // Simulating initial question from AI
      // In production, this would call your backend API
      const initialQuestion = generateInitialQuestion(session?.role || '', session?.level || '')
      
      const messageId = `msg_${Date.now()}`
      const newMessage: Message = {
        id: messageId,
        role: 'assistant',
        content: initialQuestion,
        timestamp: new Date(),
      }
      
      addMessage(newMessage)
      
      // Simulate initial feedback update
      updateMetrics({
        technicalSkill: 0,
        communication: 0,
        problemSolving: 0,
        englishSpeaking: 0,
        confidence: 0,
      })
    } catch (error) {
      console.error('[v0] Error starting interview:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading || !session) return

    // Add user message
    const userMessage: Message = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: input,
      timestamp: new Date(),
    }
    
    addMessage(userMessage)
    setInput('')
    setIsLoading(true)

    try {
      // Simulate AI response
      // In production, this would call your backend API
      const aiResponse = generateAIResponse(input, session.role)
      
      const assistantMessage: Message = {
        id: `msg_${Date.now() + 1}`,
        role: 'assistant',
        content: aiResponse,
        timestamp: new Date(),
      }
      
      addMessage(assistantMessage)
      
      // Simulate feedback update
      const newMetrics = {
        technicalSkill: Math.min(100, session.metrics.technicalSkill + Math.random() * 10),
        communication: Math.min(100, session.metrics.communication + Math.random() * 10),
        problemSolving: Math.min(100, session.metrics.problemSolving + Math.random() * 10),
        englishSpeaking: Math.min(100, session.metrics.englishSpeaking + Math.random() * 10),
        confidence: Math.min(100, session.metrics.confidence + Math.random() * 10),
      }
      
      updateMetrics(newMetrics)
    } catch (error) {
      console.error('[v0] Error sending message:', error)
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleEndInterview = () => {
    endSession()
    router.push('/interview/report')
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-[#1a1f3a] flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-background/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">AI</span>
            </div>
            <div>
              <div className="font-bold">Interview</div>
              <div className="text-xs text-muted-foreground">{session.role} • {session.level} level</div>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleEndInterview}
          >
            End Interview
          </Button>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 flex overflow-hidden">
        {/* Chat Area */}
        <div className="flex-1 flex flex-col min-w-0 border-r border-border">
          <MessageList messages={session.messages} isLoading={isLoading} />

          {/* Input Area */}
          <div className="border-t border-border bg-background/50 backdrop-blur-sm p-4 space-y-3">
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="relative">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.ctrlKey) {
                      handleSubmit(e as any)
                    }
                  }}
                  placeholder="Type your answer here... (Ctrl+Enter to send)"
                  className="w-full px-4 py-3 bg-card border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  rows={3}
                  disabled={isLoading}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {input.length} characters
                </span>
                <Button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="px-6"
                >
                  {isLoading ? 'Analyzing...' : 'Send'}
                </Button>
              </div>
            </form>
          </div>
        </div>

        {/* Feedback Sidebar */}
        <div className="hidden lg:flex w-80 bg-card/50 border-l border-border overflow-y-auto">
          <div className="w-full p-6 space-y-8">
            <div>
              <div className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-3">
                Session Info
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Role</span>
                  <span className="text-foreground font-medium capitalize">{session.role}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Level</span>
                  <span className="text-foreground font-medium capitalize">{session.level}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Messages</span>
                  <span className="text-foreground font-medium">{session.messages.length}</span>
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-8">
              <FeedbackMetricsComponent metrics={session.metrics} />
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Feedback */}
      <div className="lg:hidden border-t border-border bg-background/50 backdrop-blur-sm p-4">
        <FeedbackMetricsComponent metrics={session.metrics} />
      </div>
    </div>
  )
}

// Helper functions (simulating backend)
function generateInitialQuestion(role: string, level: string): string {
  const questions: Record<string, Record<string, string>> = {
    frontend: {
      junior: 'Tell me about your experience with React. Can you explain what hooks are and why they&apos;re useful?',
      mid: 'Design a form component that validates email addresses and passwords in real-time. How would you handle async validation?',
      senior: 'Walk me through your approach to building a performant, accessible component library. What are the key considerations?',
    },
    backend: {
      junior: 'What&apos;s the difference between SQL and NoSQL databases? When would you use each?',
      mid: 'Design a rate limiting system for an API. How would you handle distributed systems?',
      senior: 'Describe how you would architect a system to handle 1 million concurrent users. What are the scaling strategies?',
    },
    fullstack: {
      junior: 'Tell me about a project you&apos;ve built. What was the tech stack and why did you choose it?',
      mid: 'How would you implement real-time notifications in a web application?',
      senior: 'Design a microservices architecture for a social media platform. How would you handle eventual consistency?',
    },
    devops: {
      junior: 'What&apos;s the difference between containerization and virtualization?',
      mid: 'Design a CI/CD pipeline for a large-scale application. What tools would you use?',
      senior: 'How would you ensure zero-downtime deployments in a Kubernetes cluster?',
    },
    datascience: {
      junior: 'Explain the difference between supervised and unsupervised learning with examples.',
      mid: 'How would you handle imbalanced datasets in a classification problem?',
      senior: 'Design a machine learning system for recommendation engines at scale.',
    },
    mobile: {
      junior: 'Tell me about your experience with native vs cross-platform mobile development.',
      mid: 'Design an offline-first mobile application. How would you handle data synchronization?',
      senior: 'How would you architect a mobile app that supports 100 million users?',
    },
    hr: {
      junior: 'Welcome! Can you tell me about your experience with candidate sourcing? What channels or platforms do you find most effective?',
      mid: 'Hello and welcome. Let&apos;s start by talking about candidate negotiation. How do you handle salary expectations and packages for senior or hard-to-fill roles?',
      senior: 'Welcome to your interview. Can you describe how you align recruitment/talent acquisition strategies with larger, long-term business goals?',
    },
  }

  return questions[role]?.[level] || 'Tell me about yourself and your relevant experience.'
}

function generateAIResponse(userInput: string, role: string): string {
  const responses = [
    'That&apos;s a great answer! Let me dig deeper. Can you walk me through a specific example?',
    'I see. Now, what about edge cases? How would you handle those?',
    'Interesting approach. What would you do differently if the requirements changed?',
    'Good point. Now let&apos;s talk about performance. How would you optimize this?',
    'That&apos;s helpful context. Can you tell me about your experience with this technology?',
  ]

  return responses[Math.floor(Math.random() * responses.length)]
}
