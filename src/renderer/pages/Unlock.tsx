import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'

interface UnlockProps {
  initialized: boolean
  onUnlock: () => void
}

export default function Unlock({ initialized, onUnlock }: UnlockProps) {
  const { t } = useTranslation()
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
          setError(t('unlock.passwordMinLength'))
          setLoading(false)
          return
        }
        if (password !== confirmPassword) {
          setError(t('unlock.passwordMismatch'))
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
          setError(t('unlock.incorrectPassword'))
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('app.error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center h-screen bg-background">
      <div className="w-full max-w-sm p-8 bg-card rounded-lg shadow-lg border border-border">
        <h1 className="text-2xl font-bold text-card-foreground text-center mb-2">
          {t('unlock.title')}
        </h1>
        <p className="text-muted-foreground text-center mb-6">
          {initialized ? t('unlock.enterPassword') : t('unlock.createPassword')}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Input
              type="password"
              placeholder={t('unlock.passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
          </div>

          {!initialized && (
            <div>
              <Input
                type="password"
                placeholder={t('unlock.confirmPlaceholder')}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          )}

          {error && (
            <p className="text-destructive text-sm">{error}</p>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full"
          >
            {loading ? t('unlock.working') : initialized ? t('unlock.unlock') : t('unlock.createVault')}
          </Button>
        </form>
      </div>
    </div>
  )
}
