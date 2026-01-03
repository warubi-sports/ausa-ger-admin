/**
 * Sidebar - Navigation sidebar for AppV3
 *
 * Displays:
 * - Logo
 * - Cohort navigation (2025, 2026, Historic)
 * - Analysis tools (Comparison)
 * - Feedback button
 */

import React from 'react';
import { MessageSquarePlus, TrendingUp } from 'lucide-react';
import { Cohort } from '../../types';

interface SidebarProps {
    activeCohort: Cohort;
    viewMode: 'dashboard' | 'comparison';
    onCohortChange: (cohort: Cohort) => void;
    onViewModeChange: (mode: 'dashboard' | 'comparison') => void;
    onFeedbackOpen: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
    activeCohort,
    viewMode,
    onCohortChange,
    onViewModeChange,
    onFeedbackOpen,
}) => {
    return (
        <aside className="w-56 bg-slate-950 border-r border-slate-800/60 flex flex-col shrink-0">
            {/* Logo */}
            <div className="p-4 border-b border-slate-800/40">
                <h1 className="text-base font-bold text-white tracking-tight flex items-center gap-2.5">
                    <span className="w-7 h-7 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-lg flex items-center justify-center text-white text-sm font-bold shadow-md shadow-indigo-500/20">
                        A
                    </span>
                    <span className="text-slate-200">Athletes USA</span>
                </h1>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {/* Cohorts Section */}
                <div className="px-2 py-2 text-[10px] font-semibold text-slate-600 uppercase tracking-wider">
                    Cohorts
                </div>
                {(['2026', '2025', 'Historic'] as Cohort[]).map((c) => {
                    const isActive = activeCohort === c && viewMode === 'dashboard';
                    return (
                        <button
                            key={c}
                            onClick={() => onCohortChange(c)}
                            className={`relative w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-r-lg transition-all duration-200 ${
                                isActive
                                    ? 'bg-indigo-500/10 text-indigo-400'
                                    : 'text-slate-500 hover:bg-slate-800/60 hover:text-slate-300'
                            }`}
                        >
                            {/* Left accent bar */}
                            {isActive && (
                                <div className="absolute left-0 top-1 bottom-1 w-0.5 bg-indigo-500 rounded-r shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
                            )}
                            <div className={`w-1.5 h-1.5 rounded-full transition-colors ${
                                isActive ? 'bg-indigo-400' : 'bg-slate-700'
                            }`} />
                            {c} Placement
                        </button>
                    );
                })}

                {/* Analysis Section */}
                <div className="mt-6 px-2 py-2 text-[10px] font-semibold text-slate-600 uppercase tracking-wider">
                    Analysis
                </div>
                <button
                    onClick={() => onViewModeChange('comparison')}
                    className={`relative w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-r-lg transition-all duration-200 ${
                        viewMode === 'comparison'
                            ? 'bg-indigo-500/10 text-indigo-400'
                            : 'text-slate-500 hover:bg-slate-800/60 hover:text-slate-300'
                    }`}
                >
                    {/* Left accent bar */}
                    {viewMode === 'comparison' && (
                        <div className="absolute left-0 top-1 bottom-1 w-0.5 bg-indigo-500 rounded-r shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
                    )}
                    <TrendingUp size={14} /> Comparison Tool
                </button>
            </nav>

            {/* Feedback Button */}
            <div className="p-3 border-t border-slate-800/40">
                <button
                    onClick={onFeedbackOpen}
                    className="w-full flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-300 py-2 rounded-lg text-xs font-medium transition-all border border-slate-800 hover:border-slate-700"
                >
                    <MessageSquarePlus size={13} /> Feedback
                </button>
            </div>
        </aside>
    );
};
