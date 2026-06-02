import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'
import { useTheme } from '../contexts/ThemeContext'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Switch } from '../components/ui/switch'
import { Select } from '../components/ui/select'
import { Separator } from '../components/ui/separator'

const languageOptions = [
  { value: 'zh-CN', label: '中文' },
  { value: 'en-US', label: 'English' }
]

export default function Settings() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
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
      setError(t('settings.passwordMinLength'))
      return
    }

    if (newPassword !== confirmPassword) {
      setError(t('settings.passwordMismatch'))
      return
    }

    setLoading(true)

    try {
      const result = await api.settingsChangeMasterPassword(oldPassword, newPassword)
      if (result) {
        setSuccess(t('settings.passwordChanged'))
        setOldPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        setError(t('settings.incorrectCurrentPassword'))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('app.error'))
    } finally {
      setLoading(false)
    }
  }

  const handleLanguageChange = (lang: string) => {
    i18n.changeLanguage(lang)
    localStorage.setItem('language', lang)
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
        >
          {t('settings.back')}
        </Button>
        <h1 className="text-xl font-bold text-foreground">{t('settings.title')}</h1>
        <div className="w-10"></div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-md mx-auto space-y-6">
          {/* Change Password */}
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4">{t('settings.changePassword')}</h2>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-2">
                <Label>{t('settings.currentPassword')}</Label>
                <Input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="space-y-2">
                <Label>{t('settings.newPassword')}</Label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>{t('settings.confirmPassword')}</Label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              {error && (
                <p className="text-destructive text-sm">{error}</p>
              )}

              {success && (
                <p className="text-green-500 text-sm">{success}</p>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full"
              >
                {loading ? t('settings.changing') : t('settings.changePasswordBtn')}
              </Button>
            </form>
          </div>

          <Separator />

          {/* Appearance */}
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4">{t('settings.appearance')}</h2>
            <div className="flex items-center justify-between p-4 bg-card rounded-lg border border-border">
              <Label>{t('settings.darkMode')}</Label>
              <Switch
                checked={theme === 'dark'}
                onCheckedChange={toggleTheme}
              />
            </div>
          </div>

          <Separator />

          {/* Language */}
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4">{t('settings.language')}</h2>
            <div className="p-4 bg-card rounded-lg border border-border">
              <div className="flex items-center justify-between">
                <Label>{t('settings.languageLabel')}</Label>
                <Select
                  value={i18n.language}
                  onValueChange={handleLanguageChange}
                  options={languageOptions}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Cloud Sync */}
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4">{t('settings.cloudSync')}</h2>

            <div className="space-y-4">
              <div className="p-4 bg-card rounded-lg border border-border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-foreground">{t('settings.syncStatus')}</span>
                  <span className={syncStatus.configured ? 'text-green-500' : 'text-muted-foreground'}>
                    {syncStatus.configured ? t('settings.configured') : t('settings.notConfigured')}
                  </span>
                </div>

                {syncStatus.lastSync && (
                  <p className="text-sm text-muted-foreground">
                    {t('settings.lastSynced')}: {new Date(syncStatus.lastSync).toLocaleString()}
                  </p>
                )}
              </div>

              {syncStatus.configured && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearSyncConfig}
                  className="text-destructive hover:text-destructive"
                >
                  {t('settings.clearSyncConfig')}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
