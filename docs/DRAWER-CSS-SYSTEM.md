# Drawer CSS System Documentation

> **Last Updated**: January 2026
> **Purpose**: Unified CSS class system for all drawer/panel components in V3

---

## Overview

The `drawer__*` CSS class system provides consistent spacing, typography, and visual styling across all drawer tabs and widgets. This replaces the older `layout-*` classes that caused inconsistent spacing.

---

## Key Principles

1. **BEM-style naming**: `drawer__element--modifier`
2. **CSS variables for spacing**: `--space-xs`, `--space-sm`, `--space-md`, `--space-lg`, `--space-xl`
3. **FM (Football Manager) color theming**: `--fm-pink`, `--fm-green`, `--fm-cyan`, `--fm-amber`
4. **No inline Tailwind for spacing** in drawer components - use drawer classes instead

---

## Button Classes

### `drawer__btn` (Icon Buttons)
Square icon-only buttons used in headers (Share, Edit, Close).

```css
.drawer__btn {
  width: 36px;
  height: 36px;
  /* For icons only, no text */
}
```

**Usage**: Header action buttons with only an icon inside.

### `drawer__btn-text` (Text Buttons)
Buttons with text and optional icon.

```css
.drawer__btn-text {
  padding: var(--space-md) var(--space-lg);
  /* For text buttons like "Copy", "Cancel" */
}
```

**Usage**: Action buttons with text labels.

### `drawer__btn-primary` (Primary Actions)
Pink/accent colored action buttons.

```css
.drawer__btn-primary {
  background: var(--fm-pink);
  color: white;
  /* For primary actions like "Log Update", "Save" */
}
```

### `drawer__btn-confirm` (Confirm Actions)
Green colored confirmation buttons.

```css
.drawer__btn-confirm {
  background: var(--fm-green);
  color: white;
  /* For "Confirm", "Apply" buttons */
}
```

### `drawer__btn-action` (Small Accented Actions)
Small pink-accented buttons for inline actions like "Regenerate".

```css
.drawer__btn-action {
  background: rgba(236, 72, 153, 0.15);
  color: var(--fm-pink);
  border: 1px solid rgba(236, 72, 153, 0.3);
  font-size: 0.625rem;
  text-transform: uppercase;
  /* For "Regenerate", "Refresh" type buttons */
}
```

---

## Layout Classes

### Tab Content Container
```css
.drawer__tab-content {
  padding: var(--space-xl);
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}
```

### Cards
```css
.drawer__card { /* Card container */ }
.drawer__card-header { /* Card header with border */ }
.drawer__card-body { /* Card content area */ }
.drawer__card-body--border { /* With bottom border */ }
```

### Grids
```css
.drawer__grid { /* Basic grid */ }
.drawer__grid--2 { grid-template-columns: repeat(2, 1fr); }
.drawer__grid--3 { grid-template-columns: repeat(3, 1fr); }
.drawer__grid--4 { grid-template-columns: repeat(4, 1fr); }
```

### Two-Column Layout
```css
.drawer__two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-xl);
}
```

---

## Section Headers

```css
.drawer__section-title {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--fm-text-muted);
}

.drawer__section-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-lg);
}

.drawer__section-hint {
  font-size: 0.6875rem;
  font-style: italic;
  color: var(--fm-text-muted);
}
```

---

## Banners (Status Messages)

```css
.drawer__banner { /* Base banner styling */ }
.drawer__banner--warning { /* Yellow/amber for warnings */ }
.drawer__banner--success { /* Green for success */ }
.drawer__banner--amber { /* Amber for alumni/trophy */ }

.drawer__banner-icon { /* Icon container */ }
.drawer__banner-icon--warning { /* Warning icon color */ }
.drawer__banner-icon--success { /* Success icon color */ }
.drawer__banner-icon--amber { /* Amber icon color */ }

.drawer__banner-content h3 { /* Banner title */ }
.drawer__banner-content p { /* Banner description */ }
```

---

## Form Elements

### Text Areas
```css
.drawer__textarea { /* Standard textarea */ }
.drawer__textarea--short { min-height: 70px; /* Compact textarea */ }
```

### Input Fields
```css
.drawer__field-input { /* Text input styling */ }
.drawer__field-label { /* Input label */ }
```

---

## Eligibility Cards (NCAA Status)

```css
.drawer__eligibility-grid { /* 3-column grid */ }
.drawer__eligibility-card { /* Base card */ }
.drawer__eligibility-card--active { /* Green/qualified */ }
.drawer__eligibility-card--inactive { /* Muted/at-risk */ }
.drawer__eligibility-title { /* D1, D2, NAIA text */ }
.drawer__eligibility-subtitle { /* Qualifier/At Risk text */ }
```

---

## Financial Section

```css
.drawer__financial-card { /* Container with gradient border */ }
.drawer__financial-grid { /* Two-column grid */ }
.drawer__financial-item { /* Individual stat */ }
.drawer__financial-label { /* Stat label */ }
.drawer__financial-value { /* Large number */ }
.drawer__financial-value--green { /* Positive value */ }
.drawer__financial-footer { /* Total row */ }
```

---

## Timeline (Activity History)

