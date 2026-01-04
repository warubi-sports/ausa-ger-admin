/**
 * EditableInput - Inline editable form field
 *
 * Displays as read-only by default, switches to input when editing.
 * Supports auto-focus for quick-fix workflows.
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
            // Highlight effect
            inputRef.current.classList.add('ring-2', 'ring-indigo-500');
            setTimeout(() => inputRef.current?.classList.remove('ring-2', 'ring-indigo-500'), 2000);
        }
    }, [autoFocus, isEditing]);

    if (!isEditing) {
        return (
            <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700/50 flex flex-col justify-center h-full group">
                <div className="text-xs text-slate-500 uppercase tracking-wide mb-1 flex items-center gap-1.5">
                    {icon} {label}
                    {tooltip && <InfoTooltip text={tooltip} />}
                </div>
                <div className="text-white font-medium text-sm truncate" title={value}>{value || '-'}</div>
            </div>
        );
    }

    return (
        <div className="bg-slate-800 p-3 rounded-lg border border-indigo-500/50 shadow-inner bg-slate-900/50">
            <div className="text-xs text-indigo-400 uppercase tracking-wide mb-1 flex items-center gap-1.5">
                {icon} {label}
            </div>
            <input
                ref={inputRef}
                type={type}
                className="w-full bg-transparent border-b border-indigo-500/30 text-white text-sm pb-1 focus:outline-none focus:border-indigo-500"
                value={value || ''}
                onChange={(e) => onChange(field, type === 'number' ? Number(e.target.value) : e.target.value, nestedField)}
            />
        </div>
    );
};
