import type { ReactNode } from 'react'
import { cn } from '../lib/utils'

interface InfoBlockProps {
  title: string
  children: ReactNode
  className?: string
}

export function InfoBlock({ title, children, className }: InfoBlockProps) {
  return (
    <div className={cn('rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5', className)}>
      <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-3">{title}</h3>
      {children}
    </div>
  )
}
