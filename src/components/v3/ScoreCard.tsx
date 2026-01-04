/**
 * ScoreCard - Clean Evaluation Display
 *
 * Compact, elegant display of Eye Test, Athletic, and Academic scores.
 */

import React from 'react';
import { EvaluationScores } from './types';
import { Eye, Zap, GraduationCap } from 'lucide-react';

interface ScoreCardProps {
    scores: EvaluationScores;
    onChange?: (field: string, value: any) => void;
    isEditing?: boolean;
}

// --- Score Ring ---
const ScoreRing: React.FC<{ value: number; color: string }> = ({ value, color }) => {
    const percentage = (value / 10) * 100;
    const radius = 18;
    const strokeWidth = 3;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;

    return (
        <div className="relative w-11 h-11 flex-shrink-0">
            <svg className="transform -rotate-90 w-full h-full">
                <circle cx="22" cy="22" r={radius} fill="none" stroke="#1e293b" strokeWidth={strokeWidth} />
                <circle
                    cx="22" cy="22" r={radius} fill="none" stroke={color} strokeWidth={strokeWidth}
                    strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset}
                    className="transition-all duration-500"
                />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-white">
                {value > 0 ? value.toFixed(1) : '—'}
            </span>
        </div>
    );
};

// --- Score Item ---
const ScoreItem: React.FC<{
    label: string;
    value: number;
    icon: React.ReactNode;
    color: string;
    showSlider?: boolean;
    onChange?: (val: number) => void;
}> = ({ label, value, icon, color, showSlider, onChange }) => (
    <div className="flex items-center gap-3 p-3 bg-slate-900/50 border border-slate-800/60 rounded-xl">
        <ScoreRing value={value} color={color} />
        <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 text-slate-400">
                {icon}
                <span className="text-[10px] uppercase font-semibold tracking-wide">{label}</span>
            </div>
            {showSlider && onChange && (
                <input
                    type="range" min="0" max="10" step="0.5" value={value || 0}
                    onChange={(e) => onChange(parseFloat(e.target.value))}
                    className="w-full h-1 mt-2 bg-slate-700 rounded-full appearance-none cursor-pointer
                        [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5
                        [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:bg-white
                        [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow"
                />
            )}
        </div>
    </div>
);

export const ScoreCard: React.FC<ScoreCardProps> = ({ scores, onChange }) => {
    const getColor = (score: number) => {
        if (score >= 8) return '#10b981';
        if (score >= 6) return '#6366f1';
        if (score >= 4) return '#f59e0b';
        return '#64748b';
    };

    return (
        <div className="grid grid-cols-3 gap-2">
            <ScoreItem
                label="Eye Test"
                value={scores.eyeTest || 0}
                icon={<Eye size={12} />}
                color={getColor(scores.eyeTest || 0)}
                showSlider
                onChange={(val) => onChange?.('eyeTest', val)}
            />
            <ScoreItem
                label="Algorithm"
                value={scores.athletic}
                icon={<Zap size={12} />}
                color={getColor(scores.athletic)}
            />
            <ScoreItem
                label="Academic"
                value={scores.academic}
                icon={<GraduationCap size={12} />}
                color={getColor(scores.academic)}
            />
        </div>
    );
};
