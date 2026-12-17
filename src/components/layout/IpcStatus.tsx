import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

type Status = 'checking' | 'ok' | 'error'

export function IpcStatus() {
  const { t } = useTranslation()
  const [status, setStatus] = useState<Status>('checking')

  useEffect(() => {
    let cancelled = false
    window.joysnap
      .ping()
      .then((reply) => {
        if (!cancelled) setStatus(reply === 'pong' ? 'ok' : 'error')
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const label =
    status === 'checking' ? t('ipc.checking') : status === 'ok' ? t('ipc.ok') : t('ipc.error')

  return (
    <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground" title={label}>
      <span
        className={cn(
          'size-1.5 rounded-full',
          status === 'ok' && 'bg-emerald-500',
          status === 'error' && 'bg-destructive',
          status === 'checking' && 'animate-pulse bg-muted-foreground'
        )}
        aria-hidden="true"
      />
      <span className="hidden sm:inline">{label}</span>
    </span>
  )
}
