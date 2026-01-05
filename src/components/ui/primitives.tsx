/**
 * UI Primitives - World-class consistent components
 *
 * These primitives enforce the design system.
 * Use these instead of raw divs with Tailwind.
 */

import React from 'react';

// ===========================================
// LAYOUT PRIMITIVES
// ===========================================

interface StackProps {
  children: React.ReactNode;
  gap?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const gapMap = {
  xs: 'gap-xs',   // 4px - uses CSS variable
  sm: 'gap-sm',   // 8px - uses CSS variable
  md: 'gap-md',   // 12px - uses CSS variable
  lg: 'gap-lg',   // 16px - uses CSS variable
  xl: 'gap-xl',   // 24px - uses CSS variable
};

/** Vertical stack with consistent gap */
export const Stack: React.FC<StackProps> = ({ children, gap = 'md', className = '' }) => (
  <div className={`flex flex-col ${gapMap[gap]} ${className}`}>
    {children}
  </div>
);

/** Horizontal row with consistent gap */
export const Row: React.FC<StackProps & { align?: 'start' | 'center' | 'end' }> = ({
  children,
  gap = 'md',
  align = 'center',
  className = ''
}) => {
  const alignMap = { start: 'items-start', center: 'items-center', end: 'items-end' };
  return (
    <div className={`flex ${alignMap[align]} ${gapMap[gap]} ${className}`}>
      {children}
    </div>
  );
};

/** Space-between row */
export const Between: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = ''
}) => (
  <div className={`flex items-center justify-between gap-4 ${className}`}>
    {children}
  </div>
);

// ===========================================
// CONTAINER PRIMITIVES
// ===========================================

interface ContainerProps {
  children: React.ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  className?: string;
}

const paddingMap = {
  none: '',
  sm: 'space-md',    // 12px - uses CSS variable
  md: 'space-lg',    // 16px - uses CSS variable
  lg: 'space-xl',    // 24px - uses CSS variable
};

/** Panel - main content container */
export const Panel: React.FC<ContainerProps> = ({ children, padding = 'lg', className = '' }) => (
  <div className={`
    bg-gradient-to-b from-[var(--fm-bg-secondary)] to-[var(--fm-bg-primary)]
    border border-[var(--fm-border)]
    rounded-lg
    shadow-[var(--fm-shadow-panel)]
    overflow-hidden
    ${paddingMap[padding]}
    ${className}
  `}>
    {children}
  </div>
);

/** Card - smaller container inside panels */
export const Card: React.FC<ContainerProps> = ({ children, padding = 'md', className = '' }) => (
  <div className={`
    bg-[var(--fm-bg-tertiary)]
    border border-[var(--fm-border)]
    rounded-md
    ${paddingMap[padding]}
    ${className}
  `}>
    {children}
  </div>
);

/** Toolbar - header/action bar */
export const Toolbar: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = ''
}) => (
  <div className={`
    flex items-center gap-3
    px-6 py-4
    bg-[var(--fm-bg-header)]
    border-b border-[var(--fm-border)]
    ${className}
  `}>
    {children}
  </div>
);

// ===========================================
// TYPOGRAPHY PRIMITIVES
// ===========================================

interface TextProps {
  children: React.ReactNode;
  className?: string;
}

/** Section label - uppercase, small, muted */
export const Label: React.FC<TextProps> = ({ children, className = '' }) => (
  <span className={`text-[10px] font-bold uppercase tracking-widest text-slate-400 ${className}`}>
    {children}
  </span>
);

/** Body text */
export const Text: React.FC<TextProps & { size?: 'sm' | 'base'; muted?: boolean }> = ({
  children,
  size = 'sm',
  muted = false,
  className = ''
}) => (
  <p className={`
    ${size === 'sm' ? 'text-sm' : 'text-base'}
    ${muted ? 'text-slate-500' : 'text-slate-300'}
    ${className}
  `}>
    {children}
  </p>
);

