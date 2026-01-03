/**
 * AthleteRow - Desktop table row component
 *
 * Clean, scannable row with:
 * - Avatar with initials
 * - Key info at a glance
 * - Score indicators
 * - Smooth hover state
 */

import { memo } from 'react'
import { Icon } from '../ui'
import { StatusBadge } from './StatusBadge'
import { ScoreIndicator } from './ScoreIndicator'

/**
 * Get initials from name
 */
function getInitials(firstName, lastName) {
  return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase()
}

/**
 * Get avatar color based on name (consistent per person)
 */
function getAvatarColor(name) {
  const colors = [
    '#6366f1', // Indigo
    '#8b5cf6', // Violet
    '#ec4899', // Pink
    '#f43f5e', // Rose
    '#f97316', // Orange
    '#eab308', // Yellow
    '#22c55e', // Green
    '#14b8a6', // Teal
    '#06b6d4', // Cyan
    '#3b82f6', // Blue
  ]
  const hash = (name || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return colors[hash % colors.length]
}

export const AthleteRow = memo(function AthleteRow({
  athlete,
  onClick,
  isSelected,
  style
}) {
  const {
    first_name,
    last_name,
    sport,
    position_primary,
    process_status,
    recruiting_class,
    city,
    country,
    athletic_score,
    academic_score,
    highlight_video_url
  } = athlete

  const fullName = `${first_name} ${last_name}`
  const initials = getInitials(first_name, last_name)
  const avatarColor = getAvatarColor(fullName)
  const location = [city, country].filter(Boolean).join(', ')

  return (
    <tr
      className={`athlete-row ${isSelected ? 'selected' : ''}`}
      onClick={onClick}
      style={style}
    >
      {/* Name & Avatar */}
      <td className="col-name">
        <div className="athlete-identity">
          <div
            className="avatar"
            style={{ backgroundColor: avatarColor }}
          >
            {initials}
          </div>
          <div className="name-stack">
            <span className="name">{fullName}</span>
            {position_primary && (
              <span className="position">{position_primary}</span>
            )}
          </div>
        </div>
      </td>

      {/* Sport */}
      <td className="col-sport">
        <span className="sport-badge">{sport || '—'}</span>
      </td>

      {/* Status */}
      <td className="col-status">
        <StatusBadge status={process_status} />
      </td>

      {/* Class */}
      <td className="col-class">
        <span className="class-year">{recruiting_class || '—'}</span>
      </td>

      {/* Location */}
      <td className="col-location">
        <span className="location">{location || '—'}</span>
      </td>

      {/* Scores */}
      <td className="col-scores">
        <div className="scores-row">
          <ScoreIndicator
            value={athletic_score}
            label="ATH"
            color="var(--accent-primary)"
          />
          <ScoreIndicator
            value={academic_score}
            label="ACD"
            color="var(--accent-tertiary)"
          />
        </div>
      </td>

      {/* Quick Actions */}
      <td className="col-actions">
        <div className="quick-actions">
          {highlight_video_url && (
            <button
              className="action-btn"
              onClick={(e) => {
                e.stopPropagation()
                window.open(highlight_video_url, '_blank')
              }}
              title="Watch highlight video"
            >
              <Icon name="Play" size="sm" />
            </button>
          )}
          <button className="action-btn action-chevron">
            <Icon name="ChevronRight" size="sm" />
          </button>
        </div>
      </td>
    </tr>
  )
})

export default AthleteRow
