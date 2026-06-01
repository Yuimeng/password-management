import { useState, useEffect } from 'react'
import { api } from '../lib/api'
import SyncConfigForm from './SyncConfigForm'

interface SyncDialogProps {
  onClose: () => void
  onSyncComplete?: () => void
}

export default function SyncDialog({ onClose, onSyncComplete }: SyncDialogProps) {
  const [configured, setConfigured] = useState(false)
  const [lastSync, setLastSync] = useState<number | undefined>()
  const [showConfig, setShowConfig] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    checkStatus()
  }, [])

  const checkStatus = async () => {
    const status = await api.syncStatus()
    setConfigured(status.configured)
    setLastSync(status.lastSync)
    if (!status.configured) {
      setShowConfig(true)
    }
  }

  const handleUpload = async () => {
    setSyncing(true)
    setMessage('')

    try {
      const result = await api.syncUpload()
      if (result.success) {
        setMessage('Upload successful')
        onSyncComplete?.()
        checkStatus()
      } else {
        setMessage(`Upload failed: ${result.error}`)
      }
    } catch (error) {
      setMessage(`Upload failed: ${error}`)
    } finally {
      setSyncing(false)
    }
  }

  const handleDownload = async () => {
    setSyncing(true)
    setMessage('')

    try {
      const result = await api.syncDownload()
      if (result.success) {
        setMessage('Download successful')
        onSyncComplete?.()
        checkStatus()
      } else {
        setMessage(`Download failed: ${result.error}`)
      }
    } catch (error) {
      setMessage(`Download failed: ${error}`)
    } finally {
      setSyncing(false)
    }
  }

  const handleExport = async () => {
    setSyncing(true)
    setMessage('')

    try {
      const result = await api.syncExportJson()
      if (result.success) {
        setMessage('Export successful')
      } else {
        setMessage(`Export failed: ${result.error}`)
      }
    } catch (error) {
      setMessage(`Export failed: ${error}`)
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg p-6 w-96 max-w-full">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">Cloud Sync</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            ✕
          </button>
        </div>

        {showConfig ? (
          <SyncConfigForm
            onSave={() => {
              setShowConfig(false)
              checkStatus()
            }}
            onCancel={() => {
              if (configured) {
                setShowConfig(false)
              } else {
                onClose()
              }
            }}
          />
        ) : (
          <div className="space-y-4">
            {lastSync && (
              <p className="text-sm text-gray-400">
                Last synced: {new Date(lastSync).toLocaleString()}
              </p>
            )}

            <button
              onClick={handleUpload}
              disabled={syncing}
              className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {syncing ? 'Syncing...' : 'Upload to Cloud'}
            </button>

            <button
              onClick={handleDownload}
              disabled={syncing}
              className="w-full py-3 bg-gray-700 text-white rounded-md hover:bg-gray-600 disabled:opacity-50"
            >
              Download from Cloud
            </button>

            <button
              onClick={handleExport}
              disabled={syncing}
              className="w-full py-3 bg-gray-700 text-white rounded-md hover:bg-gray-600 disabled:opacity-50"
            >
              Export JSON
            </button>

            <button
              onClick={() => setShowConfig(true)}
              className="w-full py-2 text-sm text-gray-400 hover:text-white"
            >
              Sync Settings
            </button>

            {message && (
              <p className={`text-sm ${message.includes('failed') ? 'text-red-400' : 'text-green-400'}`}>
                {message}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
