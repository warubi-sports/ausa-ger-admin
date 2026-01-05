/**
 * DataHealthRing - Visual indicator for athlete profile completeness
 *
 * Shows a circular progress ring with interactive popover checklist.
 * Uses weighted scoring from dataHealthHelpers.
 */

import React, { useState, useRef, useEffect } from 'react';
import { Athlete } from './types';
import { Check, AlertTriangle, ChevronRight, ChevronDown, ChevronUp } from 'lucide-react';
import { calculateDataHealth, HealthItem, ReadinessData } from './dataHealthHelpers';

// Re-export types for consumers
export type { HealthItem, ReadinessData };
export { calculateDataHealth };

interface DataHealthRingProps {
    athlete: Athlete;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    interactive?: boolean;
    className?: string;
    onFix?: (field: string) => void;
}

const SIZE_CONFIG = {
    sm: { dim: 32, stroke: 3, fontSize: 'text-[8px]' },
    md: { dim: 48, stroke: 4, fontSize: 'text-[10px]' },
    lg: { dim: 64, stroke: 5, fontSize: 'text-xs' },
    xl: { dim: 80, stroke: 6, fontSize: 'text-sm' },
};

export const DataHealthRing: React.FC<DataHealthRingProps> = ({
    athlete,
    size = 'md',
    interactive = false,
    className = '',
    onFix,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [showCompleted, setShowCompleted] = useState(false);
    const popoverRef = useRef<HTMLDivElement>(null);
    const { score, status, missing, completed, blockers } = calculateDataHealth(athlete);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        if (isOpen) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    const { dim, stroke, fontSize } = SIZE_CONFIG[size];
    const radius = (dim - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 100) * circumference;

    // FM-style ring colors
    const ringColor =
        status === 'Ready' ? 'text-[var(--fm-cyan)]' : status === 'Almost' ? 'text-[var(--fm-score-mid)]' : 'text-[var(--fm-score-low)]';

    return (
        <div className={`relative inline-flex items-center justify-center ${className}`} ref={popoverRef}>
            {/* Ring Wrapper */}
            <div
                className={`relative cursor-pointer group ${interactive ? 'hover:scale-105 transition-transform' : ''}`}
                style={{ width: dim, height: dim }}
                onClick={(e) => {
                    if (interactive) {
                        e.stopPropagation();
                        setIsOpen(!isOpen);
                    }
                }}
            >
                {/* SVG Ring */}
                <svg className="transform -rotate-90 w-full h-full">
                    <circle
                        cx={dim / 2}
                        cy={dim / 2}
                        r={radius}
                        stroke="currentColor"
                        strokeWidth={stroke}
                        fill="transparent"
                        className="text-slate-800"
                    />
                    <circle
                        cx={dim / 2}
                        cy={dim / 2}
                        r={radius}
                        stroke="currentColor"
                        strokeWidth={stroke}
                        fill="transparent"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        className={`${ringColor} transition-all duration-1000 ease-out`}
                    />
                </svg>

                {/* Center Score */}
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className={`font-bold ${ringColor} ${fontSize}`}>{score}%</span>
                </div>

                {/* Blocker Indicator */}
                {blockers.length > 0 && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center border-2 border-slate-900 z-10 shadow-sm animate-pulse">
                        <AlertTriangle size={8} className="text-white fill-white" />
                    </div>
                )}
            </div>

            {/* Popover Checklist */}
            {isOpen && interactive && (
                <HealthPopover
                    score={score}
                    status={status}
                    ringColor={ringColor}
                    missing={missing}
                    completed={completed}
                    showCompleted={showCompleted}
                    onToggleCompleted={() => setShowCompleted(!showCompleted)}
                    onFix={(id) => {
                        setIsOpen(false);
                        if (onFix) onFix(id);
                    }}
                />
            )}
        </div>
    );
};

// --- Popover Component ---

interface HealthPopoverProps {
    score: number;
    status: 'Ready' | 'Almost' | 'Incomplete';
    ringColor: string;
    missing: HealthItem[];
    completed: HealthItem[];
    showCompleted: boolean;
    onToggleCompleted: () => void;
    onFix: (id: string) => void;
}

