'use client'

import { Button } from '@/components/ui/button'

interface RoleSelectorProps {
  selectedRole: string | null
  onSelect: (role: string) => void
}

const ROLES = [
  {
    id: 'frontend',
    title: 'Frontend Engineer',
    description: 'React, Vue, Angular, and modern web technologies',
    icon: '🎨',
  },
  {
    id: 'backend',
    title: 'Backend Engineer',
    description: 'Node.js, Python, Java, databases, and APIs',
    icon: '⚙️',
  },
  {
    id: 'fullstack',
    title: 'Full Stack Engineer',
    description: 'End-to-end development with multiple technologies',
    icon: '🔗',
  },
  {
    id: 'devops',
    title: 'DevOps Engineer',
    description: 'Cloud infrastructure, CI/CD, and deployment',
    icon: '☁️',
  },
  {
    id: 'datascience',
    title: 'Data Science',
    description: 'Machine learning, data analysis, and statistics',
    icon: '📊',
  },
  {
    id: 'mobile',
    title: 'Mobile Engineer',
    description: 'iOS, Android, and cross-platform development',
    icon: '📱',
  },
  {
    id: 'hr',
    title: 'HR Specialist',
    description: 'Recruitment, talent acquisition, employee relations, and HR processes',
    icon: '🤝',
  },
]

export function RoleSelector({ selectedRole, onSelect }: RoleSelectorProps) {
  return (
    <div className="space-y-8">
      <div className="text-center space-y-3">
        <h2 className="text-3xl md:text-4xl font-bold">Choose Your Role</h2>
        <p className="text-muted-foreground text-lg">Select the position you&apos;re preparing for</p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ROLES.map((role) => (
          <button
            key={role.id}
            onClick={() => onSelect(role.id)}
            className={`p-6 rounded-xl border-2 transition-all text-left ${
              selectedRole === role.id
                ? 'border-primary bg-primary/10'
                : 'border-border hover:border-primary/50 bg-card hover:bg-card/80'
            }`}
          >
            <div className="space-y-2">
              <div className="text-3xl">{role.icon}</div>
              <h3 className="font-semibold text-lg text-foreground">{role.title}</h3>
              <p className="text-sm text-muted-foreground">{role.description}</p>
            </div>
          </button>
        ))}
      </div>

      {selectedRole && (
        <div className="flex justify-center">
          <div className="text-primary font-medium text-sm bg-primary/10 px-4 py-2 rounded-full">
            Selected: {ROLES.find((r) => r.id === selectedRole)?.title}
          </div>
        </div>
      )}
    </div>
  )
}
