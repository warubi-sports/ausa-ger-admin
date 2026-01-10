/**
 * ScoreCard - FM-Style Evaluation Display
 *
 * Uses drawer__* CSS classes for consistent spacing.
 * Chunky 10px attribute bars with value overlay, FM color coding.
 */

import React from 'react';
import { EvaluationScores } from './types';
import { Eye, Zap, GraduationCap } from 'lucide-react';
import { FMScoreRow, FMPanelWithHeader, type ScoreBreakdown } from './ui';

interface ScoreCardProps {
    scores: EvaluationScores;
    onChange?: (field: string, value: any) => void;
    isEditing?: boolean;
    athleticBreakdown?: ScoreBreakdown;  // Breakdown for Algorithm score tooltip
}

export const ScoreCard: React.FC<ScoreCardProps> = ({ scores, onChange, athleticBreakdown }) => {
    // Debug: Log athleticBreakdown prop
    console.log('[ScoreCard] athleticBreakdown prop:', athleticBreakdown);

    return (
        <FMPanelWithHeader
            title="Evaluation Scores"
            className="h-full"
        >
            {/* Score Items */}
            <div className="drawer__section-content">
                <FMScoreRow
                    icon={<Eye size={15} />}
                    label="Eye Test"
                    sublabel="Scout assessment"
                    value={scores.eyeTest || 0}
                    editable
                    onChange={(val) => onChange?.('scores', val, 'eyeTest')}
                />

                <div className="drawer__divider" />

                <FMScoreRow
                    icon={<Zap size={15} />}
                    label="Algorithm"
                    sublabel="Stats-based"
                    value={scores.athletic}
                    breakdown={athleticBreakdown}
                />

                <div className="drawer__divider" />

                <FMScoreRow
                    icon={<GraduationCap size={15} />}
                    label="Academic"
                    sublabel="GPA & Tests"
                    value={scores.academic}
                />
            </div>

            {/* Legend */}
            <div className="drawer__legend">
                <LegendDot color="cyan" label="8+" />
                <LegendDot color="green" label="6-8" />
                <LegendDot color="amber" label="4-6" />
                <LegendDot color="red" label="<4" />
            </div>
        </FMPanelWithHeader>
    );
};

const LegendDot: React.FC<{ color: string; label: string }> = ({ color, label }) => (
    <div className="drawer__legend-item">
        <div className={`drawer__legend-dot drawer__legend-dot--${color}`} />
        <span className="drawer__legend-label">{label}</span>
    </div>
);
