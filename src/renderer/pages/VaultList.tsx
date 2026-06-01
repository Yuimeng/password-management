import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import type { VaultEntry } from '../../../shared/types'
import EntryCard from '../components/EntryCard'
import SyncButton from '../components/SyncButton'

export default function VaultList() {
  const [entries, setEntries] = useState<VaultEntry[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    loadEntries()
  }, [])

  const loadEntries = async () => {
    setLoading(true)
    const data = await api.entryList()
    setEntries(data)
    setLoading(false)
  }

  const handleSearch = async (q: string) => {
    setQuery(q)
    if (q.trim() === '') {
      await loadEntries()
    } else {
      const results = await api.entrySearch(q)
      setEntries(results)
    }
  }

  const handleLock = async () => {
    await api.vaultLock()
    window.location.reload()
  }

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-800">
        <h1 className="text-xl font-bold text-white">Vault</h1>
        <div className="flex items-center gap-2">
          <SyncButton onSyncComplete={loadEntries} />
          <button
            onClick={() => navigate('/settings')}
            className="px-3 py-1.5 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-md"
          >
            Settings
          </button>
          <button
            onClick={handleLock}
            className="px-3 py-1.5 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-md"
          >
            Lock
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="p-4">
        <input
          type="text"
          placeholder="Search entries..."
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* Entry list */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {loading ? (
          <div className="text-gray-400 text-center mt-8">Loading...</div>
        ) : entries.length === 0 ? (
          <div className="text-gray-400 text-center mt-8">
            {query ? 'No entries found' : 'No entries yet. Add your first password!'}
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => (
              <EntryCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </div>

      {/* Add button */}
      <div className="p-4 border-t border-gray-800">
        <button
          onClick={() => navigate('/entry/new')}
          className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          + Add Entry
        </button>
      </div>
    </div>
  )
}
