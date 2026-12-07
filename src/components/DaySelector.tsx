import { cn } from '../lib/utils'

const DAYS = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo']
const DAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

interface DaySelectorProps {
  selected: string[]
  onChange: (days: string[]) => void
  language?: 'nl' | 'en'
}

export function DaySelector({ selected, onChange, language = 'nl' }: DaySelectorProps) {
  const days = language === 'nl' ? DAYS : DAYS_EN

  const toggle = (day: string) => {
    if (selected.includes(day)) {
      onChange(selected.filter((d) => d !== day))
    } else {
      onChange([...selected, day])
    }
  }

  return (
    <div className="flex gap-1.5 flex-wrap">
      {days.map((day) => (
        <button
          key={day}
          type="button"
          onClick={() => toggle(day)}
          className={cn(
            'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
            selected.includes(day)
              ? 'bg-primary-600 text-white'
              : 'bg-[var(--color-surface-tertiary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-tertiary)]'
          )}
        >
          {day}
        </button>
      ))}
    </div>
  )
}
