'use client'

import { FeedbackMetrics } from '@/contexts/interview-context'

interface FeedbackMetricsProps {
  metrics: FeedbackMetrics
}

const METRIC_LABELS = {
  technicalSkill: 'Technical Skill',
  communication: 'Communication',
  problemSolving: 'Problem Solving',
  englishSpeaking: 'English Speaking',
  confidence: 'Confidence',
}

const METRIC_COLORS = {
  technicalSkill: 'from-blue-500 to-blue-600',
  communication: 'from-purple-500 to-purple-600',
  problemSolving: 'from-green-500 to-green-600',
  englishSpeaking: 'from-orange-500 to-orange-600',
  confidence: 'from-pink-500 to-pink-600',
}

export function FeedbackMetricsComponent({ metrics }: FeedbackMetricsProps) {
  const metricEntries = Object.entries(metrics) as [keyof FeedbackMetrics, number][]

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-foreground text-sm uppercase tracking-wide">Real-time Feedback</h3>
      <div className="space-y-4">
        {metricEntries.map(([key, value]) => (
          <div key={key} className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{METRIC_LABELS[key]}</span>
              <span className="font-semibold text-foreground">{value}%</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${METRIC_COLORS[key]} transition-all duration-500`}
                style={{ width: `${value}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
