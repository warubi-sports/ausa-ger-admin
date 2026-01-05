/**
 * AthleticTab - Athletic profile and season history
 *
 * Uses drawer__* CSS classes for consistent spacing.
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
        <div className="drawer__tab-content">
            {/* Athletic Profile Fields */}
            <div className="drawer__form-grid drawer__form-grid--3">
                <EditableInput
                    label="Sport"
                    value={formData.sport}
                    field="sport"
                    icon={<Trophy size={14}/>}
                    isEditing={isEditing}
                    onChange={onInputChange}
                />
                <EditableInput
                    label="Primary Pos"
                    value={formData.position.primary}
                    field="position"
                    nestedField="primary"
                    isEditing={isEditing}
                    onChange={onInputChange}
                    autoFocus={initialFocus === 'position'}
                />
                <EditableInput
                    label="Secondary Pos"
                    value={formData.position.secondary}
                    field="position"
                    nestedField="secondary"
                    isEditing={isEditing}
                    onChange={onInputChange}
                />
                <EditableInput
                    label="Strong Foot"
                    value={formData.strongFoot}
                    field="strongFoot"
                    isEditing={isEditing}
                    onChange={onInputChange}
                    autoFocus={initialFocus === 'strongFoot'}
                />
                <EditableInput
                    label="Height (cm)"
                    value={formData.heightCm}
                    field="heightCm"
                    type="number"
                    tooltip="Height in centimeters. Verified via medical or combine."
                    isEditing={isEditing}
                    onChange={onInputChange}
                    autoFocus={initialFocus === 'height'}
                />
                <EditableInput
                    label="Weight (kg)"
                    value={formData.weightKg}
                    field="weightKg"
                    type="number"
                    tooltip="Weight in kilograms. Monitored for development."
                    isEditing={isEditing}
                    onChange={onInputChange}
                    autoFocus={initialFocus === 'weight'}
                />
            </div>

            {/* Pro-Level Season History */}
            <section>
                <h4 className="drawer__section-title">
                    <Timer size={14}/>
                    Pro-Level Season History
                    <InfoTooltip text="Detailed statistics from verified leagues. Includes minutes, starts, and performance metrics." />
                </h4>

                <div className="drawer__card">
                    {formData.history.length > 0 ? (
                        <>
                            <HeaderRow isGK={isGoalkeeper} />
                            <div className="drawer__divider-list">
                                {formData.history.map((h, i) => (
                                    <SeasonRow key={i} stat={h} position={athlete.position.primary} />
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="drawer__empty">
                            <AlertTriangle size={32} className="drawer__empty-icon" />
                            <p className="drawer__empty-text">No season history logged.</p>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};
