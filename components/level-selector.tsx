'use client'

import { Button } from '@/components/ui/button'

interface LevelSelectorProps {
  selectedLevel: string | null
  onSelect: (level: string) => void
}

const LEVELS = [
  {
    id: 'junior',
    title: 'Junior Level',
    description: '0-2 years of experience',
    details: 'Entry-level questions, focus on fundamentals and learning',
    icon: '🌱',
  },
  {
    id: 'mid',
    title: 'Mid Level',
    description: '2-5 years of experience',
    details: 'Intermediate questions, system design, and best practices',
    icon: '🌿',
  },
  {
    id: 'senior',
    title: 'Senior Level',
    description: '5+ years of experience',
    details: 'Advanced questions, architecture, and leadership',
    icon: '🌳',
  },
]

export function LevelSelector({ selectedLevel, onSelect }: LevelSelectorProps) {
  return (
    <div className="space-y-8">
      <div className="text-center space-y-3">
        <h2 className="text-3xl md:text-4xl font-bold">Select Your Level</h2>
        <p className="text-muted-foreground text-lg">We&apos;ll tailor questions to match your experience</p>
      </div>

      <div className="grid gap-4 max-w-2xl mx-auto">
        {LEVELS.map((level) => (
          <button
            key={level.id}
            onClick={() => onSelect(level.id)}
            className={`p-6 rounded-xl border-2 transition-all text-left ${
              selectedLevel === level.id
                ? 'border-primary bg-primary/10'
                : 'border-border hover:border-primary/50 bg-card hover:bg-card/80'
            }`}
          >
            <div className="flex items-start gap-4">
              <div className="text-3xl flex-shrink-0">{level.icon}</div>
              <div className="flex-1 space-y-2">
                <h3 className="font-semibold text-lg text-foreground">{level.title}</h3>
                <p className="text-sm text-muted-foreground">{level.description}</p>
                <p className="text-sm text-foreground/70">{level.details}</p>
              </div>
            </div>
          </button>
        ))}
      </div>

      {selectedLevel && (
        <div className="flex justify-center">
          <div className="text-primary font-medium text-sm bg-primary/10 px-4 py-2 rounded-full">
            Level: {LEVELS.find((l) => l.id === selectedLevel)?.title}
          </div>
        </div>
      )}
    </div>
  )
}
