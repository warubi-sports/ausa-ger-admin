/**
 * Sidebar - Obsidian Studio Design
 *
 * A refined, editorial dark interface with strategic light accents,
 * sophisticated motion, and premium typographic hierarchy.
 */

import React, { useState } from 'react';
import {
    MessageCircle,
    BarChart3,
    Users2,
    Clock,
    ChevronRight,
    Zap
} from 'lucide-react';
import { Cohort } from '../../types';

interface SidebarProps {
    activeCohort: Cohort;
    viewMode: 'dashboard' | 'comparison';
    onCohortChange: (cohort: Cohort) => void;
    onViewModeChange: (mode: 'dashboard' | 'comparison') => void;
    onFeedbackOpen: () => void;
}

/* ============================================
   NavItem - Refined navigation element
   ============================================ */
interface NavItemProps {
    icon: React.ReactNode;
    label: string;
    sublabel?: string;
    isActive: boolean;
    onClick: () => void;
    accentColor?: string;
}

const NavItem: React.FC<NavItemProps> = ({
    icon,
    label,
    sublabel,
    isActive,
    onClick,
    accentColor = 'indigo'
}) => {
    const [isHovered, setIsHovered] = useState(false);

    const accentClasses = {
        indigo: {
            activeBg: 'from-indigo-500/[0.08] to-indigo-500/[0.02]',
            activeText: 'text-indigo-400',
            activeBorder: 'border-indigo-500/20',
            activeGlow: 'shadow-indigo-500/10',
            indicator: 'bg-indigo-400',
        },
        emerald: {
            activeBg: 'from-emerald-500/[0.08] to-emerald-500/[0.02]',
            activeText: 'text-emerald-400',
            activeBorder: 'border-emerald-500/20',
            activeGlow: 'shadow-emerald-500/10',
            indicator: 'bg-emerald-400',
        },
        amber: {
            activeBg: 'from-amber-500/[0.08] to-amber-500/[0.02]',
            activeText: 'text-amber-400',
            activeBorder: 'border-amber-500/20',
            activeGlow: 'shadow-amber-500/10',
            indicator: 'bg-amber-400',
        },
    }[accentColor] || accentClasses.indigo;

    return (
        <button
            onClick={onClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className="group relative w-full text-left"
        >
            {/* Container */}
            <div className={`
                relative flex items-center gap-3 px-3 py-2.5 rounded-xl
                transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]
                ${isActive
                    ? `bg-gradient-to-r ${accentClasses.activeBg} border ${accentClasses.activeBorder} shadow-lg ${accentClasses.activeGlow}`
                    : 'border border-transparent hover:bg-white/[0.02]'
                }
            `}>
                {/* Active indicator line */}
                <div className={`
                    absolute left-0 top-1/2 -translate-y-1/2 w-[2px] rounded-full
                    transition-all duration-300 ease-out
                    ${isActive
                        ? `h-5 ${accentClasses.indicator} opacity-100`
                        : 'h-0 bg-slate-600 opacity-0'
                    }
                `} />

                {/* Icon container */}
                <div className={`
                    relative flex items-center justify-center w-8 h-8 rounded-lg
                    transition-all duration-300 ease-out
                    ${isActive
                        ? `bg-white/[0.05] ${accentClasses.activeText}`
                        : 'text-slate-500 group-hover:text-slate-300'
                    }
                    ${isHovered && !isActive ? 'scale-105' : ''}
                `}>
                    {icon}
                </div>

                {/* Text content */}
                <div className="flex-1 min-w-0">
                    <div className={`
                        text-[13px] font-medium tracking-[-0.01em]
                        transition-colors duration-200
                        ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}
                    `}>
                        {label}
                    </div>
                    {sublabel && (
                        <div className="text-[10px] text-slate-600 mt-0.5 truncate">
                            {sublabel}
                        </div>
                    )}
                </div>

                {/* Chevron for active */}
                <ChevronRight className={`
                    w-4 h-4 transition-all duration-300
                    ${isActive
                        ? `${accentClasses.activeText} opacity-100 translate-x-0`
                        : 'text-slate-600 opacity-0 -translate-x-2 group-hover:opacity-50 group-hover:translate-x-0'
                    }
                `} />
            </div>
        </button>
    );
};

/* ============================================
   Section Header
   ============================================ */
const SectionHeader: React.FC<{
    children: React.ReactNode;
    icon?: React.ReactNode;
}> = ({ children, icon }) => (
    <div className="flex items-center gap-2 px-3 pt-6 pb-2">
        {icon && <span className="text-slate-700">{icon}</span>}
        <span className="text-[10px] font-semibold text-slate-600 uppercase tracking-[0.15em]">
            {children}
        </span>
        <div className="flex-1 h-px bg-gradient-to-r from-slate-800 to-transparent ml-2" />
    </div>
);

/* ============================================
   Main Sidebar Component
   ============================================ */
export const Sidebar: React.FC<SidebarProps> = ({
    activeCohort,
    viewMode,
    onCohortChange,
    onViewModeChange,
    onFeedbackOpen,
}) => {
    return (
        <aside className="w-[256px] flex flex-col shrink-0 relative overflow-hidden">
            {/* Deep background */}
            <div className="absolute inset-0 bg-[#09090b]" />

            {/* Subtle gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900/40 via-transparent to-indigo-950/20" />

            {/* Ambient glow - top */}
            <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500/[0.03] rounded-full blur-3xl" />

            {/* Right border - refined */}
            <div className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-slate-800/60 to-transparent" />

            {/* ===== Logo Section ===== */}
            <div className="relative px-4 pt-5 pb-4">
                <div className="flex items-center gap-3">
                    {/* Logo Mark */}
                    <div className="relative">
                        {/* Glow */}
                        <div className="absolute -inset-2 bg-indigo-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />

                        {/* Logo */}
                        <div className="
                            relative w-10 h-10 rounded-xl
                            bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600
                            flex items-center justify-center
                            shadow-lg shadow-indigo-500/20
                            ring-1 ring-inset ring-white/10
                        ">
                            <span className="text-white text-base font-bold tracking-tight">A</span>

                            {/* Inner shine */}
                            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/20 via-transparent to-transparent" />
                        </div>
                    </div>

                    {/* Brand text */}
                    <div className="flex flex-col">
                        <span className="text-[15px] font-semibold text-white tracking-[-0.02em]">
                            Athletes USA
                        </span>
                        <span className="text-[10px] text-slate-500 tracking-[0.02em]">
                            Scout Dashboard
                        </span>
                    </div>
                </div>
            </div>

            {/* ===== Navigation ===== */}
            <nav className="relative flex-1 px-2.5 overflow-y-auto">
                {/* Cohorts Section */}
                <SectionHeader icon={<Users2 size={10} />}>
                    Recruitment
                </SectionHeader>

                <div className="space-y-1">
                    <NavItem
                        icon={<Zap size={16} strokeWidth={1.5} />}
                        label="2026 Placement"
                        sublabel="Current cycle"
                        isActive={activeCohort === '2026' && viewMode === 'dashboard'}
                        onClick={() => onCohortChange('2026')}
                        accentColor="indigo"
                    />
                    <NavItem
                        icon={<Users2 size={16} strokeWidth={1.5} />}
                        label="2025 Placement"
                        sublabel="Active athletes"
                        isActive={activeCohort === '2025' && viewMode === 'dashboard'}
                        onClick={() => onCohortChange('2025')}
                        accentColor="emerald"
                    />
                    <NavItem
                        icon={<Clock size={16} strokeWidth={1.5} />}
                        label="Historic"
                        sublabel="Past placements"
                        isActive={activeCohort === 'Historic' && viewMode === 'dashboard'}
                        onClick={() => onCohortChange('Historic')}
                        accentColor="amber"
                    />
                </div>

                {/* Analysis Section */}
                <SectionHeader icon={<BarChart3 size={10} />}>
                    Analysis
                </SectionHeader>

                <div className="space-y-1">
                    <NavItem
                        icon={<BarChart3 size={16} strokeWidth={1.5} />}
                        label="Comparison Tool"
                        sublabel="Compare athletes"
                        isActive={viewMode === 'comparison'}
                        onClick={() => onViewModeChange('comparison')}
                        accentColor="indigo"
                    />
                </div>
            </nav>

            {/* ===== Footer ===== */}
            <div className="relative p-3">
                {/* Top line */}
                <div className="absolute top-0 inset-x-4 h-px bg-gradient-to-r from-transparent via-slate-800/50 to-transparent" />

                <button
                    onClick={onFeedbackOpen}
                    className="
                        group relative w-full flex items-center justify-center gap-2
                        px-4 py-2.5 rounded-xl
                        text-[12px] font-medium
                        bg-gradient-to-r from-slate-800/50 to-slate-800/30
                        border border-slate-700/30
                        text-slate-400
                        hover:text-slate-200 hover:border-slate-600/50
                        hover:shadow-lg hover:shadow-indigo-500/5
                        transition-all duration-300 ease-out
                        overflow-hidden
                    "
                >
                    {/* Hover gradient */}
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/0 via-indigo-500/5 to-indigo-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                    <MessageCircle size={14} className="relative z-10 group-hover:text-indigo-400 transition-colors" />
                    <span className="relative z-10">Send Feedback</span>
                </button>
            </div>
        </aside>
    );
};
