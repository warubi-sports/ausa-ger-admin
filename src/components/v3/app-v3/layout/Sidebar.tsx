/**
 * Sidebar - FM-Style Navigation
 *
 * Football Manager-inspired navigation with pink accents,
 * deep navy backgrounds, and clean typography.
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

    // FM-style accent colors - pink primary
    const accentClasses = {
        indigo: {
            activeBg: 'from-[var(--fm-pink)]/[0.12] to-[var(--fm-pink)]/[0.02]',
            activeText: 'text-[var(--fm-pink)]',
            activeBorder: 'border-[var(--fm-pink)]/25',
            activeGlow: 'shadow-[var(--fm-pink)]/15',
        },
        emerald: {
            activeBg: 'from-[var(--fm-cyan)]/[0.12] to-[var(--fm-cyan)]/[0.02]',
            activeText: 'text-[var(--fm-cyan)]',
            activeBorder: 'border-[var(--fm-cyan)]/25',
            activeGlow: 'shadow-[var(--fm-cyan)]/15',
        },
        amber: {
            activeBg: 'from-amber-500/[0.12] to-amber-500/[0.02]',
            activeText: 'text-amber-400',
            activeBorder: 'border-amber-500/25',
            activeGlow: 'shadow-amber-500/15',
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
        <aside className="w-[240px] flex flex-col shrink-0 relative overflow-hidden">
            {/* FM-style deep background */}
            <div className="absolute inset-0 bg-[var(--fm-bg-primary)]" />

            {/* FM gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-[var(--fm-bg-secondary)] via-transparent to-transparent opacity-60" />

            {/* FM pink ambient glow - top */}
            <div className="absolute -top-20 -left-20 w-40 h-40 bg-[var(--fm-pink)]/[0.04] rounded-full blur-3xl" />

            {/* Right border - FM style */}
            <div className="absolute inset-y-0 right-0 w-px bg-[var(--fm-border)]" />

            {/* ===== Logo Section ===== */}
            <div className="relative px-4 pt-5 pb-4">
                <div className="flex items-center gap-3">
                    {/* FM-style Logo Mark */}
                    <div className="relative">
                        {/* Glow */}
                        <div className="absolute -inset-2 bg-[var(--fm-pink)]/20 rounded-xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />

                        {/* Logo */}
                        <div className="
                            relative w-9 h-9 rounded-lg
                            bg-gradient-to-br from-[var(--fm-pink)] to-[#c2185b]
                            flex items-center justify-center
                            shadow-lg shadow-[var(--fm-pink)]/25
                            ring-1 ring-inset ring-white/10
                        ">
                            <span className="text-white text-sm font-bold tracking-tight">A</span>

                            {/* Inner shine */}
                            <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-white/15 via-transparent to-transparent" />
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
                        label="Historic Placement"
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
                        px-4 py-2 rounded-lg
                        text-[11px] font-medium uppercase tracking-wide
                        bg-[var(--fm-bg-secondary)]
                        border border-[var(--fm-border)]
                        text-slate-500
                        hover:text-slate-200 hover:border-[var(--fm-pink)]/30
                        hover:shadow-lg hover:shadow-[var(--fm-pink)]/5
                        transition-all duration-200
                        overflow-hidden
                    "
                >
                    {/* FM hover gradient */}
                    <div className="absolute inset-0 bg-gradient-to-r from-[var(--fm-pink)]/0 via-[var(--fm-pink)]/5 to-[var(--fm-pink)]/0 opacity-0 group-hover:opacity-100 transition-opacity" />

                    <MessageCircle size={13} className="relative z-10 group-hover:text-[var(--fm-pink)] transition-colors" />
                    <span className="relative z-10">Feedback</span>
                </button>
            </div>
        </aside>
    );
};
