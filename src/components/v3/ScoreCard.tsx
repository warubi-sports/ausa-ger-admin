/**
 * ScoreCard - Clean Evaluation Display
 *
 * Modern, minimal display of Eye Test, Athletic Algorithm, and Academic scores.
 */

import React from 'react';
import { EvaluationScores } from './types';
import { Eye, Zap, GraduationCap, HelpCircle } from 'lucide-react';

interface ScoreCardProps {
    scores: EvaluationScores;
    onChange?: (field: string, value: any) => void;
    isEditing?: boolean;
}

// --- Score Ring Component ---
const ScoreRing: React.FC<{
    value: number;
    maxValue?: number;
    color: string;
    size?: 'sm' | 'md';
}> = ({ value, maxValue = 10, color, size = 'md' }) => {
    const percentage = (value / maxValue) * 100;
    const radius = size === 'sm' ? 20 : 26;
    const strokeWidth = size === 'sm' ? 3 : 4;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
        <div className="relative" style={{ width: (radius + strokeWidth) * 2, height: (radius + strokeWidth) * 2 }}>
            <svg className="transform -rotate-90" width="100%" height="100%">
                {/* Background circle */}
                <circle
                    cx="50%"
                    cy="50%"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={strokeWidth}
                    className="text-slate-800"
                />
                {/* Progress circle */}
                <circle
                    cx="50%"
                    cy="50%"
                    r={radius}
                    fill="none"
                    stroke={color}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-500 ease-out"
                />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
                <span className={`font-bold text-white ${size === 'sm' ? 'text-sm' : 'text-lg'}`}>
                    {value > 0 ? value.toFixed(1) : '—'}
                </span>
            </div>
        </div>
    );
};

// --- Score Card Item ---
const ScoreItem: React.FC<{
    label: string;
    sublabel?: string;
    value: number;
    icon: React.ReactNode;
    color: string;
    isEditable?: boolean;
    onChange?: (val: number) => void;
}> = ({ label, sublabel, value, icon, color, isEditable, onChange }) => {
    return (
        <div className="bg-slate-900/50 border border-slate-800/60 rounded-xl p-4 flex items-center gap-4">
            {/* Ring */}
            <ScoreRing value={value} color={color} />

            {/* Label */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-slate-500">{icon}</span>
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</span>
                </div>
                {sublabel && (
                    <p className="text-[11px] text-slate-600">{sublabel}</p>
                )}
            </div>

            {/* Slider for Eye Test */}
            {isEditable && onChange && (
                <div className="flex flex-col items-end gap-1">
                    <input
                        type="range"
                        min="0"
                        max="10"
                        step="0.5"
                        value={value || 0}
                        onChange={(e) => onChange(parseFloat(e.target.value))}
                        className="w-20 h-1.5 bg-slate-700 rounded-full appearance-none cursor-pointer
                            [&::-webkit-slider-thumb]:appearance-none
                            [&::-webkit-slider-thumb]:w-3
                            [&::-webkit-slider-thumb]:h-3
                            [&::-webkit-slider-thumb]:bg-white
                            [&::-webkit-slider-thumb]:rounded-full
                            [&::-webkit-slider-thumb]:shadow-md"
                    />
                    <span className="text-[10px] text-slate-600">Drag to rate</span>
                </div>
            )}
        </div>
    );
};

export const ScoreCard: React.FC<ScoreCardProps> = ({ scores, onChange, isEditing = false }) => {
    // Color mapping for scores
    const getColor = (score: number): string => {
        if (score >= 8) return '#10b981'; // emerald
        if (score >= 6) return '#6366f1'; // indigo
        if (score >= 4) return '#f59e0b'; // amber
        return '#64748b'; // slate
    };

    return (
        <div className="grid grid-cols-3 gap-3">
            {/* Eye Test - Human Grade */}
            <ScoreItem
                label="Eye Test"
                sublabel="Human scout grade"
                value={scores.eyeTest || 0}
                icon={<Eye size={14} />}
                color={getColor(scores.eyeTest || 0)}
                isEditable={true}
                onChange={(val) => onChange && onChange('eyeTest', val)}
            />

            {/* Algorithm Score */}
            <ScoreItem
                label="Algorithm"
                sublabel="Stats-based rating"
                value={scores.athletic}
                icon={<Zap size={14} />}
                color={getColor(scores.athletic)}
            />

            {/* Academic Score */}
            <ScoreItem
                label="Academic"
                sublabel="GPA & test scores"
                value={scores.academic}
                icon={<GraduationCap size={14} />}
                color={getColor(scores.academic)}
            />
        </div>
    );
};
