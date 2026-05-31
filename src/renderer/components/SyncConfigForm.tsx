import { useState } from 'react'
import { api } from '../lib/api'
import type { SyncConfig } from '../../shared/types'

interface SyncConfigFormProps {
  onSave: () => void
  onCancel: () => void
}

export default function SyncConfigForm({ onSave, onCancel }: SyncConfigFormProps) {
  const [serverUrl, setServerUrl] = useState('https://dav.jianguoyun.com/dav/')
  const [username, setUsername] = useState('')
  const [appPassword, setAppPassword] = useState('')
  const [testing, setTesting] = useState(false)
  const [error, setError] = useState('')

  const handleTest = async () => {
    setTesting(true)
    setError('')

    try {
      const config: SyncConfig = { serverUrl, username, appPassword }
      await api.syncConfigure(config)
      const result = await api.syncTest()

      if (result.success) {
        onSave()
      } else {
        setError(result.error || 'Connection failed')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed')
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm text-gray-400 mb-1">Server URL</label>
        <input
          type="text"
          value={serverUrl}
          onChange={(e) => setServerUrl(e.target.value)}
          className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
        />
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1">Username</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
          placeholder="your@email.com"
        />
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1">App Password</label>
        <input
          type="password"
          value={appPassword}
          onChange={(e) => setAppPassword(e.target.value)}
          className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
          placeholder="Generate from Jianguo settings"
        />
      </div>

      {error && (
        <p className="text-red-400 text-sm">{error}</p>
      )}

      <div className="flex space-x-3">
        <button
          onClick={handleTest}
          disabled={testing}
          className="flex-1 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          {testing ? 'Testing...' : 'Test & Save'}
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-3 bg-gray-700 text-white rounded-md hover:bg-gray-600"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
