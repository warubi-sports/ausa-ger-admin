/**
 * AthleticTab - Athletic profile and season history
 *
 * Uses drawer__* CSS classes for consistent spacing.
 * Displays sport, position, physical attributes, and pro-level stats.
 * All fields are click-to-edit with auto-save on blur.
 */

import React from 'react';
import { Trophy, Timer, AlertTriangle, Footprints, Ruler, Scale } from 'lucide-react';
import { Athlete } from '../../types';
import { SeasonRow, HeaderRow } from '../../SeasonRow';
import { InfoTooltip } from '../../InfoTooltip';
import { InlineEdit } from '../components';

export interface AthleticTabProps {
    formData: Athlete;
    athlete: Athlete;
    initialFocus: string | null;
    onQuickSave: (field: string, value: any, nestedField?: string) => Promise<void>;
}

const FOOT_OPTIONS = [
    { value: 'Right', label: 'Right' },
    { value: 'Left', label: 'Left' },
    { value: 'Both', label: 'Both' },
];

const SPORT_OPTIONS = [
    { value: 'Soccer', label: 'Soccer' },
    { value: 'Volleyball', label: 'Volleyball' },
    { value: 'Golf', label: 'Golf' },
    { value: 'Track & Field', label: 'Track & Field' },
];

export const AthleticTab: React.FC<AthleticTabProps> = ({
    formData,
    athlete,
    initialFocus,
    onQuickSave,
}) => {
    const isGoalkeeper = ['GK', 'Goalkeeper'].some(p => athlete.position.primary.includes(p));

    return (
        <div className="drawer__tab-content">
            {/* Athletic Profile Fields */}
            <div className="drawer__form-grid drawer__form-grid--3">
                <InlineEdit
                    label="Sport"
                    value={formData.sport}
                    field="sport"
                    type="select"
                    options={SPORT_OPTIONS}
                    icon={<Trophy size={14}/>}
                    onSave={onQuickSave}
                />
                <InlineEdit
                    label="Primary Pos"
                    value={formData.position?.primary}
                    field="position"
                    nestedField="primary"
                    placeholder="e.g. CM, ST, GK"
                    onSave={onQuickSave}
                />
                <InlineEdit
                    label="Secondary Pos"
                    value={formData.position?.secondary}
                    field="position"
                    nestedField="secondary"
                    placeholder="Optional"
                    onSave={onQuickSave}
                />
                <InlineEdit
                    label="Strong Foot"
                    value={formData.strongFoot}
                    field="strongFoot"
                    type="select"
                    options={FOOT_OPTIONS}
                    icon={<Footprints size={14}/>}
                    onSave={onQuickSave}
                />
                <InlineEdit
                    label="Height (cm)"
                    value={formData.heightCm}
                    field="heightCm"
                    type="number"
                    icon={<Ruler size={14}/>}
                    placeholder="e.g. 185"
                    onSave={onQuickSave}
                    min={140}
                    max={220}
                />
                <InlineEdit
                    label="Weight (kg)"
                    value={formData.weightKg}
                    field="weightKg"
                    type="number"
                    icon={<Scale size={14}/>}
                    placeholder="e.g. 75"
                    onSave={onQuickSave}
                    min={40}
                    max={150}
                />
            </div>

            {/* Pro-Level Season History */}
            <section>
                <h4 className="drawer__section-title">
                    <Timer size={14}/>
                    Pro-Level Season History
                    <InfoTooltip text="Detailed statistics from verified leagues. Includes minutes, starts, and performance metrics." side="right" />
                </h4>

                <div className="drawer__card">
                    {formData.history && formData.history.length > 0 ? (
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
