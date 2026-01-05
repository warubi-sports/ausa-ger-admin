/**
 * ScoreCard - FM-Style Evaluation Display (Premium)
 *
 * Chunky 14px attribute bars with value overlay,
 * dark header, FM depth styling.
 */

import React from 'react';
import { EvaluationScores } from './types';
import { Eye, Zap, GraduationCap } from 'lucide-react';
import { FMScoreRow } from './ui';

interface ScoreCardProps {
    scores: EvaluationScores;
    onChange?: (field: string, value: any) => void;
    isEditing?: boolean;
}

export const ScoreCard: React.FC<ScoreCardProps> = ({ scores, onChange }) => {
    return (
        <div className="
            rounded-lg overflow-hidden h-full
            bg-gradient-to-b from-[var(--fm-bg-secondary)] to-[var(--fm-bg-primary)]
            border border-[var(--fm-border)]
            shadow-[0_4px_20px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.03)]
        ">
            {/* Dark header */}
            <div className="
                px-6 py-4
                bg-[var(--fm-bg-header)]
                border-b border-[var(--fm-border)]
            ">
                <h3 className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                    Evaluation Scores
                </h3>
            </div>

            {/* Score Items */}
            <div className="p-6 space-y-5">
                <FMScoreRow
                    icon={<Eye size={15} />}
                    label="Eye Test"
                    sublabel="Scout assessment"
                    value={scores.eyeTest || 0}
                    editable
                    onChange={(val) => onChange?.('eyeTest', val)}
                />

                <div className="h-px bg-[var(--fm-border)]/50" />

                <FMScoreRow
                    icon={<Zap size={15} />}
                    label="Algorithm"
                    sublabel="Stats-based"
                    value={scores.athletic}
                />

                <div className="h-px bg-[var(--fm-border)]/50" />

                <FMScoreRow
                    icon={<GraduationCap size={15} />}
                    label="Academic"
                    sublabel="GPA & Tests"
                    value={scores.academic}
                />
            </div>

            {/* Footer with legend */}
            <div className="
                px-6 py-4
                bg-[var(--fm-bg-header)]/50
                border-t border-[var(--fm-border)]/50
                flex items-center justify-center gap-4
            ">
                <LegendDot color="bg-cyan-400" label="8+" />
                <LegendDot color="bg-green-500" label="6-8" />
                <LegendDot color="bg-amber-500" label="4-6" />
                <LegendDot color="bg-red-500" label="<4" />
            </div>
        </div>
    );
};

const LegendDot: React.FC<{ color: string; label: string }> = ({ color, label }) => (
    <div className="flex items-center gap-1.5">
        <div className={`w-2 h-2 rounded-full ${color}`} />
        <span className="text-[9px] text-slate-600 font-medium">{label}</span>
    </div>
);
