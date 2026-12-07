import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, Clock, PackageCheck, Plus, Trash2, Wrench } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { formatCurrency, formatDate, isStaff } from '../lib/utils'
import {
  useClubs,
  useStringingMutations,
  useStringingOrders,
  useUsers,
} from '../hooks/useApiData'
import type { StringingStatus } from '../types'
import { Badge, Button, Dialog, Input, Select, Textarea } from '../components/ui'
import { StatsCard } from '../components/StatsCard'

const STATUS_BADGE: Record<StringingStatus, 'warning' | 'info' | 'success' | 'default'> = {
  queued: 'warning',
  in_progress: 'info',
  ready: 'success',
  picked_up: 'default',
}

export default function StringingPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const toast = useToast()

  const { data: orders = [], isLoading } = useStringingOrders()
  const { data: clubs = [] } = useClubs()
  const { data: users = [] } = useUsers()
  const { createStringingOrder, updateStringingOrder, deleteStringingOrder } =
    useStringingMutations()

  const staff = user ? isStaff(user.role) : false
  const [filter, setFilter] = useState<'all' | StringingStatus>('all')
  const [modalOpen, setModalOpen] = useState(false)

  const [playerId, setPlayerId] = useState('')
  const [clubId, setClubId] = useState('')
  const [racketModel, setRacketModel] = useState('')
  const [stringType, setStringType] = useState('')
  const [tensionKg, setTensionKg] = useState('24')
  const [price, setPrice] = useState('27.50')
  const [notes, setNotes] = useState('')

  const counts = useMemo(
    () => ({
      queued: orders.filter((o) => o.status === 'queued').length,
      in_progress: orders.filter((o) => o.status === 'in_progress').length,
      ready: orders.filter((o) => o.status === 'ready').length,
      picked_up: orders.filter((o) => o.status === 'picked_up').length,
    }),
    [orders],
  )

  const filtered = useMemo(
    () => (filter === 'all' ? orders : orders.filter((o) => o.status === filter)),
    [orders, filter],
  )

  const openModal = () => {
    setPlayerId(staff ? users.find((u) => u.role === 'trainee')?.id || '' : user?.id || '')
    setClubId(clubs[0]?.id || '')
    setRacketModel('')
    setStringType('')
    setTensionKg('24')
    setPrice('27.50')
    setNotes('')
    setModalOpen(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Wrench className="w-6 h-6 text-primary-600" /> {t('stringing.title')}
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">{t('stringing.subtitle')}</p>
        </div>
        <Button size="sm" onClick={openModal}>
          <Plus className="w-4 h-4" /> {t('stringing.dropOff')}
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title={t('stringing.statuses.queued')}
          value={counts.queued}
          icon={<Clock className="w-5 h-5" />}
          variant="warning"
        />
        <StatsCard
          title={t('stringing.statuses.in_progress')}
          value={counts.in_progress}
          icon={<Wrench className="w-5 h-5" />}
          variant="info"
        />
        <StatsCard
          title={t('stringing.statuses.ready')}
          value={counts.ready}
          icon={<CheckCircle2 className="w-5 h-5" />}
          variant="success"
        />
        <StatsCard
          title={t('stringing.statuses.picked_up')}
          value={counts.picked_up}
          icon={<PackageCheck className="w-5 h-5" />}
        />
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['all', 'queued', 'in_progress', 'ready', 'picked_up'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === st
                ? 'bg-primary-600 text-white'
                : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
            }`}
          >
            {t(`stringing.statuses.${st}`)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary-600 border-t-transparent" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] p-10 text-center text-sm text-[var(--color-text-tertiary)]">
          {t('stringing.empty')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((order) => (
            <div
              key={order.id}
              className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-base">{order.racket_model}</h3>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                    {order.string_type} • <strong>{order.tension_kg} kg</strong> •{' '}
                    {formatCurrency(order.price)}
                  </p>
                  <p className="text-xs text-[var(--color-text-tertiary)] mt-1">
                    {order.user_name}
                    {order.club_name ? ` • ${order.club_name}` : ''} •{' '}
                    {formatDate(order.created_at)}
                  </p>
                </div>
                <Badge variant={STATUS_BADGE[order.status]}>
                  {t(`stringing.statuses.${order.status}`)}
                </Badge>
              </div>

              {order.notes && (
                <p className="text-xs text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)] px-3 py-2 rounded-lg">
                  {order.notes}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-2">
                  {staff && order.status === 'queued' && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updateStringingOrder.isPending}
                      onClick={async () => {
                        await updateStringingOrder.mutateAsync({
                          id: order.id,
                          data: { status: 'in_progress' },
                        })
                        toast.success(t('stringing.statusUpdatedToast'))
                      }}
                    >
                      {t('stringing.markInProgress')}
                    </Button>
                  )}
                  {staff && (order.status === 'queued' || order.status === 'in_progress') && (
                    <Button
                      size="sm"
                      disabled={updateStringingOrder.isPending}
                      onClick={async () => {
                        await updateStringingOrder.mutateAsync({
                          id: order.id,
                          data: { status: 'ready' },
                        })
                        toast.success(t('stringing.statusUpdatedToast'))
                      }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> {t('stringing.markReady')}
                    </Button>
                  )}
                  {staff && order.status === 'ready' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={updateStringingOrder.isPending}
                      onClick={async () => {
                        await updateStringingOrder.mutateAsync({
                          id: order.id,
                          data: { status: 'picked_up', record_payment: true },
                        })
                        toast.success(t('stringing.statusUpdatedToast'))
                      }}
                    >
                      <PackageCheck className="w-3.5 h-3.5" /> {t('stringing.markPickedUp')}
                    </Button>
                  )}
                </div>

                {(staff || order.status === 'queued') && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deleteStringingOrder.mutateAsync(order.id)
                        toast.success(t('common.delete'))
                      } catch (err: any) {
                        toast.error(err.message)
                      }
                    }}
                    className="p-1.5 rounded-lg text-[var(--color-text-tertiary)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                    title={t('common.delete')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} title={t('stringing.dropOff')} size="sm">
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            try {
              await createStringingOrder.mutateAsync({
                ...(staff && playerId ? { user_id: playerId } : {}),
                club_id: clubId || undefined,
                racket_model: racketModel.trim(),
                string_type: stringType.trim(),
                tension_kg: parseFloat(tensionKg) || 24,
                ...(staff ? { price: parseFloat(price) || 25 } : {}),
                notes: notes.trim() || undefined,
              })
              setModalOpen(false)
              toast.success(t('stringing.createdToast'))
            } catch (err: any) {
              toast.error(err.message)
            }
          }}
          className="space-y-4"
        >
          {staff && (
            <Select
              label={t('common.player')}
              value={playerId}
              onChange={(e) => setPlayerId(e.target.value)}
              options={users
                .filter((u) => u.role === 'trainee')
                .map((u) => ({ value: u.id, label: u.full_name }))}
            />
          )}
          <Input
            label={t('stringing.racketModel')}
            placeholder={t('stringing.racketPlaceholder')}
            value={racketModel}
            onChange={(e) => setRacketModel(e.target.value)}
            required
          />
          <Input
            label={t('stringing.stringType')}
            placeholder={t('stringing.stringPlaceholder')}
            value={stringType}
            onChange={(e) => setStringType(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={t('stringing.tensionKg')}
              type="number"
              min="15"
              max="35"
              step="0.5"
              value={tensionKg}
              onChange={(e) => setTensionKg(e.target.value)}
              required
            />
            {staff && (
              <Input
                label={t('stringing.priceEur')}
                type="number"
                min="0"
                step="0.5"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            )}
          </div>
          {clubs.length > 0 && (
            <Select
              label={t('ladder.club')}
              value={clubId}
              onChange={(e) => setClubId(e.target.value)}
              options={[
                { value: '', label: t('common.noPreference') },
                ...clubs.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
          )}
          <Textarea
            label={t('calendar.bookingForm.notes')}
            placeholder={t('stringing.notesPlaceholder')}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <p className="text-[11px] text-[var(--color-text-tertiary)]">
            {t('stringing.readyNotifyHint')}
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={createStringingOrder.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
