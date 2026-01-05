/**
 * AUSA Design System - Single Source of Truth
 *
 * ALL UI components should import spacing/sizing from here.
 * Never use raw Tailwind spacing - always use these tokens.
 */

// ===========================================
// SPACING SCALE
// ===========================================
export const SPACING = {
  /** 4px - Icon gaps, tight padding */
  xs: 'space-1',      // p-1, gap-1, m-1
  /** 8px - Button gaps, compact elements */
  sm: 'space-2',      // p-2, gap-2, m-2
  /** 12px - Form elements, list items */
  md: 'space-3',      // p-3, gap-3, m-3
  /** 16px - Card padding, comfortable gaps */
  lg: 'space-4',      // p-4, gap-4, m-4
  /** 24px - Panel padding, section gaps */
  xl: 'space-6',      // p-6, gap-6, m-6
  /** 32px - Page margins, major sections */
  '2xl': 'space-8',   // p-8, gap-8, m-8
  /** 48px - Hero sections, dramatic spacing */
  '3xl': 'space-12',  // p-12, gap-12, m-12
} as const;

// Tailwind class mappings
export const spacing = {
  xs: { p: 'p-1', px: 'px-1', py: 'py-1', m: 'm-1', gap: 'gap-1' },
  sm: { p: 'p-2', px: 'px-2', py: 'py-2', m: 'm-2', gap: 'gap-2' },
  md: { p: 'p-3', px: 'px-3', py: 'py-3', m: 'm-3', gap: 'gap-3' },
  lg: { p: 'p-4', px: 'px-4', py: 'py-4', m: 'm-4', gap: 'gap-4' },
  xl: { p: 'p-6', px: 'px-6', py: 'py-6', m: 'm-6', gap: 'gap-6' },
  '2xl': { p: 'p-8', px: 'px-8', py: 'py-8', m: 'm-8', gap: 'gap-8' },
  '3xl': { p: 'p-12', px: 'px-12', py: 'py-12', m: 'm-12', gap: 'gap-12' },
} as const;

// ===========================================
// COMPONENT PRESETS - Use these in components
// ===========================================
export const COMPONENT_STYLES = {
  // Panels & Cards
  panel: {
    padding: 'p-6',           // 24px
    gap: 'gap-6',             // 24px between children
    radius: 'rounded-lg',     // 8px
  },

  // Toolbars & Headers
  toolbar: {
    padding: 'px-6 py-4',     // 24px horizontal, 16px vertical
    gap: 'gap-3',             // 12px between items
  },

  // Cards inside panels
  card: {
    padding: 'p-4',           // 16px
    gap: 'gap-3',             // 12px between children
    radius: 'rounded-md',     // 6px
  },

  // Form inputs
  input: {
    padding: 'px-4 py-3',     // 16px horizontal, 12px vertical
    radius: 'rounded-md',
  },

  // Buttons
  button: {
    padding: 'px-4 py-2',     // 16px horizontal, 8px vertical
    gap: 'gap-2',             // 8px between icon and text
    radius: 'rounded-md',
  },

  // Small buttons
  buttonSm: {
    padding: 'px-3 py-1.5',   // 12px horizontal, 6px vertical
    gap: 'gap-1.5',           // 6px
    radius: 'rounded',
  },

  // Inline elements (badges, tags)
  badge: {
    padding: 'px-2 py-0.5',   // 8px horizontal, 2px vertical
    gap: 'gap-1',             // 4px
    radius: 'rounded',
  },

  // Stat blocks
  stat: {
    padding: 'p-3',           // 12px
    gap: 'gap-1',             // 4px between label and value
    radius: 'rounded',
  },

  // Section headers
  sectionHeader: {
    marginBottom: 'mb-4',     // 16px below header
    gap: 'gap-2',             // 8px between icon and title
  },

  // Grids
  grid: {
    gap: 'gap-4',             // 16px between grid items
  },
  gridCompact: {
    gap: 'gap-3',             // 12px
  },
  gridSpaciou: {
    gap: 'gap-6',             // 24px
  },
} as const;

// ===========================================
// CSS CLASS BUILDERS
// ===========================================

/** Build panel classes */
export function panelClasses(options?: { noPadding?: boolean }) {
  const base = 'bg-gradient-to-b from-[var(--fm-bg-secondary)] to-[var(--fm-bg-primary)] border border-[var(--fm-border)] rounded-lg shadow-[var(--fm-shadow-panel)] overflow-hidden';
  return options?.noPadding ? base : `${base} p-6`;
}

/** Build toolbar classes */
export function toolbarClasses() {
  return 'flex items-center gap-3 px-6 py-4 bg-[var(--fm-bg-header)] border-b border-[var(--fm-border)]';
}

/** Build card header classes */
export function cardHeaderClasses() {
  return 'flex items-center justify-between gap-2 px-6 py-4 bg-[var(--fm-bg-header)] border-b border-[var(--fm-border)]';
}

/** Build input classes */
export function inputClasses(options?: { error?: boolean }) {
  const base = 'w-full px-4 py-3 bg-[var(--fm-bg-tertiary)] border border-[var(--fm-border)] rounded-md text-[var(--fm-text-primary)] text-sm placeholder:text-slate-600 focus:outline-none focus:border-[var(--fm-pink)]/50 transition-colors';
  return options?.error ? `${base} border-red-500/50` : base;
}

/** Build button classes */
export function buttonClasses(variant: 'primary' | 'secondary' | 'ghost' = 'secondary') {
  const base = 'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md font-medium text-sm transition-all';

  switch (variant) {
    case 'primary':
      return `${base} bg-[var(--fm-pink)] text-white hover:bg-[var(--fm-pink-hover)]`;
    case 'ghost':
      return `${base} text-slate-400 hover:text-white hover:bg-white/5`;
    default:
      return `${base} bg-[var(--fm-bg-tertiary)] text-slate-300 border border-[var(--fm-border)] hover:bg-[var(--fm-bg-secondary)]`;
  }
}

/** Build section with consistent spacing */
export function sectionClasses() {
  return 'space-y-4';
}

// ===========================================
// LAYOUT PRIMITIVES
// ===========================================
export const LAYOUT = {
  // Content containers
  container: 'p-6 flex flex-col gap-6',
  containerCompact: 'p-4 flex flex-col gap-4',

  // Stacks (vertical)
  stack: 'flex flex-col gap-4',
  stackTight: 'flex flex-col gap-2',
  stackLoose: 'flex flex-col gap-6',

  // Rows (horizontal)
  row: 'flex items-center gap-3',
  rowTight: 'flex items-center gap-2',
  rowLoose: 'flex items-center gap-4',

  // Grids
  grid2: 'grid grid-cols-2 gap-4',
  grid3: 'grid grid-cols-3 gap-4',
  grid4: 'grid grid-cols-4 gap-3',

  // Between (space-between)
  between: 'flex items-center justify-between gap-4',
} as const;

// ===========================================
// TYPOGRAPHY
// ===========================================
export const TEXT = {
  // Headings
  h1: 'text-2xl font-bold text-white',
  h2: 'text-xl font-bold text-white',
  h3: 'text-base font-semibold text-white',

  // Section labels
  label: 'text-[10px] font-bold uppercase tracking-widest text-slate-400',

  // Body text
  body: 'text-sm text-slate-300',
  bodySmall: 'text-xs text-slate-400',

  // Muted text
  muted: 'text-xs text-slate-500',

  // Values
  value: 'text-sm font-semibold text-white',
  valueLarge: 'text-lg font-bold text-white',
} as const;