const HealthPopover: React.FC<HealthPopoverProps> = ({
    score,
    status,
    ringColor,
    missing,
    completed,
    showCompleted,
    onToggleCompleted,
    onFix,
}) => {
    // FM-style popover header colors
    const bgColor =
        status === 'Ready' ? 'bg-[var(--fm-cyan-dim)]' : status === 'Incomplete' ? 'bg-red-500/10' : 'bg-yellow-500/10';

    return (
        <div
            className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-72 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-[60] overflow-hidden animate-in fade-in zoom-in-95 origin-top"
            onClick={(e) => e.stopPropagation()}
        >
            {/* Arrow */}
            <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-slate-900 border-t border-l border-slate-700 transform rotate-45"></div>

            {/* Header */}
            <div className={`px-4 py-3 border-b border-slate-800 flex justify-between items-center ${bgColor}`}>
                <div>
                    <div className={`text-[10px] font-bold uppercase tracking-wider ${ringColor}`}>Profile Health</div>
                    <div className="text-white font-bold text-sm">
                        {status} ({score}%)
                    </div>
                </div>
                <div className="text-[10px] text-slate-400">{missing.length} missing</div>
            </div>

            {/* Scrollable Content */}
            <div className="max-h-80 overflow-y-auto custom-scrollbar">
                {/* Missing Items */}
                <div className="p-1">
                    {missing.length === 0 ? (
                        <div className="p-4 text-center text-slate-400 text-xs">
                            <div className="bg-emerald-500/20 w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-2 text-emerald-400">
                                <Check size={20} />
                            </div>
                            <div className="font-medium text-emerald-400">All data points collected!</div>
                            <div className="mt-1">Great job keeping this profile updated.</div>
                        </div>
                    ) : (
                        missing.map((item) => (
                            <MissingItemRow key={item.id} item={item} onFix={onFix} />
                        ))
                    )}
                </div>

                {/* Completed Items Accordion */}
                {completed.length > 0 && (
                    <div className="border-t border-slate-800">
                        <button
                            onClick={onToggleCompleted}
                            className="w-full flex items-center justify-between px-4 py-2 bg-slate-900/50 hover:bg-slate-800 text-xs text-slate-500 font-medium transition-colors"
                        >
                            <span>View {completed.length} Completed Checks</span>
                            {showCompleted ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>

                        {showCompleted && (
                            <div className="p-1 bg-slate-900/30">
                                {completed.map((item) => (
                                    <CompletedItemRow key={item.id} item={item} />
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

// --- Item Row Components ---

const MissingItemRow: React.FC<{ item: HealthItem; onFix: (id: string) => void }> = ({ item, onFix }) => {
    const isCritical = item.category === 'Critical';
    const Icon = item.icon;

    return (
        <div className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-800 transition-colors group">
            <div className="flex items-center gap-3">
                <div className={`p-1.5 rounded-md ${isCritical ? 'bg-red-500/20 text-red-400' : 'bg-slate-700 text-slate-400'}`}>
                    <Icon size={12} />
                </div>
                <div className="flex flex-col">
                    <span className={`text-xs font-medium ${isCritical ? 'text-red-300' : 'text-slate-300'}`}>
                        {item.label}
                    </span>
                    {isCritical && (
                        <span className="text-[8px] text-red-500 font-bold uppercase tracking-wider">Blocker</span>
                    )}
                </div>
            </div>

            <button
                onClick={() => onFix(item.id)}
                className="text-[10px] bg-[var(--fm-pink)] hover:bg-[var(--fm-pink-hover)] text-white px-2 py-1 rounded transition-colors flex items-center gap-1 shadow-sm"
            >
                Fix Now <ChevronRight size={10} />
            </button>
        </div>
    );
};

const CompletedItemRow: React.FC<{ item: HealthItem }> = ({ item }) => (
    <div className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-800/50 transition-colors">
        <div className="flex items-center gap-3 opacity-70">
            <div className="p-1.5 rounded-md bg-emerald-500/10 text-emerald-500">
                <Check size={10} strokeWidth={3} />
            </div>
            <span className="text-xs text-slate-400">{item.label}</span>
        </div>
        {item.value && (
            <span className="text-xs font-bold text-slate-300 bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">
                {item.value}
            </span>
        )}
    </div>
);
