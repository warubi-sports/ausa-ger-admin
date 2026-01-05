/**
 * AthleticTab - Athletic profile and season history
 *
 * Displays sport, position, physical attributes, and pro-level stats.
 */

import React from 'react';
import { Trophy, Timer, AlertTriangle } from 'lucide-react';
import { Athlete } from '../../types';
import { SeasonRow, HeaderRow } from '../../SeasonRow';
import { InfoTooltip } from '../../InfoTooltip';
import { EditableInput } from '../components';

export interface AthleticTabProps {
    formData: Athlete;
    athlete: Athlete;
    isEditing: boolean;
    initialFocus: string | null;
    onInputChange: (field: string, value: any, nestedField?: string) => void;
}

export const AthleticTab: React.FC<AthleticTabProps> = ({
    formData,
    athlete,
    isEditing,
    initialFocus,
    onInputChange,
}) => {
    const isGoalkeeper = ['GK', 'Goalkeeper'].some(p => athlete.position.primary.includes(p));

    return (
        <div className="layout-stack-lg animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="layout-form-row-3">
                <EditableInput label="Sport" value={formData.sport} field="sport" icon={<Trophy size={14}/>} isEditing={isEditing} onChange={onInputChange} />
                <EditableInput label="Primary Pos" value={formData.position.primary} field="position" nestedField="primary" isEditing={isEditing} onChange={onInputChange} autoFocus={initialFocus === 'position'} />
                <EditableInput label="Secondary Pos" value={formData.position.secondary} field="position" nestedField="secondary" isEditing={isEditing} onChange={onInputChange} />
                <EditableInput label="Strong Foot" value={formData.strongFoot} field="strongFoot" isEditing={isEditing} onChange={onInputChange} autoFocus={initialFocus === 'strongFoot'} />
                <EditableInput label="Height (cm)" value={formData.heightCm} field="heightCm" type="number" tooltip="Height in centimeters. Verified via medical or combine." isEditing={isEditing} onChange={onInputChange} autoFocus={initialFocus === 'height'} />
                <EditableInput label="Weight (kg)" value={formData.weightKg} field="weightKg" type="number" tooltip="Weight in kilograms. Monitored for development." isEditing={isEditing} onChange={onInputChange} autoFocus={initialFocus === 'weight'} />
            </div>

            <section className="layout-section">
                <h4 className="layout-section-title mb-4">
                    <Timer size={14}/> Pro-Level Season History
                    <InfoTooltip text="Detailed statistics from verified leagues. Includes minutes, starts, and performance metrics." />
                </h4>
                <div className="layout-card overflow-hidden p-0">
                    {formData.history.length > 0 && <HeaderRow isGK={isGoalkeeper} />}
                    {formData.history.length > 0 ? (
                        <div className="divide-y divide-slate-800/20">
                            {formData.history.map((h, i) => (
                                <SeasonRow key={i} stat={h} position={athlete.position.primary} />
                            ))}
                        </div>
                    ) : (
                        <div className="layout-stack-sm items-center py-12 text-slate-500">
                            <AlertTriangle size={32} className="opacity-50"/>
                            <p className="text-sm">No season history logged.</p>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};
