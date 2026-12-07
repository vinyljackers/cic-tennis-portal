import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import {
  Building2, Calendar, GraduationCap, LayoutDashboard, Search,
  Trophy, Medal, Users, CreditCard, BarChart3, MessageSquare, Settings, BookOpen, Wrench, Shield,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { isManager, isStaff } from '../lib/utils'
import { useClubs, useEvents, useUsers } from '../hooks/useApiData'

interface SearchItem {
  id: string
  label: string
  sublabel: string
  path: string
  category: string
  icon: typeof Search
}

export function CommandPalette() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)

  const staff = user ? isStaff(user.role) : false
  const manager = user ? isManager(user.role) : false

  const { data: users = [] } = useUsers()
  const { data: clubs = [] } = useClubs()
  const { data: events = [] } = useEvents()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((prev) => {
          if (!prev) {
            setQuery('')
            setSelectedIdx(0)
          }
          return !prev
        })
      } else if (e.key === 'Escape') {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const items = useMemo<SearchItem[]>(() => {
    const pageCat = t('commandPalette.page')
    const list: SearchItem[] = [
      { id: 'p-dash', label: t('nav.dashboard'), sublabel: t('dashboard.subtitle'), path: '/', category: pageCat, icon: LayoutDashboard },
      { id: 'p-cal', label: t('nav.calendar'), sublabel: t('calendar.subtitle'), path: '/calendar', category: pageCat, icon: Calendar },
      { id: 'p-cour', label: t('nav.courses'), sublabel: t('courses.subtitle'), path: '/courses', category: pageCat, icon: BookOpen },
      { id: 'p-ev', label: t('nav.events'), sublabel: t('events.subtitle'), path: '/events', category: pageCat, icon: Trophy },
      { id: 'p-lad', label: t('nav.ladder'), sublabel: t('ladder.subtitle'), path: '/ladder', category: pageCat, icon: Medal },
      { id: 'p-teams', label: t('nav.teams'), sublabel: t('teams.subtitle'), path: '/teams', category: pageCat, icon: Shield },
      { id: 'p-str', label: t('nav.stringing'), sublabel: t('stringing.subtitle'), path: '/stringing', category: pageCat, icon: Wrench },
      { id: 'p-bill', label: t('nav.billing'), sublabel: t('billing.subtitle'), path: '/billing', category: pageCat, icon: CreditCard },
      { id: 'p-chat', label: t('nav.chat'), sublabel: t('chat.subtitle'), path: '/chat', category: pageCat, icon: MessageSquare },
      { id: 'p-set', label: t('nav.settings'), sublabel: t('settings.title'), path: '/settings', category: pageCat, icon: Settings },
    ]
    if (staff) {
      list.push(
        { id: 'p-players', label: t('nav.players'), sublabel: t('players.title'), path: '/players', category: pageCat, icon: Users },
        { id: 'p-coaches', label: t('nav.coaches'), sublabel: t('coaches.title'), path: '/coaches', category: pageCat, icon: GraduationCap },
      )
      for (const u of users) {
        if (u.role === 'trainee') {
          list.push({
            id: `u-${u.id}`,
            label: u.full_name,
            sublabel: `${u.email} • KNLTB ${u.knltb_rating ?? '-'}`,
            path: `/players/${u.id}`,
            category: t('commandPalette.player'),
            icon: Users,
          })
        } else if (u.role === 'coach') {
          list.push({
            id: `c-${u.id}`,
            label: u.full_name,
            sublabel: `Coach • ${u.email}`,
            path: '/coaches',
            category: t('commandPalette.coach'),
            icon: GraduationCap,
          })
        }
      }
    }
    if (manager) {
      list.push(
        { id: 'p-clubs', label: t('nav.clubs'), sublabel: t('clubs.subtitle'), path: '/clubs', category: pageCat, icon: Building2 },
        { id: 'p-rep', label: t('nav.reports'), sublabel: t('reports.subtitle'), path: '/reports', category: pageCat, icon: BarChart3 },
      )
      for (const c of clubs) {
        list.push({
          id: `cl-${c.id}`,
          label: c.name,
          sublabel: c.location,
          path: '/clubs',
          category: t('commandPalette.club'),
          icon: Building2,
        })
      }
    }
    for (const ev of events) {
      list.push({
        id: `ev-${ev.id}`,
        label: ev.title,
        sublabel: `${ev.date} • ${ev.location}`,
        path: '/events',
        category: t('commandPalette.event'),
        icon: Trophy,
      })
    }
    return list
  }, [staff, manager, users, clubs, events, t])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items.slice(0, 8)
    return items
      .filter(
        (it) =>
          it.label.toLowerCase().includes(q) ||
          it.sublabel.toLowerCase().includes(q) ||
          it.category.toLowerCase().includes(q),
      )
      .slice(0, 10)
  }, [items, query])

  const choose = (item: SearchItem) => {
    setOpen(false)
    navigate(item.path)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setQuery('')
          setSelectedIdx(0)
          setOpen(true)
        }}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)] hover:bg-[var(--color-surface-tertiary)] text-xs text-[var(--color-text-secondary)] transition-colors"
        aria-label={t('commandPalette.quickSearch')}
      >
        <Search className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{t('commandPalette.quickSearch')}</span>
        <kbd className="hidden md:inline px-1.5 py-0.5 text-[10px] rounded bg-[var(--color-surface)] border border-[var(--color-border)] font-mono">
          Ctrl+K
        </kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Snelle navigatie"
            className="relative w-full max-w-lg bg-[var(--color-surface)] rounded-2xl border border-[var(--color-border)] shadow-2xl overflow-hidden animate-dialog-in"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--color-border)]">
              <Search className="w-4 h-4 text-[var(--color-text-tertiary)]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setSelectedIdx(0)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1))
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault()
                    setSelectedIdx((i) => Math.max(0, i - 1))
                  } else if (e.key === 'Enter' && filtered[selectedIdx]) {
                    e.preventDefault()
                    choose(filtered[selectedIdx])
                  }
                }}
                placeholder={t('commandPalette.searchPlaceholder')}
                className="flex-1 bg-transparent text-sm focus:outline-none text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)]"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--color-surface-secondary)] text-[var(--color-text-tertiary)]"
              >
                ESC
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-sm text-[var(--color-text-tertiary)]">
                  {t('commandPalette.noResults')} &ldquo;{query}&rdquo;
                </p>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon
                  const active = idx === selectedIdx
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => choose(item)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                        active
                          ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400'
                          : 'hover:bg-[var(--color-surface-secondary)]'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-[var(--color-surface-secondary)] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{item.label}</p>
                        <p className="text-xs text-[var(--color-text-tertiary)] truncate">{item.sublabel}</p>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] shrink-0">
                        {item.category}
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
