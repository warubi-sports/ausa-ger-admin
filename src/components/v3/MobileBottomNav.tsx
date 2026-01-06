/**
 * MobileBottomNav - Bottom navigation bar for mobile
 *
 * Replaces sidebar navigation on mobile. Shows cohorts and views.
 * Uses safe-area-inset for iPhone notch support.
 */

import React from 'react';
import { Zap, Users2, Clock, BarChart3, AlertCircle } from 'lucide-react';
import { Cohort } from './types';

interface MobileBottomNavProps {
    activeCohort: Cohort;
    viewMode: 'dashboard' | 'comparison';
    onCohortChange: (cohort: Cohort) => void;
    onViewModeChange: (mode: 'dashboard' | 'comparison') => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
    activeCohort,
    viewMode,
    onCohortChange,
    onViewModeChange,
}) => {
    const navItems = [
        {
            id: '2026',
            label: '2026',
            icon: <Zap size={20} />,
            accent: 'pink',
            onClick: () => onCohortChange('2026'),
        },
        {
            id: '2025',
            label: '2025',
            icon: <Users2 size={20} />,
            accent: 'cyan',
            onClick: () => onCohortChange('2025'),
        },
        {
            id: 'Historic',
            label: 'Historic',
            icon: <Clock size={20} />,
            accent: 'amber',
            onClick: () => onCohortChange('Historic'),
        },
        {
            id: 'comparison',
            label: 'Compare',
            icon: <BarChart3 size={20} />,
            accent: 'pink',
            onClick: () => onViewModeChange('comparison'),
        },
    ];

    return (
        <nav className="mobile-bottom-nav">
            <div className="mobile-bottom-nav__inner">
                {navItems.map((item) => {
                    const isActive = item.id === 'comparison'
                        ? viewMode === 'comparison'
                        : activeCohort === item.id && viewMode === 'dashboard';

                    return (
                        <button
                            key={item.id}
                            onClick={item.onClick}
                            className={`mobile-bottom-nav__item ${
                                isActive ? 'mobile-bottom-nav__item--active' : ''
                            } ${
                                item.accent === 'cyan' ? 'mobile-bottom-nav__item--cyan' : ''
                            } ${
                                item.accent === 'amber' ? 'mobile-bottom-nav__item--amber' : ''
                            }`}
                        >
                            <div className="mobile-bottom-nav__icon">
                                {item.icon}
                            </div>
                            <span>{item.label}</span>
                        </button>
                    );
                })}
            </div>
        </nav>
    );
};