```css
.drawer__timeline-container { /* Scrollable container */ }
.drawer__timeline-header { /* History header */ }
.drawer__timeline { /* Timeline with left border */ }
.drawer__timeline-item { /* Individual entry */ }
.drawer__timeline-dot { /* Dot on timeline */ }
.drawer__timeline-dot--update { /* Green for updates */ }
.drawer__timeline-meta { /* Date and type row */ }
.drawer__timeline-content { /* Log message */ }
.drawer__timeline-badges { /* Field change badges */ }
.drawer__timeline-badge { /* Individual badge */ }
.drawer__timeline-empty { /* Empty state */ }
```

---

## Stat Blocks

```css
.drawer__stat-grid { /* 2-column grid */ }
.drawer__stat-block { /* Individual stat */ }
.drawer__stat-block--wide { /* Spans 2 columns */ }
.drawer__stat-label { /* Stat name */ }
.drawer__stat-value { /* Stat number */ }
```

---

## Outreach Tab

```css
.drawer__mode-tabs { /* Email/WhatsApp toggle */ }
.drawer__mode-tab { /* Individual tab */ }
.drawer__mode-tab--email-active { /* Active email */ }
.drawer__mode-tab--whatsapp-active { /* Active WhatsApp */ }

.drawer__tone-tabs { /* Tone selector */ }
.drawer__tone-tab { /* Tone option */ }
.drawer__tone-tab--active { /* Selected tone */ }
```

---

## Common Issues & Fixes

### Issue: Header icons disappeared
**Cause**: Duplicate `.drawer__btn` definition - one for icon buttons, one for text buttons.
**Fix**: Renamed text button class to `.drawer__btn-text`. Icon buttons use `.drawer__btn`.

### Issue: Cramped spacing in sections
**Cause**: Using old `layout-*` classes or inline Tailwind.
**Fix**: Migrate to `drawer__*` classes with proper padding via CSS variables.

### Issue: Inconsistent font sizes
**Cause**: Mixing rem and px values.
**Fix**: Use established font size scale:
- 0.5625rem (9px) - tiny labels
- 0.625rem (10px) - hints, badges
- 0.6875rem (11px) - body text
- 0.75rem (12px) - section titles
- 0.8125rem (13px) - buttons
- 1rem+ - headings

---

## Migration Checklist

When migrating a component to drawer__* classes:

1. [ ] Replace `layout-stack` with `drawer__tab-content`
2. [ ] Replace `layout-card` with `drawer__card`
3. [ ] Replace `layout-section-title` with `drawer__section-title`
4. [ ] Replace `layout-btn` with `drawer__btn-text` (text) or `drawer__btn` (icon)
5. [ ] Replace `layout-input` with `drawer__field-input` or `drawer__textarea`
6. [ ] Replace inline `flex`, `grid` with drawer layout classes
7. [ ] Test build to ensure no style conflicts
8. [ ] Check all breakpoints for responsive behavior

---

## Comparable Alumni Widget

```css
.drawer__comparable { /* Main container with amber accent bar */ }
.drawer__comparable-header { /* Header with icon and title */ }
.drawer__comparable-body { /* Content area */ }
.drawer__comparable-match { /* Flex row: athlete info + score */ }
.drawer__comparable-info { /* Name and meta text */ }
.drawer__comparable-name { /* Athlete name (1rem bold) */ }
.drawer__comparable-meta { /* University • Cohort text */ }
.drawer__comparable-score { /* Score box with percentage */ }
.drawer__comparable-score-value { /* Large 1.5rem percentage */ }
.drawer__comparable-score-label { /* "Match" label */ }
.drawer__comparable-quote { /* Trophy + quote area */ }
.drawer__comparable-trophy { /* Trophy icon styling */ }
.drawer__comparable-footer { /* Action button row */ }
.drawer__comparable-btn { /* Amber "View Full Comparison" button */ }
```

---

## Files Using This System

| File | Status |
|------|--------|
| `AthleteDrawerV2.tsx` | ✅ Uses drawer classes |
| `OverviewTab.tsx` | ✅ Migrated |
| `AcademicTab.tsx` | ✅ Migrated |
| `AthleticTab.tsx` | ✅ Migrated |
| `AdminTab.tsx` | ✅ Migrated |
| `OutreachTab.tsx` | ✅ Migrated |
| `AlumniTab.tsx` | ✅ Migrated |
| `SmartLogWidget.tsx` | ✅ Migrated |
| `ScoreCard.tsx` | ✅ Uses drawer classes |
| `ComparablesWidget.tsx` | ✅ Migrated |

---

## CSS Variables Reference

```css
/* Spacing */
--space-xs: 4px;
--space-sm: 8px;
--space-md: 12px;
--space-lg: 16px;
--space-xl: 24px;
--space-2xl: 32px;
--space-3xl: 48px;

/* Colors */
--fm-pink: #ec4899;
--fm-green: #22c55e;
--fm-cyan: #06b6d4;
--fm-amber: #fbbf24;

/* Backgrounds */
--fm-bg-primary: #0f172a;
--fm-bg-secondary: #1e293b;
--fm-bg-tertiary: #334155;
--fm-bg-header: #1e293b;

/* Text */
--fm-text-primary: #f8fafc;
--fm-text-secondary: #cbd5e1;
--fm-text-muted: #64748b;

/* Borders */
--fm-border: #475569;

/* Radius */
--radius-sm: 4px;
--radius-md: 8px;
--radius-lg: 12px;
```
