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
    const [focusedIndex, setFocusedIndex] = useState(-1)
    const dropdownRef = useRef(null)
    const optionRefs = useRef([])

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setIsOpen(false)
                setFocusedIndex(-1)
            }
        }
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside)
        }
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [isOpen])

    // Reset focused index when dropdown opens
    useEffect(() => {
        if (isOpen) {
            // Find and focus current selection
            const currentIdx = STATUS_OPTIONS.findIndex(opt => opt.value === status)
            setFocusedIndex(currentIdx >= 0 ? currentIdx : 0)
        }
    }, [isOpen, status])

    // Focus the option element when focusedIndex changes
    useEffect(() => {
        if (isOpen && focusedIndex >= 0 && optionRefs.current[focusedIndex]) {
            optionRefs.current[focusedIndex].focus()
        }
    }, [isOpen, focusedIndex])

    // Keyboard navigation handler
    const handleKeyDown = (e) => {
        if (!isOpen) {
            // Open dropdown on Enter/Space/ArrowDown when closed
            if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
                e.preventDefault()
                setIsOpen(true)
            }
            return
        }

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault()
                setFocusedIndex(prev => Math.min(prev + 1, STATUS_OPTIONS.length - 1))
                break
            case 'ArrowUp':
                e.preventDefault()
                setFocusedIndex(prev => Math.max(prev - 1, 0))
                break
            case 'Enter':
            case ' ':
                e.preventDefault()
                if (focusedIndex >= 0) {
                    handleSelect(STATUS_OPTIONS[focusedIndex].value)
                }
                break
            case 'Escape':
                e.preventDefault()
                setIsOpen(false)
                setFocusedIndex(-1)
                break
            case 'Home':
                e.preventDefault()
                setFocusedIndex(0)
                break
            case 'End':
                e.preventDefault()
                setFocusedIndex(STATUS_OPTIONS.length - 1)
                break
            default:
                break
        }
    }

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
        setFocusedIndex(-1)
    }

    return (
        <div
            className="status-dropdown"
            ref={dropdownRef}
            onKeyDown={handleKeyDown}
        >
            <button
                type="button"
                className={`status-badge ${getStatusClass(status)}`}
                onClick={() => setIsOpen(!isOpen)}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-label={`Status: ${status || 'new'}. Press Enter to change.`}
            >
                <span className="status-badge-text">{status || 'new'}</span>
                <Icon
                    name="ChevronDown"
                    size="xs"
                    className={`status-chevron ${isOpen ? 'open' : ''}`}
                />
            </button>

            {isOpen && (
                <div
                    className="status-options"
                    role="listbox"
                    aria-label="Select status"
                    aria-activedescendant={focusedIndex >= 0 ? `status-option-${focusedIndex}` : undefined}
                >
                    {STATUS_OPTIONS.map((option, index) => (
                        <button
                            key={option.value}
                            id={`status-option-${index}`}
                            ref={el => optionRefs.current[index] = el}
                            type="button"
                            role="option"
                            aria-selected={option.value === status}
                            className={`status-option ${option.value === status ? 'selected' : ''} ${index === focusedIndex ? 'focused' : ''}`}
                            onClick={() => handleSelect(option.value)}
                            tabIndex={-1}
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
