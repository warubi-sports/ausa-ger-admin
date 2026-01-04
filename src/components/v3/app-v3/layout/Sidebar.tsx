/**
 * Sidebar - Premium navigation sidebar
 *
 * Design inspired by Linear, Raycast, and Vercel
 * Features: Glassmorphism, micro-animations, sophisticated active states
 */

import React from 'react';
import { MessageSquarePlus, TrendingUp, Calendar, Clock, Sparkles } from 'lucide-react';
import { Cohort } from '../../types';

interface SidebarProps {
    activeCohort: Cohort;
    viewMode: 'dashboard' | 'comparison';
    onCohortChange: (cohort: Cohort) => void;
    onViewModeChange: (mode: 'dashboard' | 'comparison') => void;
    onFeedbackOpen: () => void;
}

// Navigation item component for consistent styling
const NavItem: React.FC<{
    icon: React.ReactNode;
    label: string;
    isActive: boolean;
    onClick: () => void;
    badge?: string;
}> = ({ icon, label, isActive, onClick, badge }) => (
    <button
        onClick={onClick}
        className={`
            group relative w-full flex items-center gap-3 px-3 py-2 rounded-lg
            text-[13px] font-medium transition-all duration-200 ease-out
            ${isActive
                ? 'text-white'
                : 'text-slate-400 hover:text-slate-200'
            }
        `}
    >
        {/* Active background with glow */}
        {isActive && (
            <>
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/20 via-indigo-500/10 to-transparent rounded-lg" />
                <div className="absolute inset-0 bg-indigo-500/5 rounded-lg backdrop-blur-sm" />
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-indigo-400 rounded-r-full shadow-[0_0_8px_rgba(129,140,248,0.5)]" />
            </>
        )}

        {/* Hover background */}
        <div className={`
            absolute inset-0 rounded-lg transition-opacity duration-200
            bg-white/[0.03] opacity-0 group-hover:opacity-100
            ${isActive ? 'opacity-0 group-hover:opacity-0' : ''}
        `} />

        {/* Icon */}
        <span className={`
            relative z-10 transition-all duration-200
            ${isActive
                ? 'text-indigo-400'
                : 'text-slate-500 group-hover:text-slate-400 group-hover:scale-110'
            }
        `}>
            {icon}
        </span>

        {/* Label */}
        <span className="relative z-10 flex-1 text-left">{label}</span>

        {/* Optional badge */}
        {badge && (
            <span className={`
                relative z-10 px-1.5 py-0.5 text-[10px] font-semibold rounded
                ${isActive
                    ? 'bg-indigo-500/30 text-indigo-300'
                    : 'bg-slate-700/50 text-slate-500'
                }
            `}>
                {badge}
            </span>
        )}
    </button>
);

// Section header component
const SectionHeader: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="px-3 mb-1.5 mt-6 first:mt-0">
        <span className="text-[10px] font-semibold text-slate-600 uppercase tracking-[0.12em]">
            {children}
        </span>
    </div>
);

export const Sidebar: React.FC<SidebarProps> = ({
    activeCohort,
    viewMode,
    onCohortChange,
    onViewModeChange,
    onFeedbackOpen,
}) => {
    return (
        <aside className="w-[260px] flex flex-col shrink-0 relative">
            {/* Layered background for depth */}
            <div className="absolute inset-0 bg-[#0a0a0f]" />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-900/50 via-transparent to-slate-900/30" />
            <div className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-slate-700/0 via-slate-700/50 to-slate-700/0" />

            {/* Subtle noise texture overlay */}
            <div
                className="absolute inset-0 opacity-[0.015] pointer-events-none"
                style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
                }}
            />

            {/* Logo Section */}
            <div className="relative h-16 px-5 flex items-center">
                <div className="flex items-center gap-3">
                    {/* Logo Mark - Glassmorphic */}
                    <div className="relative group">
                        <div className="
                            w-9 h-9 rounded-[10px] flex items-center justify-center
                            bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600
                            shadow-lg shadow-indigo-500/25
                            ring-1 ring-white/20 ring-inset
                            transition-transform duration-300 group-hover:scale-105
                        ">
                            <span className="text-white text-sm font-bold">A</span>
                        </div>
                        {/* Glow effect */}
                        <div className="absolute -inset-1 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl blur-xl opacity-20 group-hover:opacity-30 transition-opacity" />
                    </div>

                    {/* Brand */}
                    <div className="flex flex-col">
                        <span className="text-[14px] font-semibold text-white tracking-[-0.01em]">
                            Athletes USA
                        </span>
                        <span className="text-[10px] text-slate-500 font-medium tracking-wide">
                            Scout Dashboard
                        </span>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="relative flex-1 px-3 py-2 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700/50 scrollbar-track-transparent">
                {/* Cohorts */}
                <SectionHeader>Cohorts</SectionHeader>
                <div className="space-y-0.5">
                    <NavItem
                        icon={<Calendar size={16} strokeWidth={1.75} />}
                        label="2026 Placement"
                        isActive={activeCohort === '2026' && viewMode === 'dashboard'}
                        onClick={() => onCohortChange('2026')}
                        badge="NEW"
                    />
                    <NavItem
                        icon={<Calendar size={16} strokeWidth={1.75} />}
                        label="2025 Placement"
                        isActive={activeCohort === '2025' && viewMode === 'dashboard'}
                        onClick={() => onCohortChange('2025')}
                    />
                    <NavItem
                        icon={<Clock size={16} strokeWidth={1.75} />}
                        label="Historic"
                        isActive={activeCohort === 'Historic' && viewMode === 'dashboard'}
                        onClick={() => onCohortChange('Historic')}
                    />
                </div>

                {/* Analysis */}
                <SectionHeader>Analysis</SectionHeader>
                <div className="space-y-0.5">
                    <NavItem
                        icon={<TrendingUp size={16} strokeWidth={1.75} />}
                        label="Comparison Tool"
                        isActive={viewMode === 'comparison'}
                        onClick={() => onViewModeChange('comparison')}
                    />
                </div>
            </nav>

            {/* Footer */}
            <div className="relative p-3">
                {/* Top border with gradient */}
                <div className="absolute top-0 left-3 right-3 h-px bg-gradient-to-r from-transparent via-slate-700/50 to-transparent" />

                <button
                    onClick={onFeedbackOpen}
                    className="
                        w-full flex items-center justify-center gap-2
                        px-3 py-2 rounded-lg
                        text-[12px] font-medium text-slate-400
                        bg-white/[0.02] hover:bg-white/[0.05]
                        border border-slate-700/30 hover:border-slate-600/50
                        transition-all duration-200
                        group
                    "
                >
                    <Sparkles size={13} className="text-slate-500 group-hover:text-indigo-400 transition-colors" />
                    <span className="group-hover:text-slate-300 transition-colors">Send Feedback</span>
                </button>
            </div>
        </aside>
    );
};
