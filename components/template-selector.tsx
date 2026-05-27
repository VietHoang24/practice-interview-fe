'use client'

import { useEffect, useState } from 'react'
import { FileText, ChevronRight, RefreshCw, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Question {
  id: string
  topic: string
  question: string
  difficulty: number
}

interface Template {
  id: string
  name: string
  description: string | null
  questions: Question[]
}

interface TemplateSelectorProps {
  role: string
  level: string
  selectedTemplateId: string | null
  onSelect: (templateId: string) => void
}

export function TemplateSelector({
  role,
  level,
  selectedTemplateId,
  onSelect,
}: TemplateSelectorProps) {
  const [templates, setTemplates] = useState<Template[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTemplates = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/interviews'
      const response = await fetch(
        `${baseUrl}/templates?role=${role.toLowerCase()}&level=${level.toLowerCase()}`
      )
      if (!response.ok) {
        throw new Error('Failed to fetch interview templates')
      }
      const data = await response.json()
      setTemplates(data)

      // Auto-select the first template if none is selected
      if (data.length > 0 && !selectedTemplateId) {
        onSelect(data[0].id)
      }
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Could not load templates. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchTemplates()
  }, [role, level])

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <RefreshCw className="w-8 h-8 text-primary animate-spin" />
        <p className="text-muted-foreground text-sm">Loading interview templates...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center space-y-4 bg-destructive/10 border border-destructive/20 rounded-xl p-6">
        <AlertTriangle className="w-10 h-10 text-destructive" />
        <h3 className="font-semibold text-lg text-foreground">Failed to Load Templates</h3>
        <p className="text-sm text-muted-foreground max-w-md">{error}</p>
        <Button onClick={fetchTemplates} variant="outline" size="sm">
          Retry Loading
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-8 select-none">
      <div className="text-center space-y-3">
        <h2 className="text-3xl md:text-4xl font-bold">Select Question Template</h2>
        <p className="text-muted-foreground text-lg">
          Choose a tailored question set for your upcoming session
        </p>
      </div>

      <div className="grid gap-4 max-w-2xl mx-auto">
        {templates.map((tpl) => {
          const isSelected = selectedTemplateId === tpl.id
          return (
            <button
              key={tpl.id}
              onClick={() => onSelect(tpl.id)}
              className={`p-6 rounded-xl border-2 transition-all duration-200 text-left flex items-start gap-5 cursor-pointer outline-none ${
                isSelected
                  ? 'border-primary bg-primary/10 shadow-md shadow-primary/5'
                  : 'border-border hover:border-primary/50 bg-card hover:bg-card/85'
              }`}
            >
              {/* Template Icon / Info */}
              <div className="w-12 h-12 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center flex-shrink-0 border border-indigo-500/20">
                <FileText className="w-6 h-6" />
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-lg text-foreground truncate">{tpl.name}</h3>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 whitespace-nowrap">
                    {tpl.questions.length} Questions
                  </span>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {tpl.description || 'No description provided for this template.'}
                </p>
              </div>

              <ChevronRight
                className={`w-5 h-5 text-muted-foreground flex-shrink-0 self-center transition-transform ${
                  isSelected ? 'translate-x-1 text-primary' : ''
                }`}
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}
