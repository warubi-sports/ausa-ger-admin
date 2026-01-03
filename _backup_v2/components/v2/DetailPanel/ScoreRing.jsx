/**
 * Score Ring Components
 * Circular progress indicators for scores
 */

import { useState, useCallback, memo } from 'react'
import { Icon } from '../../ui'

/**
 * Score Ring Component - Circular progress indicator
 */
export const ScoreRing = memo(function ScoreRing({ value, max = 100, size = 64, label, color }) {
  const percentage = value !== null ? (value / max) * 100 : 0
  const circumference = 2 * Math.PI * 24 // radius = 24
  const strokeDashoffset = circumference - (percentage / 100) * circumference

  return (
    <div className="score-ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 56 56" className="score-ring-svg">
        {/* Background ring */}
        <circle
          cx="28"
          cy="28"
          r="24"
          fill="none"
          stroke="var(--bg-tertiary)"
          strokeWidth="4"
        />
        {/* Progress ring */}
        {value !== null && (
          <circle
            cx="28"
            cy="28"
            r="24"
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 28 28)"
            className="score-ring-progress"
          />
        )}
      </svg>
      <div className="score-ring-content">
        <span className="score-ring-value" style={{ color }}>
          {value !== null ? value : '—'}
        </span>
        <span className="score-ring-label">{label}</span>
      </div>
    </div>
  )
})

/**
 * Editable Score Ring - Circular score with click-to-edit
 */
export const EditableScoreRing = memo(function EditableScoreRing({
  value,
  max = 10,
  label,
  color,
  field,
  onEdit,
  size = 64
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(value ?? '')
  const [justSaved, setJustSaved] = useState(false)

  const handleSave = useCallback(() => {
    if (onEdit && editValue !== value) {
      const numValue = editValue === '' ? null : Math.min(max, Math.max(1, parseInt(editValue) || 1))
      onEdit(field, numValue)
      setJustSaved(true)
      setTimeout(() => setJustSaved(false), 1500)
    }
    setIsEditing(false)
  }, [field, editValue, value, max, onEdit])

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') handleSave()
    else if (e.key === 'Escape') {
      setEditValue(value ?? '')
      setIsEditing(false)
    }
  }, [handleSave, value])

  const percentage = value !== null && value !== undefined ? (value / max) * 100 : 0
  const circumference = 2 * Math.PI * 24

  return (
    <div
      className={`score-ring editable ${isEditing ? 'editing' : ''} ${justSaved ? 'just-saved' : ''}`}
      style={{ width: size, height: size }}
      onClick={() => !isEditing && !justSaved && setIsEditing(true)}
      title="Click to edit"
    >
      <svg viewBox="0 0 56 56" className="score-ring-svg">
        <circle cx="28" cy="28" r="24" fill="none" stroke="var(--bg-tertiary)" strokeWidth="4" />
        {value !== null && value !== undefined && (
          <circle
            cx="28" cy="28" r="24" fill="none" stroke={justSaved ? 'var(--accent-success)' : color} strokeWidth="4" strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference - (percentage / 100) * circumference}
            transform="rotate(-90 28 28)"
            className="score-ring-progress"
          />
        )}
      </svg>
      <div className="score-ring-content">
        {isEditing ? (
          <input
            type="number"
            min="1"
            max={max}
            className="score-edit-input"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleSave}
            onKeyDown={handleKeyDown}
            autoFocus
          />
        ) : justSaved ? (
          <Icon name="Check" size="md" className="saved-check" />
        ) : (
          <>
            <span className="score-ring-value" style={{ color }}>
              {value !== null && value !== undefined ? value : '—'}
            </span>
            <span className="score-ring-label">{label}</span>
          </>
        )}
      </div>
      {!justSaved && <Icon name="Edit2" size="xs" className="edit-indicator" />}
    </div>
  )
})
