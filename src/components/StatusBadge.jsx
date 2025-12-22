import { useState } from 'react'

const STATUS_OPTIONS = [
    { value: 'new', label: 'New', class: 'new' },
    { value: 'building profile', label: 'Building Profile', class: 'building' },
    { value: 'ready to promote', label: 'Ready to Promote', class: 'ready' },
    { value: 'placed', label: 'Placed', class: 'placed' },
    { value: 'unresponsive', label: 'Unresponsive', class: 'unresponsive' },
    { value: 'indecicive', label: 'Indecisive', class: 'unresponsive' },
]

export function StatusBadge({ status, onChange }) {
    const [isOpen, setIsOpen] = useState(false)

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
        <div className="status-dropdown">
            <span
                className={`status-badge ${getStatusClass(status)}`}
                onClick={() => setIsOpen(!isOpen)}
            >
                {status || 'new'}
            </span>

            {isOpen && (
                <div className="status-options">
                    {STATUS_OPTIONS.map(option => (
                        <div
                            key={option.value}
                            className="status-option"
                            onClick={() => handleSelect(option.value)}
                        >
                            <span className={`status-badge ${option.class}`} style={{ cursor: 'default' }}>
                                {option.label}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
