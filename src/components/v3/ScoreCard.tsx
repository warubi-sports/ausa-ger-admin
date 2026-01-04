/**
 * ScoreCard - Elegant Evaluation Display
 *
 * Clean horizontal progress bars with refined typography.
 * Replaces cramped ring layout with scannable rows.
 */

import React from 'react';
import { EvaluationScores } from './types';
import { Eye, Zap, GraduationCap } from 'lucide-react';

interface ScoreCardProps {
    scores: EvaluationScores;
    onChange?: (field: string, value: any) => void;
    isEditing?: boolean;
}

export const ScoreCard: React.FC<ScoreCardProps> = ({ scores, onChange }) => {
    const getColor = (score: number) => {
        if (score >= 8) return { bg: 'bg-emerald-500', text: 'text-emerald-400' };
        if (score >= 6) return { bg: 'bg-indigo-500', text: 'text-indigo-400' };
        if (score >= 4) return { bg: 'bg-amber-500', text: 'text-amber-400' };
        return { bg: 'bg-slate-600', text: 'text-slate-400' };
    };

    return (
        <div className="rounded-2xl bg-gradient-to-b from-slate-900/80 to-slate-900/40 border border-slate-800/50 overflow-hidden h-full">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-800/40">
                <h3 className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                    Evaluation Scores
                </h3>
            </div>

            {/* Score Items */}
            <div className="p-6 space-y-6">
                <ScoreRow
                    icon={<Eye size={16} />}
                    label="Eye Test"
                    sublabel="Scout assessment"
                    value={scores.eyeTest || 0}
                    colors={getColor(scores.eyeTest || 0)}
                    editable
                    onChange={(val) => onChange?.('eyeTest', val)}
                />
                <ScoreRow
                    icon={<Zap size={16} />}
                    label="Algorithm"
                    sublabel="Stats-based"
                    value={scores.athletic}
                    colors={getColor(scores.athletic)}
                />
                <ScoreRow
                    icon={<GraduationCap size={16} />}
                    label="Academic"
                    sublabel="GPA & Tests"
                    value={scores.academic}
                    colors={getColor(scores.academic)}
                />
            </div>
        </div>
    );
};

// --- Score Row Component ---

interface ScoreRowProps {
    icon: React.ReactNode;
    label: string;
    sublabel: string;
    value: number;
    colors: { bg: string; text: string };
    editable?: boolean;
    onChange?: (val: number) => void;
}

const ScoreRow: React.FC<ScoreRowProps> = ({
    icon,
    label,
    sublabel,
    value,
    colors,
    editable,
    onChange
}) => {
    const percentage = Math.min((value / 10) * 100, 100);

    return (
        <div className="group">
            {/* Top Row: Icon, Label, Value */}
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                    <span className="text-slate-500">{icon}</span>
                    <div>
                        <span className="text-sm font-medium text-slate-200">{label}</span>
                        <span className="text-xs text-slate-500 ml-2">{sublabel}</span>
                    </div>
                </div>
                <span className={`text-lg font-bold tabular-nums ${colors.text}`}>
                    {value > 0 ? value.toFixed(1) : '—'}
                </span>
            </div>

            {/* Progress Bar */}
            <div className="relative h-2 bg-slate-800/80 rounded-full overflow-hidden">
                <div
                    className={`absolute inset-y-0 left-0 ${colors.bg} rounded-full transition-all duration-500 ease-out`}
                    style={{ width: `${percentage}%` }}
                />
                {/* Shimmer effect */}
                <div
                    className={`absolute inset-y-0 left-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-full transition-all duration-500`}
                    style={{ width: `${percentage}%` }}
                />
            </div>

            {/* Slider (for editable rows) */}
            {editable && onChange && (
                <div className="mt-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <input
                        type="range"
                        min="0"
                        max="10"
                        step="0.5"
                        value={value || 0}
                        onChange={(e) => onChange(parseFloat(e.target.value))}
                        className="w-full h-1 bg-slate-700/50 rounded-full appearance-none cursor-pointer
                            [&::-webkit-slider-thumb]:appearance-none
                            [&::-webkit-slider-thumb]:w-4
                            [&::-webkit-slider-thumb]:h-4
                            [&::-webkit-slider-thumb]:bg-white
                            [&::-webkit-slider-thumb]:rounded-full
                            [&::-webkit-slider-thumb]:shadow-lg
                            [&::-webkit-slider-thumb]:shadow-black/20
                            [&::-webkit-slider-thumb]:border-2
                            [&::-webkit-slider-thumb]:border-slate-600
                            [&::-webkit-slider-thumb]:transition-transform
                            [&::-webkit-slider-thumb]:hover:scale-110"
                    />
                    <div className="flex justify-between text-[10px] text-slate-600 mt-1">
                        <span>Low</span>
                        <span>Drag to adjust</span>
                        <span>High</span>
                    </div>
                </div>
            )}
        </div>
    );
};
