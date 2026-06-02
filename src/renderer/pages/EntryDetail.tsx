import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'
import type { VaultEntry, VaultEntryInput } from '../../../shared/types'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Textarea } from '../components/ui/textarea'

export default function EntryDetail() {
  const { t } = useTranslation()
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
      setError(t('entry.requiredFields'))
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
      setError(err instanceof Error ? err.message : t('app.error'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!id) return
    if (!confirm(t('entry.deleteConfirm'))) return

    await api.entryDelete(id)
    navigate('/')
  }

  const handleCopyPassword = async () => {
    await navigator.clipboard.writeText(form.password)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background text-foreground">
        {t('app.loading')}
      </div>
    )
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
          {t('entry.back')}
        </Button>
        <h1 className="text-xl font-bold text-foreground">
          {isNew ? t('entry.newEntry') : t('entry.editEntry')}
        </h1>
        <div className="flex gap-2">
          {!isNew && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              className="text-destructive hover:text-destructive"
            >
              {t('entry.delete')}
            </Button>
          )}
          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? t('entry.saving') : t('entry.save')}
          </Button>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {error && (
          <p className="text-destructive text-sm">{error}</p>
        )}

        <div className="space-y-2">
          <Label>{t('entry.title')}</Label>
          <Input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder={t('entry.placeholders.title')}
          />
        </div>

        <div className="space-y-2">
          <Label>{t('entry.username')}</Label>
          <Input
            type="text"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            placeholder={t('entry.placeholders.username')}
          />
        </div>

        <div className="space-y-2">
          <Label>{t('entry.password')}</Label>
          <div className="flex gap-2">
            <Input
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={t('entry.placeholders.password')}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? t('entry.hide') : t('entry.show')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyPassword}
            >
              {t('entry.copy')}
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label>{t('entry.url')}</Label>
          <Input
            type="text"
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
            placeholder={t('entry.placeholders.url')}
          />
        </div>

        <div className="space-y-2">
          <Label>{t('entry.notes')}</Label>
          <Textarea
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder={t('entry.placeholders.notes')}
          />
        </div>

        {entry && (
          <div className="text-xs text-muted-foreground pt-4 border-t border-border">
            <p>{t('entry.created')}: {new Date(entry.createdAt).toLocaleString()}</p>
            <p>{t('entry.updated')}: {new Date(entry.updatedAt).toLocaleString()}</p>
          </div>
        )}
      </div>
    </div>
  )
}
