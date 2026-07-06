'use client'

import { Languages } from 'lucide-react'
import { useInterview } from '@/contexts/interview-context'

export function LanguageSelector() {
  const { language, setLanguage } = useInterview()

  return (
    <div className="flex items-center gap-1.5 bg-card/60 backdrop-blur-md border border-border/60 rounded-xl px-2.5 py-1.5 hover:bg-card hover:border-border transition-all duration-200">
      <Languages className="w-4 h-4 text-muted-foreground" />
      <select
        className="bg-transparent text-xs outline-none border-none cursor-pointer text-foreground font-semibold pr-1 hover:text-primary transition-colors focus:ring-0"
        value={language}
        onChange={(e) => setLanguage(e.target.value as 'en-US' | 'vi-VN')}
      >
        <option value="en-US" className="bg-[#0a0e27] text-foreground font-medium py-1">EN</option>
        <option value="vi-VN" className="bg-[#0a0e27] text-foreground font-medium py-1">VI</option>
      </select>
    </div>
  )
}
