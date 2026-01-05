/**
 * FMPanel - Football Manager Style Panel Container
 *
 * Layered depth with inner shadows, dark headers, and FM aesthetic.
 * Use this as the base container for all drawer sections.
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
    <div className={`
        rounded-lg overflow-hidden
        bg-gradient-to-b from-[#16162e] to-[#121226]
        border border-[var(--fm-border)]
        shadow-[0_4px_20px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.03)]
        ${noPadding ? '' : 'space-xl'}
        ${className}
    `}>
        {children}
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
    <div className={`
        rounded-lg overflow-hidden
        bg-gradient-to-b from-[#16162e] to-[#121226]
        border border-[var(--fm-border)]
        shadow-[0_4px_20px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.03)]
        ${className}
    `}>
        {/* Dark header */}
        <div className="
            space-x-xl space-y-lg
            bg-[#0a0a14]
            border-b border-[var(--fm-border)]
            flex items-center justify-between
        ">
            <div className="flex items-center gap-sm">
                {icon && <span className="text-slate-500">{icon}</span>}
                <h3 className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                    {title}
                </h3>
                {badge && (
                    <span className="text-[9px] font-medium text-slate-600 bg-slate-800/50 px-3 py-1 rounded">
                        {badge}
                    </span>
                )}
            </div>
            {action}
        </div>

        {/* Content */}
        <div className="space-xl">
            {children}
        </div>
    </div>
);

/**
 * FM Section Divider
 */
export const FMDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
    <div className={`
        h-px w-full
        bg-gradient-to-r from-transparent via-[var(--fm-border)] to-transparent
        ${className}
    `} />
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
    <div className="flex items-center justify-between mb-xl">
        <div className="flex items-center gap-sm">
            {icon && <span className="text-[var(--fm-pink)]">{icon}</span>}
            <h3 className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                {title}
            </h3>
            {subtitle && (
                <span className="text-[9px] font-medium text-slate-600 bg-[var(--fm-bg-tertiary)] px-3 py-1 rounded">
                    {subtitle}
                </span>
            )}
            {timestamp && (
                <span className="text-[9px] text-slate-600">
                    {timestamp}
                </span>
            )}
        </div>
        {action}
    </div>
);

/**
 * FM Stat Block - For key-value displays
 */
interface FMStatBlockProps {
    label: string;
    value: string | number;
    accent?: 'cyan' | 'pink' | 'green' | 'default';
    size?: 'sm' | 'md' | 'lg';
}

export const FMStatBlock: React.FC<FMStatBlockProps> = ({
    label,
    value,
    accent = 'default',
}) => {
    const accentClass = accent === 'cyan' ? 'accent-cyan' : accent === 'pink' ? 'accent-pink' : '';

    return (
        <div className="fm-stat-block">
            <div className="fm-stat-block-label">{label}</div>
            <div className={`fm-stat-block-value ${accentClass}`} title={String(value || '—')}>
                {value || '—'}
            </div>
        </div>
    );
};
