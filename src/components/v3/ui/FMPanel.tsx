/**
 * FMPanel - Football Manager Style Panel Components
 *
 * Uses drawer__* CSS classes for consistent spacing.
 * All styling via CSS variables - no inline Tailwind spacing.
 */

import React from 'react';

interface FMPanelProps {
    children: React.ReactNode;
    className?: string;
    noPadding?: boolean;
}

/**
 * Base panel with FM depth styling
 */
export const FMPanel: React.FC<FMPanelProps> = ({
    children,
    className = '',
    noPadding = false,
}) => (
    <div className={`drawer__card ${className}`}>
        {noPadding ? children : <div className="drawer__card-body">{children}</div>}
    </div>
);

/**
 * Panel with dark header bar
 */
interface FMPanelWithHeaderProps {
    title: string;
    icon?: React.ReactNode;
    badge?: string;
    action?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}

export const FMPanelWithHeader: React.FC<FMPanelWithHeaderProps> = ({
    title,
    icon,
    badge,
    action,
    children,
    className = '',
}) => (
    <div className={`drawer__card ${className}`}>
        {/* Dark header */}
        <div className="drawer__card-header">
            <div className="drawer__card-title">
                {icon && <span className="drawer__section-title">{icon}</span>}
                <h3 className="drawer__section-title">{title}</h3>
                {badge && (
                    <span className="drawer__badge">{badge}</span>
                )}
            </div>
            {action}
        </div>

        {/* Content */}
        <div className="drawer__card-body">
            {children}
        </div>
    </div>
);

/**
 * FM Section Divider
 */
export const FMDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
    <div className={`drawer__divider ${className}`} />
);

/**
 * FM Section Header (standalone)
 */
interface FMSectionHeaderProps {
    icon?: React.ReactNode;
    title: string;
    subtitle?: string;
    timestamp?: string;
    action?: React.ReactNode;
}

export const FMSectionHeader: React.FC<FMSectionHeaderProps> = ({
    icon,
    title,
    subtitle,
    timestamp,
    action,
}) => (
    <div className="drawer__section-header">
        <div className="drawer__section-title">
            {icon}
            <span>{title}</span>
            {subtitle && <span className="drawer__badge">{subtitle}</span>}
            {timestamp && <span className="drawer__score-bar-sublabel">{timestamp}</span>}
        </div>
        {action}
    </div>
);

/**
 * FM Stat Block - For key-value displays
 * Uses drawer__stat CSS classes
 */
interface FMStatBlockProps {
    label: string;
    value: string | number;
    accent?: 'cyan' | 'pink' | 'green' | 'yellow' | 'default';
}

export const FMStatBlock: React.FC<FMStatBlockProps> = ({
    label,
    value,
    accent = 'default',
}) => {
    const accentClass = accent !== 'default' ? `drawer__stat-value--${accent}` : '';

    return (
        <div className="drawer__stat">
            <div className="drawer__stat-label">{label}</div>
            <div className={`drawer__stat-value ${accentClass}`} title={String(value || '—')}>
                {value || '—'}
            </div>
        </div>
    );
};
