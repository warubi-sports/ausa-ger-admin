/**
 * Sidebar - FM-Style Navigation
 *
 * Uses sidebar__* CSS classes for consistent styling.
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
    Zap,
    AlertCircle,
    Ticket,
    LogOut,
    Loader2
} from 'lucide-react';
import { Cohort } from '../../types';
import { ThemeToggle } from '../../ThemeToggle';
import { useAuth } from '../../../../lib/auth';
import { useTheme } from '../../../../lib/theme';

interface SidebarProps {
    activeCohort: Cohort;
    viewMode: 'dashboard' | 'analytics';
    onCohortChange: (cohort: Cohort) => void;
    onViewModeChange: (mode: 'dashboard' | 'analytics') => void;
    onFeedbackOpen: () => void;
    onTicketPanelOpen: () => void;
}

/* ============================================
   NavItem - Clean navigation element
   ============================================ */
interface NavItemProps {
    icon: React.ReactNode;
    label: string;
    sublabel?: string;
    isActive: boolean;
    onClick: () => void;
    accentColor?: 'pink' | 'cyan' | 'amber';
}

const NavItem: React.FC<NavItemProps> = ({
    icon,
    label,
    sublabel,
    isActive,
    onClick,
    accentColor = 'pink'
}) => {
    // Map accent colors to CSS modifier classes
    const activeClass = isActive
        ? accentColor === 'cyan'
            ? 'sidebar__item--active-cyan'
            : accentColor === 'amber'
                ? 'sidebar__item--active-amber'
                : 'sidebar__item--active'
        : '';

    return (
        <button
            onClick={onClick}
            className={`sidebar__item ${activeClass}`}
        >
            {/* Icon */}
            <div className="sidebar__item-icon">
                {icon}
            </div>

            {/* Text content */}
            <div className="sidebar__item-content">
                <div className="sidebar__item-label">{label}</div>
                {sublabel && (
                    <div className="sidebar__item-sublabel">{sublabel}</div>
                )}
            </div>

            {/* Chevron */}
            <ChevronRight size={16} className="sidebar__item-chevron" />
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
    <div className="sidebar__section">
        {icon && <span className="sidebar__section-icon">{icon}</span>}
        <span className="sidebar__section-title">{children}</span>
        <div className="sidebar__section-line" />
    </div>
);

/* ============================================
   UserMenu - Shows logged-in user info
   ============================================ */
const UserMenu: React.FC = () => {
    const { user, profile, signOut } = useAuth();

    if (!user) return null;

    // Get user's display name from profile or email
    const email = user.email || '';
    const displayName = profile?.full_name || profile?.display_name || email.split('@')[0];

    // Generate initials from name
    const initials = displayName
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

    // Role display
    const roleLabel = profile?.role === 'admin'
        ? 'Admin'
        : profile?.role === 'team_manager'
            ? 'Team Manager'
            : profile?.role === 'viewer'
                ? 'Viewer'
                : 'User';

    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = async () => {
        if (isLoggingOut) return; // Prevent double-clicks
        setIsLoggingOut(true);

        try {
            const { error } = await signOut();
            if (error) {
                console.error('Logout failed:', error);
                // Force logout anyway - clear local state and redirect
                window.location.href = '/';
            }
        } catch (err) {
            console.error('Logout error:', err);
            // Force redirect on any error
            window.location.href = '/';
        }
    };

    return (
        <div className="sidebar__user">
            <div className="sidebar__user-avatar">
                {initials}
            </div>
            <div className="sidebar__user-info">
                <div className="sidebar__user-name">{displayName}</div>
                <div className="sidebar__user-role">{roleLabel}</div>
            </div>
            <button
                onClick={handleLogout}
                className="sidebar__user-logout"
                title="Sign out"
                disabled={isLoggingOut}
            >
                {isLoggingOut ? (
                    <Loader2 size={16} className="animate-spin" />
                ) : (
                    <LogOut size={16} />
                )}
            </button>
        </div>
    );
};

/* ============================================
   Main Sidebar Component
   ============================================ */
export const Sidebar: React.FC<SidebarProps> = ({
    activeCohort,
    viewMode,
    onCohortChange,
    onViewModeChange,
    onFeedbackOpen,
    onTicketPanelOpen,
}) => {
    const { theme } = useTheme();
    const logoSrc = theme === 'light' ? '/logo-ausa-light.png' : '/logo-ausa.png';

    return (
        <aside className="sidebar">
            {/* Background effects */}
            <div className="sidebar__overlay" />
            <div className="sidebar__glow" />

            {/* ===== Logo Section ===== */}
            <div className="sidebar__header">
                <div className="sidebar__logo-container">
                    <img
                        src={logoSrc}
                        alt="Athletes USA"
                        className="sidebar__logo-img"
                    />
                    <span className="sidebar__brand-tagline">Scout Dashboard</span>
                </div>
            </div>

            {/* ===== Navigation ===== */}
            <nav className="sidebar__nav">
                {/* Cohorts Section */}
                <SectionHeader icon={<Users2 size={12} />}>
                    Recruitment
                </SectionHeader>

                <NavItem
                    icon={<Zap size={18} strokeWidth={1.5} />}
                    label="2026 Placement"
                    sublabel="Current cycle"
                    isActive={activeCohort === '2026' && viewMode === 'dashboard'}
                    onClick={() => onCohortChange('2026')}
                    accentColor="pink"
                />
                <NavItem
                    icon={<Users2 size={18} strokeWidth={1.5} />}
                    label="2025 Placement"
                    sublabel="Active athletes"
                    isActive={activeCohort === '2025' && viewMode === 'dashboard'}
                    onClick={() => onCohortChange('2025')}
                    accentColor="cyan"
                />
                <NavItem
                    icon={<Clock size={18} strokeWidth={1.5} />}
                    label="Historic Placement"
                    sublabel="Past placements"
                    isActive={activeCohort === 'Historic' && viewMode === 'dashboard'}
                    onClick={() => onCohortChange('Historic')}
                    accentColor="amber"
                />
                <NavItem
                    icon={<AlertCircle size={18} strokeWidth={1.5} />}
                    label="Unassigned"
                    sublabel="No cohort set"
                    isActive={activeCohort === 'Unassigned' && viewMode === 'dashboard'}
                    onClick={() => onCohortChange('Unassigned')}
                    accentColor="red"
                />

                {/* Analysis Section */}
                <SectionHeader icon={<BarChart3 size={12} />}>
                    Analysis
                </SectionHeader>

                <NavItem
                    icon={<BarChart3 size={18} strokeWidth={1.5} />}
                    label="Placement Analytics"
                    sublabel="Predictions & patterns"
                    isActive={viewMode === 'analytics'}
                    onClick={() => onViewModeChange('analytics')}
                    accentColor="pink"
                />
            </nav>

            {/* ===== Footer ===== */}
            <div className="sidebar__footer">
                <ThemeToggle size="sm" />
                <button
                    onClick={onTicketPanelOpen}
                    className="sidebar__footer-btn"
                >
                    <Ticket size={14} />
                    <span>Tickets</span>
                </button>
                <button
                    onClick={onFeedbackOpen}
                    className="sidebar__footer-btn"
                >
                    <MessageCircle size={14} />
                    <span>Feedback</span>
                </button>
            </div>

            {/* ===== User Menu ===== */}
            <UserMenu />
        </aside>
    );
};
