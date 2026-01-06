/**
 * CohortSelector - Segmented control for quick cohort assignment
 *
 * Click-to-select with auto-save. Visible in drawer header regardless of active tab.
 * Disabled for placed athletes (they stay in Historic).
 */

import React, { useState } from 'react';
import { Cohort } from '../../types';

export interface CohortSelectorProps {
    value: Cohort;
    onChange: (cohort: Cohort) => Promise<void>;
    disabled?: boolean;
}

const COHORT_OPTIONS: { value: Cohort; label: string }[] = [
    { value: '2026', label: '2026' },
    { value: '2025', label: '2025' },
    { value: 'Historic', label: 'Historic' },
    { value: 'Unassigned', label: 'Unassigned' },
];

export const CohortSelector: React.FC<CohortSelectorProps> = ({
    value,
    onChange,
    disabled = false,
}) => {
    const [saving, setSaving] = useState(false);

    const handleSelect = async (cohort: Cohort) => {
        if (cohort === value || disabled || saving) return;
        setSaving(true);
        try {
            await onChange(cohort);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className={`drawer__cohort-selector ${disabled ? 'drawer__cohort-selector--disabled' : ''}`}>
            {COHORT_OPTIONS.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    className={`drawer__cohort-btn ${value === option.value ? 'drawer__cohort-btn--active' : ''}`}
                    onClick={() => handleSelect(option.value)}
                    disabled={disabled || saving}
                    aria-pressed={value === option.value}
                >
                    {option.label}
                    {saving && value === option.value && (
                        <span className="drawer__cohort-saving">...</span>
                    )}
                </button>
            ))}
        </div>
    );
};
