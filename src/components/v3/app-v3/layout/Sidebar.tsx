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
import { MessageSquarePlus, TrendingUp, Calendar, Archive, Users } from 'lucide-react';
import { Cohort } from '../../types';

interface SidebarProps {
    activeCohort: Cohort;
    viewMode: 'dashboard' | 'comparison';
    onCohortChange: (cohort: Cohort) => void;
    onViewModeChange: (mode: 'dashboard' | 'comparison') => void;
    onFeedbackOpen: () => void;
}

// Icon mapping for cohorts
const cohortIcons: Record<Cohort, React.ReactNode> = {
    '2026': <Calendar size={16} />,
    '2025': <Calendar size={16} />,
    'Historic': <Archive size={16} />,
};

export const Sidebar: React.FC<SidebarProps> = ({
    activeCohort,
    viewMode,
    onCohortChange,
    onViewModeChange,
    onFeedbackOpen,
}) => {
    return (
        <aside className="w-64 bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900 border-r border-slate-800/30 flex flex-col shrink-0">
            {/* Logo Section */}
            <div className="h-20 px-6 flex items-center border-b border-slate-800/30">
                <div className="flex items-center gap-3.5">
                    {/* Logo Mark */}
                    <div className="relative">
                        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20 ring-1 ring-white/10">
                            <span className="text-white text-base font-bold tracking-tight">A</span>
                        </div>
                        {/* Subtle glow effect */}
                        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl blur-lg opacity-30 -z-10" />
                    </div>
                    {/* Brand Name */}
                    <div className="flex flex-col">
                        <span className="text-[15px] font-semibold text-white tracking-tight leading-tight">Athletes USA</span>
                        <span className="text-[10px] text-slate-500 font-medium tracking-wide">SCOUT DASHBOARD</span>
                    </div>
                </div>
            </div>

            <nav className="flex-1 px-3 py-5 overflow-y-auto">
                {/* Cohorts Section */}
                <div className="mb-6">
                    <div className="px-3 mb-2.5 flex items-center gap-2">
                        <Users size={11} className="text-slate-600" />
                        <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-[0.15em]">
                            Cohorts
                        </span>
                    </div>
                    <div className="space-y-0.5">
                        {(['2026', '2025', 'Historic'] as Cohort[]).map((c) => {
                            const isActive = activeCohort === c && viewMode === 'dashboard';
                            return (
                                <button
                                    key={c}
                                    onClick={() => onCohortChange(c)}
                                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-[13px] font-medium rounded-lg transition-all duration-200 group relative ${
                                        isActive
                                            ? 'bg-indigo-500/10 text-indigo-300'
                                            : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                                    }`}
                                >
                                    {/* Active indicator bar */}
                                    {isActive && (
                                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-indigo-500 rounded-r-full" />
                                    )}
                                    <span className={`transition-colors ${isActive ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-400'}`}>
                                        {cohortIcons[c]}
                                    </span>
                                    <span>{c === 'Historic' ? 'Historic Placement' : `${c} Placement`}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Divider */}
                <div className="h-px bg-gradient-to-r from-transparent via-slate-800 to-transparent mb-6" />

                {/* Analysis Section */}
                <div>
                    <div className="px-3 mb-2.5 flex items-center gap-2">
                        <TrendingUp size={11} className="text-slate-600" />
                        <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-[0.15em]">
                            Analysis
                        </span>
                    </div>
                    <button
                        onClick={() => onViewModeChange('comparison')}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 text-[13px] font-medium rounded-lg transition-all duration-200 group relative ${
                            viewMode === 'comparison'
                                ? 'bg-indigo-500/10 text-indigo-300'
                                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                        }`}
                    >
                        {/* Active indicator bar */}
                        {viewMode === 'comparison' && (
                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-indigo-500 rounded-r-full" />
                        )}
                        <span className={`transition-colors ${viewMode === 'comparison' ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-400'}`}>
                            <TrendingUp size={16} />
                        </span>
                        <span>Comparison Tool</span>
                    </button>
                </div>
            </nav>

            {/* Feedback Button - Refined */}
            <div className="p-4 border-t border-slate-800/30">
                <button
                    onClick={onFeedbackOpen}
                    className="w-full flex items-center justify-center gap-2 bg-slate-800/40 hover:bg-slate-800/70 text-slate-400 hover:text-slate-200 py-2.5 rounded-lg text-[13px] font-medium transition-all border border-slate-700/30 hover:border-slate-600/50"
                >
                    <MessageSquarePlus size={14} strokeWidth={2} />
                    <span>Send Feedback</span>
                </button>
            </div>
        </aside>
    );
};
