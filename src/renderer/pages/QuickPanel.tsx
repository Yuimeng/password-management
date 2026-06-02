import { useState, useEffect, useRef, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import type { VaultEntry } from '../../shared/types'

export default function QuickPanel() {
  const { t } = useTranslation()
  const [entries, setEntries] = useState<VaultEntry[]>([])
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const loadEntries = useCallback(() => {
    window.api.entryList().then(entries => {
      setEntries(entries)
      setQuery('')
      setSelectedIndex(0)
    }).catch(() => {
      setEntries([])
      setQuery('')
      setSelectedIndex(0)
    })
  }, [])

  useEffect(() => {
    loadEntries()

    const onFocus = () => loadEntries()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [loadEntries])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const filtered = entries.filter(e =>
    e.title.toLowerCase().includes(query.toLowerCase())
  )

  const fillPassword = useCallback(async (id: string) => {
    await window.api.quickPanelFillPassword(id)
  }, [])

  const fillUsername = useCallback(async (id: string) => {
    await window.api.quickPanelFillUsername(id)
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setSelectedIndex(i => Math.min(i + 1, filtered.length - 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setSelectedIndex(i => Math.max(i - 1, 0))
        break
      case 'Enter':
        e.preventDefault()
        if (filtered[selectedIndex]) {
          fillPassword(filtered[selectedIndex].id)
        }
        break
      case 'Escape':
        e.preventDefault()
        window.blur()
        break
    }
  }, [filtered, selectedIndex, fillPassword])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  useEffect(() => {
    if (listRef.current) {
      const selected = listRef.current.children[selectedIndex] as HTMLElement
      selected?.scrollIntoView({ block: 'nearest' })
    }
  }, [selectedIndex])

  return (
    <div className="quick-panel">
      <input
        ref={inputRef}
        type="text"
        className="quick-panel-search"
        placeholder={t('quickPanel.searchPlaceholder')}
        value={query}
        onChange={e => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <div className="quick-panel-list" ref={listRef}>
        {filtered.length === 0 ? (
          <div className="quick-panel-empty">{t('quickPanel.noResults')}</div>
        ) : (
          filtered.map((entry, index) => (
            <div
              key={entry.id}
              className={`quick-panel-item ${index === selectedIndex ? 'selected' : ''}`}
              onClick={() => fillPassword(entry.id)}
            >
              <div className="quick-panel-item-info">
                <span className="quick-panel-item-title">{entry.title}</span>
                {entry.username && (
                  <span className="quick-panel-item-user">{entry.username}</span>
                )}
              </div>
              <div className="quick-panel-item-actions">
                <button
                  className="quick-panel-icon-btn"
                  title={t('quickPanel.fillUsername')}
                  onClick={e => { e.stopPropagation(); fillUsername(entry.id) }}
                >
                  👤
                </button>
                <button
                  className="quick-panel-icon-btn"
                  title={t('quickPanel.fillPassword')}
                  onClick={e => { e.stopPropagation(); fillPassword(entry.id) }}
                >
                  🔑
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
