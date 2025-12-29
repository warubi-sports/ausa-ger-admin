/**
 * AthleteCard - Mobile card component
 *
 * Compact, touch-friendly card with:
 * - Clear visual hierarchy
 * - Status prominence
 * - Key info scannable
 * - Smooth press feedback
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
 * Get avatar color based on name
 */
function getAvatarColor(name) {
  const colors = [
    '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316',
    '#eab308', '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6'
  ]
  const hash = (name || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return colors[hash % colors.length]
}

export const AthleteCard = memo(function AthleteCard({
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
    academic_score
  } = athlete

  const fullName = `${first_name} ${last_name}`
  const initials = getInitials(first_name, last_name)
  const avatarColor = getAvatarColor(fullName)
  const location = [city, country].filter(Boolean).join(', ')

  return (
    <div
      className={`athlete-card ${isSelected ? 'selected' : ''}`}
      onClick={onClick}
      style={style}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick?.()}
    >
      {/* Top Row: Avatar + Name + Status */}
      <div className="card-header">
        <div className="card-identity">
          <div
            className="avatar"
            style={{ backgroundColor: avatarColor }}
          >
            {initials}
          </div>
          <div className="card-name-stack">
            <span className="card-name">{fullName}</span>
            <span className="card-meta">
              {sport}{position_primary && ` · ${position_primary}`}
            </span>
          </div>
        </div>
        <StatusBadge status={process_status} size="sm" />
      </div>

      {/* Bottom Row: Details + Scores */}
      <div className="card-footer">
        <div className="card-details">
          {recruiting_class && (
            <span className="detail-chip">
              <Icon name="GraduationCap" size="xs" />
              {recruiting_class}
            </span>
          )}
          {location && (
            <span className="detail-chip">
              <Icon name="MapPin" size="xs" />
              {location}
            </span>
          )}
        </div>
        <div className="card-scores">
          <ScoreIndicator
            value={athletic_score}
            label="ATH"
            color="var(--accent-primary)"
            size="sm"
          />
          <ScoreIndicator
            value={academic_score}
            label="ACD"
            color="var(--accent-tertiary)"
            size="sm"
          />
        </div>
      </div>

      {/* Chevron hint */}
      <div className="card-chevron">
        <Icon name="ChevronRight" size="sm" />
      </div>
    </div>
  )
})

export default AthleteCard
