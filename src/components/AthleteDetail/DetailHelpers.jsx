/**
 * AthleteDetail Helper Components
 * Shared UI components used within the AthleteDetail panel
 */
import { useState } from 'react'
import { Button, Icon } from '../ui'

/**
 * Score input with /10 label and validation
 */
export function ScoreInput({ value, onSave, label }) {
    const [localValue, setLocalValue] = useState(value || '')
    const [saving, setSaving] = useState(false)

    const handleBlur = async () => {
        if (localValue !== (value || '')) {
            setSaving(true)
            try {
                await onSave(localValue === '' ? null : parseFloat(localValue))
            } finally {
                setSaving(false)
            }
        }
    }

    return (
        <div className="score-input">
            <input
                type="number"
                min="0"
                max="10"
                step="0.5"
                value={localValue}
                onChange={(e) => setLocalValue(e.target.value)}
                onBlur={handleBlur}
                disabled={saving}
                placeholder="—"
            />
            <span className="score-label">/10</span>
        </div>
    )
}

/**
 * URL field with link display and inline editing
 */
export function UrlField({ value, onSave, placeholder }) {
    const [editing, setEditing] = useState(false)
    const [localValue, setLocalValue] = useState(value || '')

    const handleSave = async () => {
        if (localValue !== (value || '')) {
            await onSave(localValue || null)
        }
        setEditing(false)
    }

    if (editing) {
        return (
            <input
                type="url"
                value={localValue}
                onChange={(e) => setLocalValue(e.target.value)}
                onBlur={handleSave}
                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                placeholder={placeholder}
                autoFocus
                className="url-input-editing"
            />
        )
    }

    const getHostname = (url) => {
        try {
            return new URL(url).hostname
        } catch {
            return url
        }
    }

    return (
        <div className="url-field" onClick={() => setEditing(true)}>
            {value ? (
                <a href={value} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>
                    <Icon name="Link" size="sm" color="amber" />
                    <span>{getHostname(value)}</span>
                </a>
            ) : (
                <span className="url-placeholder">
                    <Icon name="Plus" size="sm" />
                    <span>Add link</span>
                </span>
            )}
        </div>
    )
}

/**
 * Quick action button for AI features
 */
export function QuickActionButton({ action, onClick, loading, disabled }) {
    return (
        <Button
            variant="ghost"
            size="sm"
            onClick={onClick}
            disabled={disabled || loading}
            leftIcon={loading ? 'Loader2' : 'Sparkles'}
            className={loading ? 'loading' : ''}
        >
            {action.label}
        </Button>
    )
}

/**
 * Section header with icon
 */
export function SectionHeader({ icon, children }) {
    return (
        <h3 className="section-header">
            <Icon name={icon} size="md" color="amber" />
            <span>{children}</span>
        </h3>
    )
}
