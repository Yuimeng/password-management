import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'
import type { VaultEntry } from '../../../shared/types'
import EntryCard from '../components/EntryCard'
import SyncButton from '../components/SyncButton'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'

export default function VaultList() {
  const { t } = useTranslation()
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
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h1 className="text-xl font-bold text-foreground">{t('vault.title')}</h1>
        <div className="flex items-center gap-2">
          <SyncButton onSyncComplete={loadEntries} />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/settings')}
          >
            {t('vault.settings')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLock}
          >
            {t('vault.lock')}
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="p-4">
        <Input
          type="text"
          placeholder={t('vault.searchPlaceholder')}
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
        />
      </div>

      {/* Entry list */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {loading ? (
          <div className="text-muted-foreground text-center mt-8">{t('app.loading')}</div>
        ) : entries.length === 0 ? (
          <div className="text-muted-foreground text-center mt-8">
            {query ? t('vault.noResults') : t('vault.noEntries')}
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
      <div className="p-4 border-t border-border">
        <Button
          onClick={() => navigate('/entry/new')}
          className="w-full"
        >
          {t('vault.addEntry')}
        </Button>
      </div>
    </div>
  )
}