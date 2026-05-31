import { useState } from 'react'
import { api } from '../lib/api'

interface UnlockProps {
  initialized: boolean
  onUnlock: () => void
}

export default function Unlock({ initialized, onUnlock }: UnlockProps) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (!initialized) {
        if (password.length < 8) {
          setError('Master password must be at least 8 characters')
          setLoading(false)
          return
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match')
          setLoading(false)
          return
        }
        await api.vaultCreate(password)
        onUnlock()
      } else {
        const success = await api.vaultUnlock(password)
        if (success) {
          onUnlock()
        } else {
          setError('Incorrect master password')
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center h-screen bg-gray-900">
      <div className="w-full max-w-sm p-8 bg-gray-800 rounded-lg shadow-lg">
        <h1 className="text-2xl font-bold text-white text-center mb-2">
          Password Manager
        </h1>
        <p className="text-gray-400 text-center mb-6">
          {initialized ? 'Enter your master password' : 'Create a master password'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="password"
              placeholder="Master password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-gray-700 text-white rounded-md border border-gray-600 focus:outline-none focus:border-blue-500"
              autoFocus
            />
          </div>

          {!initialized && (
            <div>
              <input
                type="password"
                placeholder="Confirm master password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-700 text-white rounded-md border border-gray-600 focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          {error && (
            <p className="text-red-400 text-sm">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Working...' : initialized ? 'Unlock' : 'Create Vault'}
          </button>
        </form>
      </div>
    </div>
  )
}
