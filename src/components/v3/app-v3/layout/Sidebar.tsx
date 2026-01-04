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
        <aside className="w-60 bg-slate-950 border-r border-slate-800/50 flex flex-col shrink-0">
            {/* Logo - Matches header height */}
            <div className="h-20 px-5 flex items-center border-b border-slate-800/40">
                <h1 className="text-lg font-bold text-white tracking-tight flex items-center gap-3">
                    <span className="w-9 h-9 bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 rounded-xl flex items-center justify-center text-white text-sm font-bold shadow-lg shadow-indigo-500/25 ring-1 ring-white/10">
                        A
                    </span>
                    <span className="text-slate-100 font-semibold">Athletes USA</span>
                </h1>
            </div>

            <nav className="flex-1 px-4 py-6 overflow-y-auto">
                {/* Cohorts Section */}
                <div className="px-3 mb-3 text-[11px] font-semibold text-slate-500 uppercase tracking-widest">
                    Cohorts
                </div>
                <div className="space-y-1 mb-8">
                    {(['2026', '2025', 'Historic'] as Cohort[]).map((c) => {
                        const isActive = activeCohort === c && viewMode === 'dashboard';
                        return (
                            <button
                                key={c}
                                onClick={() => onCohortChange(c)}
                                className={`relative w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${
                                    isActive
                                        ? 'bg-indigo-500/15 text-indigo-300 shadow-sm'
                                        : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                                }`}
                            >
                                {/* Left accent bar */}
                                {isActive && (
                                    <div className="absolute left-0 top-2 bottom-2 w-[3px] bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.6)]" />
                                )}
                                <div className={`w-2 h-2 rounded-full transition-all ${
                                    isActive ? 'bg-indigo-400 shadow-sm shadow-indigo-400/50' : 'bg-slate-600'
                                }`} />
                                {c === 'Historic' ? 'Historic' : `${c} Placement`}
                            </button>
                        );
                    })}
                </div>

                {/* Analysis Section */}
                <div className="px-3 mb-3 text-[11px] font-semibold text-slate-500 uppercase tracking-widest">
                    Analysis
                </div>
                <button
                    onClick={() => onViewModeChange('comparison')}
                    className={`relative w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${
                        viewMode === 'comparison'
                            ? 'bg-indigo-500/15 text-indigo-300 shadow-sm'
                            : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                    }`}
                >
                    {/* Left accent bar */}
                    {viewMode === 'comparison' && (
                        <div className="absolute left-0 top-2 bottom-2 w-[3px] bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.6)]" />
                    )}
                    <TrendingUp size={15} className="opacity-80" /> Comparison Tool
                </button>
            </nav>

            {/* Feedback Button */}
            <div className="p-5 border-t border-slate-800/40">
                <button
                    onClick={onFeedbackOpen}
                    className="w-full flex items-center justify-center gap-2 bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-slate-200 py-2.5 rounded-lg text-sm font-medium transition-all border border-slate-700/50 hover:border-slate-600"
                >
                    <MessageSquarePlus size={15} /> Feedback
                </button>
            </div>
        </aside>
    );
};
