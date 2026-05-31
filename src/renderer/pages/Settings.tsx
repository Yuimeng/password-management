import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

export default function Settings() {
  const navigate = useNavigate()
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [syncStatus, setSyncStatus] = useState<{ configured: boolean; lastSync?: number }>({ configured: false })

  useEffect(() => {
    loadSyncStatus()
  }, [])

  const loadSyncStatus = async () => {
    const status = await api.syncStatus()
    setSyncStatus(status)
  }

  const handleClearSyncConfig = async () => {
    await api.syncClearConfig()
    setSyncStatus({ configured: false })
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match')
      return
    }

    setLoading(true)

    try {
      const result = await api.settingsChangeMasterPassword(oldPassword, newPassword)
      if (result) {
        setSuccess('Master password changed successfully')
        setOldPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        setError('Incorrect current master password')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to change password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-800">
        <button
          onClick={() => navigate('/')}
          className="text-gray-400 hover:text-white"
        >
          ← Back
        </button>
        <h1 className="text-xl font-bold text-white">Settings</h1>
        <div className="w-10"></div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-md mx-auto">
          <h2 className="text-lg font-semibold text-white mb-4">Change Master Password</h2>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Current Password</label>
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
              />
            </div>

            {error && (
              <p className="text-red-400 text-sm">{error}</p>
            )}

            {success && (
              <p className="text-green-400 text-sm">{success}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Changing...' : 'Change Password'}
            </button>
          </form>

          <div className="mt-8">
            <h2 className="text-lg font-semibold text-white mb-4">Cloud Sync</h2>

            <div className="space-y-4">
              <div className="p-4 bg-gray-800 rounded-md">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white">Status</span>
                  <span className={syncStatus.configured ? 'text-green-400' : 'text-gray-400'}>
                    {syncStatus.configured ? 'Configured' : 'Not configured'}
                  </span>
                </div>

                {syncStatus.lastSync && (
                  <p className="text-sm text-gray-400">
                    Last synced: {new Date(syncStatus.lastSync).toLocaleString()}
                  </p>
                )}
              </div>

              {syncStatus.configured && (
                <button
                  onClick={handleClearSyncConfig}
                  className="w-full py-2 text-sm text-red-400 hover:text-red-300"
                >
                  Clear Sync Configuration
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
