import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'
import SyncDialog from './SyncDialog'

export default function SyncButton({ onSyncComplete }: { onSyncComplete?: () => void }) {
  const { t } = useTranslation()
  const [showDialog, setShowDialog] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')

  useEffect(() => {
    checkSyncStatus()
  }, [])

  const checkSyncStatus = async () => {
    const syncStatus = await api.syncStatus()
    if (!syncStatus.configured) {
      // Show configuration dialog on first use
    }
  }

  const handleSync = async () => {
    setSyncing(true)
    setStatus('idle')

    try {
      const result = await api.syncUpload()
      if (result.success) {
        setStatus('success')
      } else {
        setStatus('error')
      }
    } catch (error) {
      setStatus('error')
    } finally {
      setSyncing(false)
      setTimeout(() => setStatus('idle'), 3000)
    }
  }

  return (
    <>
      <button
        onClick={() => setShowDialog(true)}
        className={`p-2 rounded-md transition-colors ${
          syncing
            ? 'animate-spin text-primary'
            : status === 'success'
            ? 'text-green-500'
            : status === 'error'
            ? 'text-destructive'
            : 'text-muted-foreground hover:text-foreground'
        }`}
        disabled={syncing}
        title={t('settings.cloudSync')}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path d="M5.5 16a3.5 3.5 0 01-.369-6.98 4 4 0 117.753-1.977A4.5 4.5 0 1113.5 16h-8z" />
        </svg>
      </button>

      {showDialog && (
        <SyncDialog onClose={() => setShowDialog(false)} onSyncComplete={onSyncComplete} />
      )}
    </>
  )
}
