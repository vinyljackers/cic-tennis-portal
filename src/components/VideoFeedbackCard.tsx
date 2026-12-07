import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ExternalLink, Plus, Trash2, Video } from 'lucide-react'
import { usePlayerVideoMutations, usePlayerVideos } from '../hooks/useApiData'
import { useToast } from '../contexts/ToastContext'
import { formatDate } from '../lib/utils'
import { Badge, Button, Dialog, Input, Select, Textarea } from './ui'

interface VideoFeedbackCardProps {
  playerId: string
  canManage?: boolean
  title?: string
}

export function VideoFeedbackCard({ playerId, canManage = false, title }: VideoFeedbackCardProps) {
  const { t } = useTranslation()
  const toast = useToast()
  const { data: videos = [] } = usePlayerVideos(playerId)
  const { addPlayerVideo, deletePlayerVideo } = usePlayerVideoMutations(playerId)

  const displayTitle = title ?? t('videos.title')
  const [modalOpen, setModalOpen] = useState(false)
  const [vidTitle, setVidTitle] = useState('')
  const [vidUrl, setVidUrl] = useState('')
  const [vidCategory, setVidCategory] = useState('technique')
  const [vidNotes, setVidNotes] = useState('')

  return (
    <div className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Video className="w-5 h-5 text-primary-600" />
          {displayTitle}
        </h2>
        {canManage && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setVidTitle('')
              setVidUrl('')
              setVidCategory('technique')
              setVidNotes('')
              setModalOpen(true)
            }}
          >
            <Plus className="w-3.5 h-3.5" /> {t('videos.addBtn')}
          </Button>
        )}
      </div>

      {videos.length === 0 ? (
        <p className="text-sm text-[var(--color-text-tertiary)]">{t('videos.empty')}</p>
      ) : (
        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
          {videos.map((v) => (
            <div
              key={v.id}
              className="p-3.5 rounded-lg bg-[var(--color-surface-secondary)] border border-[var(--color-border)] flex items-start justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm">{v.title}</span>
                  <Badge variant="info">{v.category}</Badge>
                  <span className="text-[11px] text-[var(--color-text-tertiary)]">
                    {formatDate(v.recorded_at)}
                    {v.coach_name ? ` • ${v.coach_name}` : ''}
                  </span>
                </div>
                {v.timestamp_notes && (
                  <p className="text-xs text-[var(--color-text-secondary)]">{v.timestamp_notes}</p>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={v.video_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-tertiary)] text-xs font-medium text-primary-600"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> {t('videos.openLink')}
                </a>
                {canManage && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deletePlayerVideo.mutateAsync(v.id)
                      toast.success(t('videos.deletedToast'))
                    }}
                    className="p-1.5 rounded-lg text-[var(--color-text-tertiary)] hover:text-red-500"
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

      {canManage && (
        <Dialog open={modalOpen} onClose={() => setModalOpen(false)} title={t('videos.addBtn')} size="sm">
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              try {
                await addPlayerVideo.mutateAsync({
                  title: vidTitle.trim(),
                  video_url: vidUrl.trim(),
                  category: vidCategory,
                  timestamp_notes: vidNotes.trim() || undefined,
                })
                setModalOpen(false)
                toast.success(t('videos.savedToast'))
              } catch (err: any) {
                toast.error(err.message)
              }
            }}
            className="space-y-4"
          >
            <Input
              label={t('videos.titleLabel')}
              placeholder={t('videos.titlePlaceholder')}
              value={vidTitle}
              onChange={(e) => setVidTitle(e.target.value)}
              required
            />
            <Input
              label={t('videos.urlLabel')}
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={vidUrl}
              onChange={(e) => setVidUrl(e.target.value)}
              required
            />
            <Select
              label={t('videos.categoryLabel')}
              value={vidCategory}
              onChange={(e) => setVidCategory(e.target.value)}
              options={[
                { value: 'technique', label: 'Technique' },
                { value: 'serve', label: 'Serve & Return' },
                { value: 'matchplay', label: 'Matchplay' },
                { value: 'footwork', label: 'Footwork' },
              ]}
            />
            <Textarea
              label={t('videos.notesLabel')}
              placeholder={t('videos.notesPlaceholder')}
              value={vidNotes}
              onChange={(e) => setVidNotes(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={addPlayerVideo.isPending}>
                {t('common.save')}
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}
