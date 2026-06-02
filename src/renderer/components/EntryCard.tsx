import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { VaultEntry } from '../../../shared/types'
import { Card } from './ui/card'
import { Badge } from './ui/badge'

interface EntryCardProps {
  entry: VaultEntry
}

export default function EntryCard({ entry }: EntryCardProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const domain = entry.url
    ? entry.url.replace(/^https?:\/\//, '').split('/')[0]
    : null

  return (
    <button
      onClick={() => navigate(`/entry/${entry.id}`)}
      className="w-full text-left"
    >
      <Card className="flex items-center gap-4 p-4 hover:bg-accent hover:border-accent-foreground/20 transition-colors cursor-pointer">
        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground font-bold text-sm shrink-0">
          {entry.title.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-card-foreground font-medium truncate">{entry.title}</div>
          <div className="text-muted-foreground text-sm truncate">{entry.username}</div>
        </div>
        {domain && (
          <Badge variant="secondary" className="truncate max-w-[120px]">{domain}</Badge>
        )}
      </Card>
    </button>
  )
}