/** Value display - bold, white */
export const Value: React.FC<TextProps & { size?: 'sm' | 'lg' | 'xl' }> = ({
  children,
  size = 'sm',
  className = ''
}) => {
  const sizeMap = { sm: 'text-sm', lg: 'text-lg', xl: 'text-2xl' };
  return (
    <span className={`font-bold text-white ${sizeMap[size]} ${className}`}>
      {children}
    </span>
  );
};

// ===========================================
// SECTION PRIMITIVES
// ===========================================

interface SectionProps {
  title: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}

/** Section with header */
export const Section: React.FC<SectionProps> = ({ title, icon, action, children }) => (
  <section>
    <Between className="mb-4">
      <Row gap="sm">
        {icon && <span className="text-[var(--fm-pink)]">{icon}</span>}
        <Label>{title}</Label>
      </Row>
      {action}
    </Between>
    {children}
  </section>
);

// ===========================================
// GRID PRIMITIVES
// ===========================================

interface GridProps {
  children: React.ReactNode;
  cols?: 2 | 3 | 4;
  gap?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Grid: React.FC<GridProps> = ({ children, cols = 2, gap = 'md', className = '' }) => {
  const colsMap = {
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4',
  };
  const gapMapGrid = {
    sm: 'gap-sm',   // 8px - uses CSS variable
    md: 'gap-lg',   // 16px - uses CSS variable
    lg: 'gap-xl',   // 24px - uses CSS variable
  };
  return (
    <div className={`grid ${colsMap[cols]} ${gapMapGrid[gap]} ${className}`}>
      {children}
    </div>
  );
};

// ===========================================
// FORM PRIMITIVES
// ===========================================

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input: React.FC<InputProps> = ({ error, className = '', ...props }) => (
  <input
    className={`
      w-full input-space
      bg-[var(--fm-bg-tertiary)]
      border ${error ? 'border-red-500/50' : 'border-[var(--fm-border)]'}
      rounded-md
      text-[var(--fm-text-primary)] text-sm
      placeholder:text-slate-600
      focus:outline-none focus:border-[var(--fm-pink)]/50
      transition-colors
      ${className}
    `}
    {...props}
  />
);

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...props
}) => {
  const variants = {
    primary: 'bg-[var(--fm-pink)] text-white hover:bg-[var(--fm-pink-hover)]',
    secondary: 'bg-[var(--fm-bg-tertiary)] text-slate-300 border border-[var(--fm-border)] hover:bg-[var(--fm-bg-secondary)]',
    ghost: 'text-slate-400 hover:text-white hover:bg-white/5',
  };
  const sizes = {
    sm: 'btn-space-md text-xs gap-sm',   // 8px 12px - comfortable compact
    md: 'btn-space-lg text-sm gap-sm',   // 8px 16px - spacious default
  };

  return (
    <button
      className={`
        inline-flex items-center justify-center
        font-medium rounded-md
        transition-all
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]}
        ${sizes[size]}
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
};

// ===========================================
// DIVIDER
// ===========================================

export const Divider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`h-px bg-[var(--fm-border)] ${className}`} />
);

export const DividerVertical: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`w-px h-5 bg-[var(--fm-border)] ${className}`} />
);

// ===========================================
// STAT BLOCK
// ===========================================

interface StatBlockProps {
  label: string;
  value: React.ReactNode;
  accent?: 'default' | 'pink' | 'cyan';
}

export const StatBlock: React.FC<StatBlockProps> = ({ label, value, accent = 'default' }) => {
  const accentColors = {
    default: 'text-white',
    pink: 'text-[var(--fm-pink)]',
    cyan: 'text-[var(--fm-cyan)]',
  };

  return (
    <div className="bg-[var(--fm-bg-header)] border border-[var(--fm-border)] rounded space-md">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
        {label}
      </div>
      <div className={`text-sm font-bold ${accentColors[accent]} truncate`} title={String(value)}>
        {value || '—'}
      </div>
    </div>
  );
};
