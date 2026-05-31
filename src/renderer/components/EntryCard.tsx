import { useNavigate } from 'react-router-dom'
import type { VaultEntry } from '../../../shared/types'

interface EntryCardProps {
  entry: VaultEntry
}

export default function EntryCard({ entry }: EntryCardProps) {
  const navigate = useNavigate()

  const domain = entry.url
    ? entry.url.replace(/^https?:\/\//, '').split('/')[0]
    : null

  return (
    <button
      onClick={() => navigate(`/entry/${entry.id}`)}
      className="w-full flex items-center gap-4 p-4 bg-gray-800 hover:bg-gray-750 rounded-lg border border-gray-700 hover:border-gray-600 transition-colors text-left"
    >
      <div className="w-10 h-10 rounded-full bg-gray-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
        {entry.title.charAt(0).toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-white font-medium truncate">{entry.title}</div>
        <div className="text-gray-400 text-sm truncate">{entry.username}</div>
      </div>
      {domain && (
        <div className="text-gray-500 text-xs truncate max-w-[120px]">{domain}</div>
      )}
    </button>
  )
}
