import { useState, useRef, useEffect } from 'react'
import { Icon } from './ui'

const STATUS_OPTIONS = [
    { value: 'new', label: 'New', class: 'new' },
    { value: 'building profile', label: 'Building Profile', class: 'building' },
    { value: 'ready to promote', label: 'Ready to Promote', class: 'ready' },
    { value: 'placed', label: 'Placed', class: 'placed' },
    { value: 'unresponsive', label: 'Unresponsive', class: 'unresponsive' },
    { value: 'indecisive', label: 'Indecisive', class: 'unresponsive' },
]

export function StatusBadge({ status, onChange }) {
    const [isOpen, setIsOpen] = useState(false)
    const dropdownRef = useRef(null)

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setIsOpen(false)
            }
        }
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside)
        }
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [isOpen])

    const getStatusClass = (s) => {
        if (!s) return 'new'
        if (s.includes('ready')) return 'ready'
        if (s.includes('building')) return 'building'
        if (s.includes('placed')) return 'placed'
        if (s.includes('unresponsive') || s.includes('indec')) return 'unresponsive'
        return 'new'
    }

    const handleSelect = (value) => {
        onChange(value)
        setIsOpen(false)
    }

    return (
        <div className="status-dropdown" ref={dropdownRef}>
            <button
                type="button"
                className={`status-badge ${getStatusClass(status)}`}
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className="status-badge-text">{status || 'new'}</span>
                <Icon
                    name="ChevronDown"
                    size="xs"
                    className={`status-chevron ${isOpen ? 'open' : ''}`}
                />
            </button>

            {isOpen && (
                <div className="status-options">
                    {STATUS_OPTIONS.map(option => (
                        <button
                            key={option.value}
                            type="button"
                            className={`status-option ${option.value === status ? 'selected' : ''}`}
                            onClick={() => handleSelect(option.value)}
                        >
                            <span className={`status-dot ${option.class}`} />
                            <span>{option.label}</span>
                            {option.value === status && (
                                <Icon name="Check" size="sm" color="amber" />
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}
