'use client'

import { useEffect, useState } from 'react'
import { Calendar, Clock, User, Award } from 'lucide-react'
import { useInterview } from '@/contexts/interview-context'

interface PastSession {
  id: string
  role: string
  time: string
  duration: string
}

export function VideoLeftSidebar() {
  const { session } = useInterview()
  const [elapsedTime, setElapsedTime] = useState('00:00')

  // Timer logic for current session
  useEffect(() => {
    if (!session || session.status !== 'ongoing') return

    const startTime = new Date(session.startTime).getTime()

    const interval = setInterval(() => {
      const now = new Date().getTime()
      const diff = now - startTime
      const minutes = Math.floor(diff / 60000)
      const seconds = Math.floor((diff % 60000) / 1000)
      const formatted = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
      setElapsedTime(formatted)
    }, 1000)

    return () => clearInterval(interval)
  }, [session])

  const pastSessions: PastSession[] = [
    {
      id: '1',
      role: 'Senior Product Designer',
      time: 'Yesterday',
      duration: '45m',
    },
    {
      id: '2',
      role: 'Full Stack Architect',
      time: '3 days ago',
      duration: '28m',
    },
  ]

  const capitalize = (str?: string) => {
    if (!str) return ''
    return str.charAt(0).toUpperCase() + str.slice(1)
  }

  return (
    <div className="w-80 bg-background border-r border-border flex flex-col h-full shrink-0 select-none">
      {/* Current Session */}
      <div className="p-6 flex-1 flex flex-col justify-start">
        <div className="mb-6">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Current Session
          </span>
          <div className="mt-3 p-4 bg-card border border-border/80 rounded-2xl shadow-sm">
            <h4 className="font-semibold text-foreground text-base tracking-tight">
              {session ? `${capitalize(session.role)} Interview` : 'React Developer Interview'}
            </h4>
            <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4 text-primary" />
              <span>{elapsedTime} elapsed</span>
            </div>
          </div>
        </div>

        {/* Past Sessions */}
        <div className="mt-2 flex-1">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Past Sessions
          </span>
          <div className="mt-3 space-y-3">
            {pastSessions.map((ps) => (
              <div
                key={ps.id}
                className="p-4 hover:bg-card/50 transition-all rounded-xl cursor-pointer group border border-transparent hover:border-border/40"
              >
                <h5 className="font-medium text-foreground text-sm group-hover:text-primary transition-colors">
                  {ps.role}
                </h5>
                <p className="text-xs text-muted-foreground mt-1">
                  {ps.time} • {ps.duration}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* User Profile */}
      <div className="p-6 border-t border-border bg-card/20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm shadow-md border border-white/10">
            AR
          </div>
          <div>
            <div className="font-semibold text-foreground text-sm">Alex Rivera</div>
            <div className="text-xxs text-primary flex items-center gap-0.5 mt-0.5 uppercase tracking-widest font-bold">
              <Award className="w-3 h-3" />
              <span>Pro Member</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
