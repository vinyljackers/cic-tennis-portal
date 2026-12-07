import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { isStaff, formatDate, formatTime, formatCurrency } from '../lib/utils'
import { VIPBadge } from '../components/VIPBadge'
import { InfoBlock } from '../components/InfoBlock'
import { RatingProgressionCard } from '../components/RatingProgressionCard'
import { PlayerGoalsCard } from '../components/PlayerGoalsCard'
import { SkillRadarCard } from '../components/SkillRadarCard'
import { VideoFeedbackCard } from '../components/VideoFeedbackCard'
import { PlayerAchievementsCard } from '../components/PlayerAchievementsCard'
import { Button, Badge, Dialog, Input, Textarea } from '../components/ui'
import { ArrowLeft, Mail, Phone, Calendar, Star, Package, Clock, TrendingUp } from 'lucide-react'
import {
  useAddPlayerRating,
  useBookings,
  usePlayerRatings,
  useUserPackages,
  useUsers,
  useUserSettings,
} from '../hooks/useApiData'

const ATTENDANCE_LABELS: Record<string, string> = {
  present: 'Aanwezig',
  late: 'Te laat',
  no_show: 'No-show',
  rain_cancelled: 'Regen geannuleerd',
}

export default function PlayerProfilePage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const toast = useToast()

  const { data: users = [], isLoading } = useUsers()
  const { data: bookings = [] } = useBookings()
  const { data: userPackages = [] } = useUserPackages()
  const { data: playerSettings = {} } = useUserSettings(id)
  const { data: ratingHistory = [] } = usePlayerRatings(id)
  const addRating = useAddPlayerRating(id)

  const [ratingModalOpen, setRatingModalOpen] = useState(false)
  const [newKnltb, setNewKnltb] = useState('')
  const [newCic, setNewCic] = useState('')
  const [ratingNotes, setRatingNotes] = useState('')

  const player = users.find((u) => u.id === id)
  const staff = currentUser ? isStaff(currentUser.role) : false

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  if (!player) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate('/players')}>
          <ArrowLeft className="w-4 h-4" /> {t('common.back')}
        </Button>
        <p className="text-[var(--color-text-tertiary)]">{t('players.noPlayers')}</p>
      </div>
    )
  }

  const playerBookings = bookings.filter(
    (b) => b.user_id === player.id || (b.participants || []).some((p) => p.user_id === player.id),
  )
  const playerPackages = userPackages.filter((up) => up.user_id === player.id && up.active)

  const parseSetting = <T,>(key: string, fallback: T): T => {
    const raw = playerSettings[key]
    if (!raw) return fallback
    try {
      return JSON.parse(raw) as T
    } catch {
      return raw as unknown as T
    }
  }

  const availSlots = parseSetting<{ day: string; start: string; end: string }[]>('avail_slots', [])
  const prefLevel = parseSetting<string>('pref_level', '-')
  const prefCoach = parseSetting<string>('pref_coach', '-')
  const courtPref = parseSetting<string>('court_pref', '-')
  const prefDays = parseSetting<string[]>('pref_days', [])

  const openRatingModal = () => {
    setNewKnltb(player.knltb_rating ? String(player.knltb_rating) : '')
    setNewCic(player.cic_rating ? String(player.cic_rating) : '')
    setRatingNotes('')
    setRatingModalOpen(true)
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => navigate('/players')} className="mb-2">
        <ArrowLeft className="w-4 h-4" /> {t('common.back')}
      </Button>

      {/* Profile Header */}
      <div className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] p-6">
        <div className="flex flex-col sm:flex-row items-start gap-5">
          <div className="w-20 h-20 rounded-full bg-primary-100 dark:bg-primary-900/20 flex items-center justify-center font-bold text-2xl text-primary-700 dark:text-primary-400">
            {player.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold">{player.full_name}</h1>
              <VIPBadge tier={player.vip_tier} size="md" />
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-[var(--color-text-secondary)]">
              <span className="flex items-center gap-1.5"><Mail className="w-4 h-4" />{player.email}</span>
              {player.phone && <span className="flex items-center gap-1.5"><Phone className="w-4 h-4" />{player.phone}</span>}
              {player.created_at && (
                <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" />Lid sinds {formatDate(player.created_at)}</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4 mt-3">
              {player.knltb_rating && (
                <span className="flex items-center gap-1 text-sm"><Star className="w-4 h-4 text-yellow-500" /> KNLTB: {player.knltb_rating}</span>
              )}
              {player.cic_rating && (
                <span className="flex items-center gap-1 text-sm"><Star className="w-4 h-4 text-primary-500" /> CIC: {player.cic_rating}</span>
              )}
              {staff && (
                <Button size="sm" variant="outline" onClick={openRatingModal}>
                  <TrendingUp className="w-3.5 h-3.5" /> Update Rating
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rating Progression */}
        <RatingProgressionCard
          knltbRating={player.knltb_rating}
          cicRating={player.cic_rating}
          history={ratingHistory}
          onUpdateClick={staff ? openRatingModal : undefined}
        />

        {/* Player Development Goals */}
        <PlayerGoalsCard playerId={player.id} canManage={staff} />

        {/* 6-Axis Technical Skill Radar */}
        <SkillRadarCard playerId={player.id} canManage={staff} />

        {/* Player Achievements & Gamification */}
        <PlayerAchievementsCard playerId={player.id} />

        {/* Coaching Video Clips & Analysis */}
        <VideoFeedbackCard playerId={player.id} canManage={staff} />

        {/* Active Packages */}
        <InfoBlock title={t('playerProfile.activePackages')}>
          {playerPackages.length === 0 ? (
            <p className="text-sm text-[var(--color-text-tertiary)]">{t('billing.noPackages')}</p>
          ) : (
            playerPackages.map((pkg) => (
              <div key={pkg.id} className="p-4 rounded-lg bg-[var(--color-surface-secondary)] mb-3 last:mb-0">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-primary-600" />
                    <span className="font-medium text-sm">{pkg.package?.name || 'Pakket'}</span>
                  </div>
                  {pkg.package?.price !== undefined && (
                    <span className="text-sm font-semibold text-primary-600">{formatCurrency(pkg.package.price)}</span>
                  )}
                </div>
                <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)] mb-2">
                  <span>{pkg.lessons_remaining}/{pkg.lessons_total} {t('playerProfile.lessonsRemaining')}</span>
                  <span>{t('playerProfile.expires')}: {formatDate(pkg.expires_at)}</span>
                </div>
                <div className="w-full bg-[var(--color-surface-tertiary)] rounded-full h-2">
                  <div className="bg-primary-500 h-2 rounded-full" style={{ width: `${pkg.lessons_total > 0 ? (pkg.lessons_remaining / pkg.lessons_total) * 100 : 0}%` }} />
                </div>
              </div>
            ))
          )}
        </InfoBlock>

        {/* Availability & Preferences */}
        <InfoBlock title={t('playerProfile.availabilityPreferences')}>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-[var(--color-text-tertiary)] mb-1.5">{t('playerProfile.availableTimeSlots')}</p>
              {availSlots.length === 0 ? (
                <p className="text-sm text-[var(--color-text-tertiary)]">Nog niet ingesteld</p>
              ) : (
                availSlots.map((slot, i) => (
                  <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg bg-[var(--color-surface-secondary)] mb-1.5">
                    <Clock className="w-4 h-4 text-primary-500" />
                    <span className="text-sm font-medium w-8">{slot.day}</span>
                    <span className="text-sm text-[var(--color-text-secondary)]">{slot.start} - {slot.end}</span>
                  </div>
                ))
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--color-border)]">
              <div>
                <p className="text-xs text-[var(--color-text-tertiary)]">{t('playerProfile.level')}</p>
                <p className="text-sm font-medium">{prefLevel}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-tertiary)]">{t('playerProfile.preferredCoach')}</p>
                <p className="text-sm font-medium">{prefCoach}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-tertiary)]">{t('playerProfile.courtPreference')}</p>
                <p className="text-sm font-medium">{courtPref}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-tertiary)]">{t('playerProfile.preferredDays')}</p>
                <p className="text-sm font-medium">{prefDays.length > 0 ? prefDays.join(', ') : '-'}</p>
              </div>
            </div>
          </div>
        </InfoBlock>

        {/* Booking History */}
        <InfoBlock title={t('playerProfile.bookingHistory')}>
          {playerBookings.length === 0 ? (
            <p className="text-sm text-[var(--color-text-tertiary)]">{t('dashboard.noUpcomingLessons')}</p>
          ) : (
            <div className="space-y-3">
              {playerBookings.map((b) => (
                <div key={b.id} className="p-3 rounded-lg bg-[var(--color-surface-secondary)] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">{formatDate(b.date)} • {formatTime(b.start_time)} - {formatTime(b.end_time)}</p>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        {b.coach?.full_name || 'Coach'} • {b.club?.name || 'Club'}{b.court_name ? ` (${b.court_name})` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {b.attendance && (
                        <Badge variant={b.attendance === 'present' ? 'success' : 'warning'}>
                          {ATTENDANCE_LABELS[b.attendance] || b.attendance}
                        </Badge>
                      )}
                      <Badge variant={b.status === 'confirmed' ? 'success' : b.status === 'completed' ? 'info' : b.status === 'cancelled' ? 'danger' : 'warning'}>
                        {b.status}
                      </Badge>
                    </div>
                  </div>
                  {b.coach_notes && (
                    <p className="text-xs text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20 px-2.5 py-1.5 rounded">
                      Coach feedback: {b.coach_notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </InfoBlock>
      </div>

      {/* Update Rating Dialog */}
      <Dialog open={ratingModalOpen} onClose={() => setRatingModalOpen(false)} title={`Update Rating — ${player.full_name}`} size="sm">
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            try {
              await addRating.mutateAsync({
                knltb_rating: newKnltb ? parseFloat(newKnltb) : undefined,
                cic_rating: newCic ? parseFloat(newCic) : undefined,
                notes: ratingNotes,
              })
              setRatingModalOpen(false)
              toast.success('Rating opgeslagen')
            } catch (err: any) {
              toast.error(err.message)
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <Input label="KNLTB Rating (9 → 1)" type="number" step="0.1" min="1" max="9" value={newKnltb} onChange={(e) => setNewKnltb(e.target.value)} />
            <Input label="CIC Rating (1 → 10)" type="number" step="0.1" min="1" max="10" value={newCic} onChange={(e) => setNewCic(e.target.value)} />
          </div>
          <Textarea label="Evaluatienotitie" value={ratingNotes} onChange={(e) => setRatingNotes(e.target.value)} placeholder="Bijv. vooruitgang backhand & service..." />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRatingModalOpen(false)}>{t('common.cancel')}</Button>
            <Button type="submit" disabled={addRating.isPending}>{t('common.save')}</Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
