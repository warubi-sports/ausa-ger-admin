/**
 * Shared Components for DetailPanel
 * InfoRow, Section, EditableNotes
 */

import { useState, useCallback, memo } from 'react'
import { Icon } from '../../ui'

/**
 * Info Row Component - Label + Value pair with optional editing
 */
export const InfoRow = memo(function InfoRow({
  label,
  value,
  icon,
  highlight,
  field,
  onEdit,
  type = 'text'
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(value || '')
  const isEditable = !!field && !!onEdit

  const handleSave = useCallback(() => {
    if (onEdit && editValue !== value) {
      onEdit(field, editValue)
    }
    setIsEditing(false)
  }, [field, editValue, value, onEdit])

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') {
      handleSave()
    } else if (e.key === 'Escape') {
      setEditValue(value || '')
      setIsEditing(false)
    }
  }, [handleSave, value])

  if (!value && value !== 0 && !isEditable) return null

  return (
    <div
      className={`info-row ${highlight ? 'highlight' : ''} ${isEditable ? 'editable' : ''}`}
      onClick={() => isEditable && !isEditing && setIsEditing(true)}
    >
      {icon && <Icon name={icon} size="sm" className="info-icon" />}
      <span className="info-label">{label}</span>
      {isEditing ? (
        <input
          type={type}
          className="edit-input"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          autoFocus
        />
      ) : (
        <span className="info-value">{value || '—'}</span>
      )}
    </div>
  )
})

/**
 * Section Component - Grouped info with header
 */
export const Section = memo(function Section({ title, icon, children, actions }) {
  return (
    <div className="detail-section">
      <div className="section-header">
        <div className="section-title">
          {icon && <Icon name={icon} size="sm" />}
          <span>{title}</span>
        </div>
        {actions && <div className="section-actions">{actions}</div>}
      </div>
      <div className="section-content">
        {children}
      </div>
    </div>
  )
})

/**
 * Editable Notes Component - Multi-line text area
 */
export const EditableNotes = memo(function EditableNotes({ value, onEdit }) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(value || '')

  const handleSave = useCallback(() => {
    if (onEdit && editValue !== value) {
      onEdit('notes', editValue)
    }
    setIsEditing(false)
  }, [editValue, value, onEdit])

  if (isEditing) {
    return (
      <div className="notes-edit">
        <textarea
          className="notes-textarea"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          placeholder="Add notes..."
          autoFocus
          rows={4}
        />
        <div className="notes-actions">
          <button className="notes-btn cancel" onClick={() => {
            setEditValue(value || '')
            setIsEditing(false)
          }}>
            Cancel
          </button>
          <button className="notes-btn save" onClick={handleSave}>
            Save
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="notes-display" onClick={() => setIsEditing(true)}>
      {value ? (
        <p className="notes-text">{value}</p>
      ) : (
        <p className="notes-placeholder">Click to add notes...</p>
      )}
      <span className="notes-edit-hint">Click to edit</span>
    </div>
  )
})
