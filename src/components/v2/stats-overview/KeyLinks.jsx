/**
 * KeyLinks - Quick access links bar for athlete resources
 */

import { memo } from 'react'
import { Icon } from '../../ui'

const LINK_CONFIG = [
  { key: 'highlight_video_url', icon: 'Play', label: 'Highlight', color: 'primary' },
  { key: 'full_game_url', icon: 'Video', label: 'Full Game', color: 'secondary' },
  { key: 'profile_url', icon: 'User', label: 'Profile', color: 'tertiary' },
  { key: 'home_statistics_url', icon: 'BarChart2', label: 'Stats', color: 'tertiary' },
  { key: 'college_statistics_url', icon: 'GraduationCap', label: 'College Stats', color: 'tertiary' },
  { key: 'transfermarkt_url', icon: 'Globe', label: 'TM', color: 'tertiary' },
  { key: 'pipedrive_deal_url', icon: 'Briefcase', label: 'Deal', color: 'tertiary' }
]

export const KeyLinks = memo(function KeyLinks({ athlete }) {
  const availableLinks = LINK_CONFIG.filter(l => athlete[l.key])

  if (availableLinks.length === 0) {
    return (
      <div className="key-links empty">
        <span className="no-links">No links available</span>
      </div>
    )
  }

  return (
    <div className="key-links">
      {availableLinks.map(link => (
        <a
          key={link.key}
          href={athlete[link.key]}
          target="_blank"
          rel="noopener noreferrer"
          className={`key-link ${link.color}`}
          title={link.label}
        >
          <Icon name={link.icon} size="sm" />
          <span>{link.label}</span>
        </a>
      ))}
    </div>
  )
})
