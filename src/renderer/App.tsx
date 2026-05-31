import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { api } from './lib/api'
import Unlock from './pages/Unlock'
import VaultList from './pages/VaultList'
import EntryDetail from './pages/EntryDetail'
import Settings from './pages/Settings'
import QuickPanel from './pages/QuickPanel'

export default function App() {
  const [status, setStatus] = useState<{ initialized: boolean; unlocked: boolean } | null>(null)
  const [error, setError] = useState<string | null>(null)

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
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        backgroundColor: '#111827',
        color: 'white'
      }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '16px' }}>Error</h1>
          <p style={{ color: '#f87171' }}>{error}</p>
        </div>
      </div>
    )
  }

  if (!status) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        backgroundColor: '#111827',
        color: 'white'
      }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '16px' }}>Loading...</h1>
          <p style={{ color: '#9ca3af' }}>Connecting to vault...</p>
        </div>
      </div>
    )
  }

  if (!status.initialized || !status.unlocked) {
    return <Unlock initialized={status.initialized} onUnlock={() => {
      api.vaultStatus().then(setStatus)
    }} />
  }

  return (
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
  )
}
