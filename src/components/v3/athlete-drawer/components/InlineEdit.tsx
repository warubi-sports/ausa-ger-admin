/**
 * InlineEdit - Universal click-to-edit field
 *
 * Click anywhere to edit. Auto-saves on blur/Enter. Escape cancels.
 * Supports text, number, and select field types.
 * Based on AcademicCard pattern but generalized for any field.
 */

import React, { useState, useRef, useEffect } from 'react';
import { Pencil, Check, X } from 'lucide-react';

export interface InlineEditOption {
    value: string;
    label: string;
}

export interface InlineEditProps {
    label: string;
    value: string | number | null | undefined;
    field: string;
    nestedField?: string;
    type?: 'text' | 'number' | 'select';
    options?: InlineEditOption[];
    placeholder?: string;
    icon?: React.ReactNode;
    onSave: (field: string, value: any, nestedField?: string) => Promise<void>;
    disabled?: boolean;
    step?: string;
    min?: number;
    max?: number;
}

export const InlineEdit: React.FC<InlineEditProps> = ({
    label,
    value,
    field,
    nestedField,
    type = 'text',
    options = [],
    placeholder = 'Not set',
    icon,
    onSave,
    disabled = false,
    step,
    min,
    max,
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState<string | number>(value ?? '');
    const [saving, setSaving] = useState(false);
    const inputRef = useRef<HTMLInputElement | HTMLSelectElement>(null);

    // Sync editValue when value prop changes
    useEffect(() => {
        if (!isEditing) {
            setEditValue(value ?? '');
        }
    }, [value, isEditing]);

    // Focus input when entering edit mode
    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            if (inputRef.current instanceof HTMLInputElement) {
                inputRef.current.select();
            }
        }
    }, [isEditing]);

    const handleClick = () => {
        if (!disabled && !isEditing) {
            setIsEditing(true);
        }
    };

    const handleSave = async () => {
        if (saving) return;

        const newValue = type === 'number' ? Number(editValue) : editValue;

        // Only save if value actually changed
        if (newValue !== value) {
            setSaving(true);
            try {
                await onSave(field, newValue, nestedField);
            } finally {
                setSaving(false);
            }
        }
        setIsEditing(false);
    };

    const handleCancel = () => {
        setEditValue(value ?? '');
        setIsEditing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSave();
        } else if (e.key === 'Escape') {
            handleCancel();
        }
    };

    const displayValue = () => {
        if (value === null || value === undefined || value === '') {
            return <span className="drawer__inline-placeholder">{placeholder}</span>;
        }
        if (type === 'select') {
            const option = options.find(o => o.value === value);
            return option?.label || value;
        }
        return value;
    };

    return (
        <div
            className={`drawer__inline-field ${isEditing ? 'drawer__inline-field--editing' : ''} ${disabled ? 'drawer__inline-field--disabled' : ''}`}
            onClick={handleClick}
        >
            <div className="drawer__inline-label">
                {icon && <span className="drawer__inline-icon">{icon}</span>}
                {label}
            </div>

            {isEditing ? (
                <div className="drawer__inline-edit-row">
                    {type === 'select' ? (
                        <select
                            ref={inputRef as React.RefObject<HTMLSelectElement>}
                            className="drawer__inline-select"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={handleSave}
                            onKeyDown={handleKeyDown}
                            disabled={saving}
                        >
                            <option value="">Select...</option>
                            {options.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <input
                            ref={inputRef as React.RefObject<HTMLInputElement>}
                            type={type}
                            className="drawer__inline-input"
                            value={editValue}
                            onChange={(e) => setEditValue(type === 'number' ? e.target.value : e.target.value)}
                            onBlur={handleSave}
                            onKeyDown={handleKeyDown}
                            disabled={saving}
                            step={step}
                            min={min}
                            max={max}
                        />
                    )}
                    {saving && <span className="drawer__inline-saving">...</span>}
                </div>
            ) : (
                <div className="drawer__inline-value-row">
                    <span className="drawer__inline-value">{displayValue()}</span>
                    {!disabled && <Pencil size={12} className="drawer__inline-pencil" />}
                </div>
            )}
        </div>
    );
};
