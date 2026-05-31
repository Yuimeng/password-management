import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import type { VaultEntry, VaultEntryInput } from '../../../shared/types'

export default function EntryDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isNew = !id || id === 'new'

  const [entry, setEntry] = useState<VaultEntry | null>(null)
  const [form, setForm] = useState<VaultEntryInput>({
    title: '',
    username: '',
    password: '',
    url: '',
    notes: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isNew && id) {
      loadEntry(id)
    }
  }, [id, isNew])

  const loadEntry = async (entryId: string) => {
    setLoading(true)
    const data = await api.entryGet(entryId)
    if (data) {
      setEntry(data)
      setForm({
        title: data.title,
        username: data.username,
        password: data.password,
        url: data.url ?? '',
        notes: data.notes ?? ''
      })
    }
    setLoading(false)
  }

  const handleSave = async () => {
    if (!form.title || !form.username || !form.password) {
      setError('Title, username, and password are required')
      return
    }

    setSaving(true)
    setError('')

    try {
      if (isNew) {
        await api.entryCreate(form)
      } else if (id) {
        await api.entryUpdate(id, form)
      }
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!id) return
    if (!confirm('Are you sure you want to delete this entry?')) return

    await api.entryDelete(id)
    navigate('/')
  }

  const handleCopyPassword = async () => {
    await navigator.clipboard.writeText(form.password)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900 text-white">
        Loading...
      </div>
    )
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
        <h1 className="text-xl font-bold text-white">
          {isNew ? 'New Entry' : 'Edit Entry'}
        </h1>
        <div className="flex gap-2">
          {!isNew && (
            <button
              onClick={handleDelete}
              className="px-3 py-1.5 text-sm text-red-400 hover:text-red-300 hover:bg-gray-800 rounded-md"
            >
              Delete
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {error && (
          <p className="text-red-400 text-sm">{error}</p>
        )}

        <div>
          <label className="block text-sm text-gray-400 mb-1">Title</label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
            placeholder="e.g., GitHub"
          />
        </div>

        <div>
          <label className="block text-sm text-gray-400 mb-1">Username</label>
          <input
            type="text"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
            placeholder="e.g., user@example.com"
          />
        </div>

        <div>
          <label className="block text-sm text-gray-400 mb-1">Password</label>
          <div className="flex gap-2">
            <input
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="flex-1 px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
              placeholder="Enter password"
            />
            <button
              onClick={() => setShowPassword(!showPassword)}
              className="px-3 py-2.5 bg-gray-700 text-gray-300 rounded-md hover:bg-gray-600"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
            <button
              onClick={handleCopyPassword}
              className="px-3 py-2.5 bg-gray-700 text-gray-300 rounded-md hover:bg-gray-600"
            >
              Copy
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm text-gray-400 mb-1">URL</label>
          <input
            type="text"
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
            className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
            placeholder="e.g., https://github.com"
          />
        </div>

        <div>
          <label className="block text-sm text-gray-400 mb-1">Notes</label>
          <textarea
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500 h-24 resize-none"
            placeholder="Optional notes"
          />
        </div>

        {entry && (
          <div className="text-xs text-gray-500 pt-4 border-t border-gray-800">
            <p>Created: {new Date(entry.createdAt).toLocaleString()}</p>
            <p>Updated: {new Date(entry.updatedAt).toLocaleString()}</p>
          </div>
        )}
      </div>
    </div>
  )
}
