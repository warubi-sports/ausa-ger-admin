/**
 * AcademicCard - Quick-edit academic score card
 *
 * Displays GPA/SAT/TOEFL with color-coded values.
 * Click to edit inline with auto-save on blur.
 */

import React, { useEffect } from 'react';
import { Pencil } from 'lucide-react';
import { InfoTooltip } from '../../InfoTooltip';

export interface AcademicCardProps {
    label: string;
    value: number;
    field: string;
    max: number;
    tooltip: string;
    quickEditField: string | null;
    setQuickEditField: (field: string | null) => void;
    onChange: (field: string, value: any, nestedField?: string) => void;
    onQuickSave: () => void;
    autoFocus?: boolean;
}

export const AcademicCard: React.FC<AcademicCardProps> = ({
    label,
    value,
    field,
    max,
    tooltip,
    quickEditField,
    setQuickEditField,
    onChange,
    onQuickSave,
    autoFocus,
}) => {
    const isEditingThis = quickEditField === field;

    useEffect(() => {
        if (autoFocus) {
            setQuickEditField(field);
        }
    }, [autoFocus, field, setQuickEditField]);

    // Determine Color
    let colorClass = 'text-white';
    if (field === 'gpa') {
        if (value < 2.3) colorClass = 'text-red-400';
        else if (value < 3.0) colorClass = 'text-yellow-400';
        else colorClass = 'text-emerald-400';
    }

    return (
        <div
            className={`bg-slate-900 p-4 rounded-xl border transition-all relative group h-full flex flex-col justify-between ${isEditingThis ? 'border-indigo-500 ring-1 ring-indigo-500/50' : 'border-slate-800 hover:border-slate-700'}`}
            onClick={() => !isEditingThis && setQuickEditField(field)}
        >
            <div className="text-xs text-slate-500 uppercase tracking-wide mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                    {label} <InfoTooltip text={tooltip} side="bottom" />
                </span>
                {!isEditingThis && <Pencil size={12} className="opacity-0 group-hover:opacity-50" />}
            </div>

            {isEditingThis ? (
                <input
                    autoFocus
                    type="number"
                    step={field === 'gpa' ? "0.01" : "10"}
                    className="w-full bg-slate-950 text-2xl font-bold text-white border-b border-indigo-500 focus:outline-none pb-1"
                    value={value || ''}
                    onChange={(e) => onChange('academic', Number(e.target.value), field)}
                    onBlur={onQuickSave}
                    onKeyDown={(e) => e.key === 'Enter' && onQuickSave()}
                />
            ) : (
                <div className={`text-3xl font-bold ${colorClass}`}>
                    {value > 0 ? (field === 'gpa' ? value.toFixed(2) : value) : 'N/A'}
                    <span className="text-xs text-slate-600 font-medium ml-1">/ {max}</span>
                </div>
            )}
        </div>
    );
};
