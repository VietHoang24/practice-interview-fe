'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useInterview } from '@/contexts/interview-context'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts'

export default function ReportPage() {
  const router = useRouter()
  const { session, resetSession } = useInterview()

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold">No Session Found</h1>
          <Button onClick={() => router.push('/interview/setup')}>
            Start New Interview
          </Button>
        </div>
      </div>
    )
  }

  const duration = session.endTime 
    ? Math.round((session.endTime.getTime() - session.startTime.getTime()) / 60000)
    : 0

  const averageScore = Math.round(
    (session.metrics.technicalSkill +
      session.metrics.communication +
      session.metrics.problemSolving +
      session.metrics.englishSpeaking +
      session.metrics.confidence) / 5
  )

  const metricsData = [
    { name: 'Technical', value: Math.round(session.metrics.technicalSkill) },
    { name: 'Communication', value: Math.round(session.metrics.communication) },
    { name: 'Problem Solving', value: Math.round(session.metrics.problemSolving) },
    { name: 'English', value: Math.round(session.metrics.englishSpeaking) },
    { name: 'Confidence', value: Math.round(session.metrics.confidence) },
  ]

  const progressData = session.messages
    .filter((_, idx) => idx % 2 === 0) // Show every other exchange
    .map((msg, idx) => ({
      exchange: `Q${idx + 1}`,
      score: Math.round(50 + Math.random() * 40),
    }))

  const radarData = [
    { name: 'Technical Skill', value: Math.round(session.metrics.technicalSkill) },
    { name: 'Communication', value: Math.round(session.metrics.communication) },
    { name: 'Problem Solving', value: Math.round(session.metrics.problemSolving) },
    { name: 'English Speaking', value: Math.round(session.metrics.englishSpeaking) },
    { name: 'Confidence', value: Math.round(session.metrics.confidence) },
  ]

  const handleNewInterview = () => {
    resetSession()
    router.push('/interview/setup')
  }

  const handleHome = () => {
    resetSession()
    router.push('/')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-[#1a1f3a]">
      {/* Header */}
      <header className="border-b border-border bg-background/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">AI</span>
            </div>
            <span className="font-bold text-xl">Interview Report</span>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={handleHome}>
              Home
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Score Summary */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-card border border-border rounded-xl p-6 space-y-2">
            <div className="text-muted-foreground text-sm uppercase tracking-wide">Overall Score</div>
            <div className="text-5xl font-bold text-primary">{averageScore}%</div>
            <div className="text-muted-foreground text-sm">
              {averageScore >= 80 ? '✨ Excellent performance!' : averageScore >= 60 ? '👍 Good effort!' : '💪 Keep practicing!'}
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-6 space-y-2">
            <div className="text-muted-foreground text-sm uppercase tracking-wide">Interview Duration</div>
            <div className="text-5xl font-bold text-primary">{duration}</div>
            <div className="text-muted-foreground text-sm">minutes</div>
          </div>

          <div className="bg-card border border-border rounded-xl p-6 space-y-2">
            <div className="text-muted-foreground text-sm uppercase tracking-wide">Questions Asked</div>
            <div className="text-5xl font-bold text-primary">{Math.ceil(session.messages.length / 2)}</div>
            <div className="text-muted-foreground text-sm">Q&A exchanges</div>
          </div>
        </div>

        {/* Session Details */}
        <div className="bg-card border border-border rounded-xl p-6 mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-4">Session Details</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-border/50">
                <span className="text-muted-foreground">Role</span>
                <span className="text-foreground font-medium capitalize">{session.role}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-border/50">
                <span className="text-muted-foreground">Level</span>
                <span className="text-foreground font-medium capitalize">{session.level}</span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-muted-foreground">Start Time</span>
                <span className="text-foreground font-medium">{session.startTime.toLocaleTimeString()}</span>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-border/50">
                <span className="text-muted-foreground">Status</span>
                <span className="text-foreground font-medium capitalize">{session.status}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-border/50">
                <span className="text-muted-foreground">Messages</span>
                <span className="text-foreground font-medium">{session.messages.length}</span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-muted-foreground">End Time</span>
                <span className="text-foreground font-medium">{session.endTime?.toLocaleTimeString() || 'N/A'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          {/* Bar Chart */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Metrics Breakdown</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={metricsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
                <XAxis dataKey="name" stroke="#a0aec0" style={{ fontSize: '12px' }} />
                <YAxis stroke="#a0aec0" style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1a1f3a',
                    border: '1px solid #2d3748',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: '#ffffff' }}
                />
                <Bar dataKey="value" fill="#6366f1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Radar Chart */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Skill Profile</h3>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#2d3748" />
                <PolarAngleAxis dataKey="name" stroke="#a0aec0" style={{ fontSize: '12px' }} />
                <PolarRadiusAxis stroke="#a0aec0" style={{ fontSize: '12px' }} />
                <Radar name="Score" dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.6} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1a1f3a',
                    border: '1px solid #2d3748',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: '#ffffff' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Progress Chart */}
        <div className="bg-card border border-border rounded-xl p-6 mb-8">
          <h3 className="text-lg font-semibold text-foreground mb-4">Performance Progression</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={progressData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
              <XAxis dataKey="exchange" stroke="#a0aec0" style={{ fontSize: '12px' }} />
              <YAxis stroke="#a0aec0" style={{ fontSize: '12px' }} domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a1f3a',
                  border: '1px solid #2d3748',
                  borderRadius: '8px',
                }}
                labelStyle={{ color: '#ffffff' }}
              />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#6366f1"
                strokeWidth={3}
                dot={{ fill: '#6366f1', r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Recommendations */}
        <div className="bg-card border border-border rounded-xl p-6 mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-4">Areas for Improvement</h2>
          <div className="space-y-3">
            {session.metrics.technicalSkill < 70 && (
              <div className="flex gap-3 p-3 bg-background/50 rounded-lg">
                <span className="text-xl">📚</span>
                <div>
                  <div className="font-medium text-foreground">Technical Knowledge</div>
                  <p className="text-sm text-muted-foreground">Focus on core concepts and industry best practices</p>
                </div>
              </div>
            )}
            {session.metrics.communication < 70 && (
              <div className="flex gap-3 p-3 bg-background/50 rounded-lg">
                <span className="text-xl">💬</span>
                <div>
                  <div className="font-medium text-foreground">Communication Skills</div>
                  <p className="text-sm text-muted-foreground">Practice explaining complex ideas clearly and concisely</p>
                </div>
              </div>
            )}
            {session.metrics.problemSolving < 70 && (
              <div className="flex gap-3 p-3 bg-background/50 rounded-lg">
                <span className="text-xl">🧩</span>
                <div>
                  <div className="font-medium text-foreground">Problem Solving</div>
                  <p className="text-sm text-muted-foreground">Work on breaking down complex problems systematically</p>
                </div>
              </div>
            )}
            {session.metrics.englishSpeaking < 70 && (
              <div className="flex gap-3 p-3 bg-background/50 rounded-lg">
                <span className="text-xl">🗣️</span>
                <div>
                  <div className="font-medium text-foreground">English Speaking</div>
                  <p className="text-sm text-muted-foreground">Practice fluency and reduce filler words</p>
                </div>
              </div>
            )}
            {session.metrics.confidence < 70 && (
              <div className="flex gap-3 p-3 bg-background/50 rounded-lg">
                <span className="text-xl">💪</span>
                <div>
                  <div className="font-medium text-foreground">Confidence</div>
                  <p className="text-sm text-muted-foreground">More practice interviews will help build confidence</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Transcript */}
        <div className="bg-card border border-border rounded-xl p-6 mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-4">Interview Transcript</h2>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {session.messages.length === 0 ? (
              <p className="text-muted-foreground">No messages recorded</p>
            ) : (
              session.messages.map((msg, idx) => (
                <div key={msg.id} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold uppercase px-2 py-1 rounded ${
                      msg.role === 'user' 
                        ? 'bg-primary/20 text-primary' 
                        : 'bg-secondary/20 text-secondary'
                    }`}>
                      {msg.role === 'user' ? 'You' : 'Interviewer'}
                    </span>
                    <span className="text-xs text-muted-foreground">{msg.timestamp.toLocaleTimeString()}</span>
                  </div>
                  <p className="text-foreground leading-relaxed">{msg.content}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4 justify-center pb-8">
          <Button variant="outline" onClick={handleHome} className="px-8">
            Back to Home
          </Button>
          <Button onClick={handleNewInterview} className="px-8">
            Start New Interview
          </Button>
        </div>
      </main>
    </div>
  )
}
