/**
 * EditableInput - Inline editable form field
 *
 * Uses drawer__field-* CSS classes for consistent spacing.
 * Displays as read-only by default, switches to input when editing.
 */

import React, { useEffect, useRef } from 'react';
import { InfoTooltip } from '../../InfoTooltip';

export interface EditableInputProps {
    label: string;
    value: any;
    field: string;
    nestedField?: string;
    type?: string;
    icon?: React.ReactNode;
    tooltip?: string;
    isEditing: boolean;
    onChange: (field: string, value: any, nestedField?: string) => void;
    autoFocus?: boolean;
}

export const EditableInput: React.FC<EditableInputProps> = ({
    label,
    value,
    field,
    nestedField,
    type = "text",
    icon,
    tooltip,
    isEditing,
    onChange,
    autoFocus,
}) => {
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (autoFocus && isEditing && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [autoFocus, isEditing]);

    if (!isEditing) {
        return (
            <div className="drawer__field">
                <div className="drawer__field-label">
                    {icon} {label}
                    {tooltip && <InfoTooltip text={tooltip} />}
                </div>
                <div className="drawer__field-value" title={String(value || '')}>
                    {value || '-'}
                </div>
            </div>
        );
    }

    return (
        <div className="drawer__field drawer__field--editing">
            <div className="drawer__field-label drawer__field-label--editing">
                {icon} {label}
            </div>
            <input
                ref={inputRef}
                type={type}
                className="drawer__field-input"
                value={value || ''}
                placeholder={`Enter ${label.toLowerCase()}...`}
                onChange={(e) => onChange(
                    field,
                    type === 'number' ? Number(e.target.value) : e.target.value,
                    nestedField
                )}
            />
        </div>
    );
};
