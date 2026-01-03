import { useState } from 'react'

// Predefined options for dropdown fields
export const FIELD_OPTIONS = {
    gender: ['Male', 'Female', 'Other'],
    sport: ['Soccer', 'Basketball', 'Tennis', 'Volleyball', 'Track & Field', 'Baseball', 'Softball', 'Golf', 'Swimming', 'Other'],
    university_division: ['D1', 'D2', 'D3', 'NAIA', 'NJCAA'],
    process_status: [
        'new',
        'building profile',
        'ready to promote',
        'promoting',
        'placed',
        'unresponsive',
        'dropped'
    ],
    transfer_status: ['Freshman', 'Transfer', 'Graduate Transfer'],
    launch_stage: ['Pre-Launch', 'Soft Launch', 'Full Launch', 'Post-Launch'],
    transcripts_status: ['Not Requested', 'Requested', 'Received', 'Evaluated', 'Sent to NCAA'],
    eligibility_status: ['Pending', 'Eligible', 'Conditional', 'Ineligible'],
    strong_foot: ['Right', 'Left', 'Both'],
    commitment_year: ['2024', '2025', '2026', '2027', '2028'],
    pred_ncaa_d1: ['High', 'Medium', 'Low', 'Unlikely'],
    pred_ncaa_d2: ['High', 'Medium', 'Low', 'Unlikely'],
    pred_ncaa_d3: ['High', 'Medium', 'Low', 'Unlikely'],
    pred_naia: ['High', 'Medium', 'Low', 'Unlikely'],
    pred_njcaa: ['High', 'Medium', 'Low', 'Unlikely'],
}

export function SelectField({ value, options, onSave, placeholder = 'Select...' }) {
    const [isOpen, setIsOpen] = useState(false)
    const [saving, setSaving] = useState(false)

    const handleSelect = async (option) => {
        setSaving(true)
        try {
            await onSave(option)
        } catch (err) {
            console.error('Save failed:', err)
        } finally {
            setSaving(false)
            setIsOpen(false)
        }
    }

    const handleClear = async (e) => {
        e.stopPropagation()
        setSaving(true)
        try {
            await onSave(null)
        } catch (err) {
            console.error('Clear failed:', err)
        } finally {
            setSaving(false)
            setIsOpen(false)
        }
    }

    return (
        <div className={`select-field ${saving ? 'saving' : ''}`}>
            <div
                className="select-trigger"
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className={value ? '' : 'placeholder'}>
                    {value || placeholder}
                </span>
                {value && (
                    <button className="clear-btn" onClick={handleClear} title="Clear">
                        ×
                    </button>
                )}
                <span className="chevron">▼</span>
            </div>

            {isOpen && (
                <div className="select-options">
                    {options.map(option => (
                        <div
                            key={option}
                            className={`select-option ${option === value ? 'selected' : ''}`}
                            onClick={() => handleSelect(option)}
                        >
                            {option}
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
