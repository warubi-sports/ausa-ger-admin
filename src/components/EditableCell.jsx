import { useState, useRef, useEffect } from 'react'

export function EditableCell({ value, onSave, type = 'text' }) {
    const [isEditing, setIsEditing] = useState(false)
    const [editValue, setEditValue] = useState(value || '')
    const [isSaving, setIsSaving] = useState(false)
    const inputRef = useRef(null)

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus()
            inputRef.current.select()
        }
    }, [isEditing])

    const handleClick = () => {
        setEditValue(value || '')
        setIsEditing(true)
    }

    const handleSave = async () => {
        if (editValue === value) {
            setIsEditing(false)
            return
        }

        setIsSaving(true)
        try {
            await onSave(editValue)
        } catch (error) {
            console.error('Save failed:', error)
            setEditValue(value || '')
        }
        setIsSaving(false)
        setIsEditing(false)
    }

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleSave()
        } else if (e.key === 'Escape') {
            setEditValue(value || '')
            setIsEditing(false)
        }
    }

    if (isEditing) {
        return (
            <div className={`editable-cell editing ${isSaving ? 'saving' : ''}`}>
                <input
                    ref={inputRef}
                    type={type}
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={handleSave}
                    onKeyDown={handleKeyDown}
                    disabled={isSaving}
                />
            </div>
        )
    }

    return (
        <div className="editable-cell" onClick={handleClick}>
            {value || <span style={{ color: 'var(--text-muted)' }}>—</span>}
        </div>
    )
}
