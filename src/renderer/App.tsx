import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { api } from './lib/api'
import { ThemeProvider } from './contexts/ThemeContext'
import { useTranslation } from 'react-i18next'
import Unlock from './pages/Unlock'
import VaultList from './pages/VaultList'
import EntryDetail from './pages/EntryDetail'
import Settings from './pages/Settings'
import QuickPanel from './pages/QuickPanel'

export default function App() {
  const [status, setStatus] = useState<{ initialized: boolean; unlocked: boolean } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { t } = useTranslation()

  useEffect(() => {
    console.log('App mounted, checking API...')
    console.log('window.api:', window.api)
    
    if (!window.api) {
      setError('API not available - window.api is undefined')
      return
    }
    
    api.vaultStatus()
      .then(result => {
        console.log('Vault status:', result)
        setStatus(result)
      })
      .catch(err => {
        console.error('Failed to get vault status:', err)
        setError(err.message)
      })
  }, [])

  if (error) {
    return (
      <ThemeProvider>
        <div className="flex items-center justify-center h-screen bg-background text-foreground">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">{t('app.error')}</h1>
            <p className="text-destructive">{error}</p>
          </div>
        </div>
      </ThemeProvider>
    )
  }

  if (!status) {
    return (
      <ThemeProvider>
        <div className="flex items-center justify-center h-screen bg-background text-foreground">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">{t('app.loading')}</h1>
            <p className="text-muted-foreground">{t('app.connecting')}</p>
          </div>
        </div>
      </ThemeProvider>
    )
  }

  if (!status.initialized || !status.unlocked) {
    return <Unlock initialized={status.initialized} onUnlock={() => {
      api.vaultStatus().then(setStatus)
    }} />
  }

  return (
    <ThemeProvider>
      <HashRouter>
        <Routes>
          <Route path="/quick-panel" element={<QuickPanel />} />
          <Route path="/" element={<VaultList />} />
          <Route path="/entry/:id" element={<EntryDetail />} />
          <Route path="/entry/new" element={<EntryDetail />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </HashRouter>
    </ThemeProvider>
  )
}
