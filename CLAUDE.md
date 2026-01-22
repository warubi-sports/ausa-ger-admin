@~/.claude/CLAUDE.md

# AI Context - Athletes USA Quick View

> **Read this first!** This document provides complete context for AI assistants working on this project. It explains the architecture, patterns, and common tasks.

---

## Quick Reference

| Item | Value |
|------|-------|
| **Purpose** | Internal admin dashboard for Athletes USA (sports recruitment agency) |
| **Live URL** | https://ausa-ger-admin.vercel.app |
| **Repo** | https://github.com/warubisports2017/ausa-ger-admin |
| **Tech Stack** | React 19 + Vite 7 + Supabase + Vercel |
| **Supabase Project** | `wwomwawpxmkrykybpqok` |

---

## ⚠️ App Versions - READ THIS FIRST

> **IMPORTANT:** This app has multiple UI versions. V3 is now the default!

| Version | Route | Status | Components |
|---------|-------|--------|------------|
| **V3** | `/` | **Default - Active Development** | `v3/AppV3.jsx`, `v3/athlete-drawer/` |
| **V2** | `/v2` | Fallback (stable) | `v2/DetailPanel.jsx`, `v2/AthleteList.jsx` |
| **V1** | `/v1` | Legacy (archived) | `AthleteDetail/`, `DataGrid/` |

### Version Details

**V3 (Default)** - Latest interface ← **Work here!**
- Route: `https://ausa-ger-admin.vercel.app/`
- Components: `src/components/v3/`
- Status: **Active development** - All new features go here
- Features:
  - Premium athlete drawer with scoring algorithm display
  - DataHealthRing (profile completeness visualization)
  - Enhanced tab navigation (Overview, Academics, Placement)
  - AI-powered athlete evaluations
  - Clean Architecture with focused modules

**V2 (Fallback)** - Previous redesign
- Route: `https://ausa-ger-admin.vercel.app/v2`
- Components: `src/components/v2/`
- Status: **Stable fallback** - Use if V3 has issues
- Features: Slide-out DetailPanel, StatusRow, responsive design

**V1 (Legacy)** - Original interface
- Route: `https://ausa-ger-admin.vercel.app/v1`
- Components: `src/components/AthleteDetail/`, `src/components/DataGrid/`
- Status: **Archived** - No maintenance

### When Starting a Session

1. **Default to V3** for all new work
2. **Check `/v2` first** if V3 has issues (stable fallback)
3. **Never mix versions** - Keep V1/V2/V3 components separate

### File Structure

```
src/components/
├── v3/                     # V3 - DEFAULT ← WORK HERE
│   ├── AppV3.jsx           # Main app shell
│   ├── athlete-drawer/     # Athlete detail drawer
│   │   ├── index.tsx       # Main drawer orchestrator
│   │   ├── helpers.ts      # Pure utility functions
│   │   └── ...             # Tab components, modals
│   ├── dataHealthHelpers.tsx
│   └── ...
├── v2/                     # V2 - Stable fallback
│   ├── AppPreview.jsx      # V2 app shell
│   ├── DetailPanel.jsx     # Slide-out detail panel
│   └── ...
├── AthleteDetail/          # V1 - Archived (do not modify)
│   └── ...
├── DataGrid/               # V1 - Archived
│   └── ...
└── ui/                     # Shared components
```

---

## Architecture Overview

The codebase follows **Clean Architecture** principles with single-responsibility modules (max 200 lines each).

```mermaid
graph TB
    subgraph Frontend["Frontend (React + Vite)"]
        App[App.jsx]
        DataGrid[DataGrid/]
        AthleteDetail[AthleteDetail/]
        RosterAI[RosterAI.jsx]
    end

    subgraph Services["Service Layer (lib/)"]
        AthleteService[athleteService]
        VersionService[versionService]
        GeminiClient[geminiClient]
        ScrapeClient[scrapeClient]
    end

    subgraph Queries["Query Layer (lib/)"]
        AthleteQueries[athleteQueries]
        StatsQueries[statsQueries]
        VersionQueries[versionQueries]
    end

    subgraph External["External Services"]
        SupabaseDB[(Supabase DB)]
        Gemini[Gemini API]
        Firecrawl[Firecrawl API]
    end

    App --> DataGrid
    App --> AthleteDetail
    DataGrid --> AthleteQueries
    AthleteDetail --> AthleteService
    AthleteDetail --> GeminiClient
    RosterAI --> GeminiClient
    AthleteQueries --> AthleteService
    AthleteService --> SupabaseDB
    GeminiClient --> Gemini
    ScrapeClient --> Firecrawl
```

---

## File Structure

```
quick-view/
├── src/
│   ├── App.jsx                 # Main app, routing, state management
│   ├── main.jsx                # Entry point
│   ├── index.css               # ALL styles (single file)
│   │
│   ├── lib/                    # Service layer (21 modules, all <200 lines)
│   │   ├── supabaseClient.js   # Supabase client config (36 lines)
│   │   ├── auth.jsx            # AuthContext, useAuth() hook
│   │   │
│   │   │── # Athlete Services
│   │   ├── athleteService.js   # CRUD + validation (177 lines)
│   │   ├── cycleService.js     # Recruiting cycles (55 lines)
│   │   ├── versionService.js   # Change history & snapshots (136 lines)
│   │   │
│   │   │── # AI Services
│   │   ├── geminiClient.js     # Gemini API wrapper (51 lines)
│   │   ├── athleteContext.js   # AI context builder (110 lines)
│   │   ├── promptTemplates.js  # AI prompts (104 lines)
│   │   ├── riskAnalyzer.js     # Risk flag calculations (128 lines)
│   │   ├── rosterAnalyzer.js   # Roster insights (103 lines)
│   │   ├── taskService.js      # AI task CRUD + generation (180 lines)
│   │   ├── scoringService.js   # Athletic/Academic/Profile scoring (~275 lines)
│   │   ├── summaryService.js   # AI quick summary generation (~125 lines)
│   │   │
│   │   │── # Search Services
│   │   ├── smartSearch.js      # Fuse.js fuzzy search (95 lines)
│   │   │
│   │   │── # Scraping Services
│   │   ├── scrapeClient.js     # Firecrawl API client (78 lines)
│   │   ├── statsScraper.js     # Scrape orchestration (42 lines)
│   │   ├── statsSummary.js     # Summary utilities (26 lines)
│   │   │
│   │   │── # TanStack Query Hooks
│   │   ├── queryClient.js      # Query client config (26 lines)
│   │   ├── queryKeys.js        # Cache key definitions (16 lines)
│   │   ├── athleteQueries.js   # Athlete CRUD hooks (155 lines)
│   │   ├── statsQueries.js     # Stats hooks (37 lines)
│   │   ├── versionQueries.js   # Version history hooks (77 lines)
│   │   ├── taskQueries.js      # Task CRUD hooks (85 lines)
│   │   │
│   │   │── # Config
│   │   ├── columnConfig.js     # 105 column definitions (308 lines - data)
│   │   └── exportUtils.js      # Export utilities (287 lines)
│   │
│   └── components/
│       │── # DataGrid (8 modules)
│       ├── DataGrid/
│       │   ├── index.jsx           # Orchestrator (125 lines)
│       │   ├── useDataGrid.js      # State & handlers hook (156 lines)
│       │   ├── useGridKeyboard.js  # Keyboard navigation hook (103 lines)
│       │   ├── GridToolbar.jsx     # View tabs (60 lines)
│       │   ├── ColumnPicker.jsx    # Column visibility (69 lines)
│       │   ├── GridVirtualTable.jsx # Virtual scroll container (79 lines)
│       │   ├── GridHeader.jsx      # Header row (40 lines)
│       │   └── GridRow.jsx         # Row renderer (110 lines)
│       │
│       │── # AthleteDetail (10 modules)
│       ├── AthleteDetail/
│       │   ├── index.jsx           # Orchestrator (160 lines)
│       │   ├── useAthleteProfile.js # State & handlers hook (193 lines)
│       │   ├── AthleteDetailHeader.jsx # Header + tabs (65 lines)
│       │   ├── AIQuickActions.jsx  # AI action buttons (41 lines)
│       │   ├── AISummarySection.jsx # AI overview with scores (~170 lines)
│       │   ├── ProfileSections.jsx # Core form sections (177 lines)
│       │   ├── AcademicSection.jsx # Academics form (107 lines)
│       │   ├── PlacementSections.jsx # Career/media sections (167 lines)
│       │   ├── DetailHelpers.jsx   # Shared helpers (126 lines)
│       │   ├── AIResultModal.jsx   # AI result display (43 lines)
│       │   ├── TasksPanel.jsx      # AI onboarding tasks UI (195 lines)
│       │   └── MobileAthleteDetail.jsx # Full-screen mobile view (~250 lines)
│       │
│       │── # Other Components
│       ├── GridCell.jsx        # Cell renderer
│       ├── Login.jsx           # Auth form
│       ├── ChangeHistory.jsx   # Version history UI
│       ├── QuickAddAthlete.jsx # Add athlete modal
│       ├── BulkExport.jsx      # Multi-athlete export
│       ├── CoachExport.jsx     # PDF export
│       ├── CoachCard.jsx       # Mobile quick-share summary (~280 lines)
│       ├── RosterAI.jsx        # AI chat interface
│       ├── AIEvaluation.jsx    # Per-athlete AI eval
│       ├── StatsImport.jsx     # Stats scraping UI
│       ├── CareerTimeline.jsx  # Career visualization
│       ├── InsightsBar.jsx     # AI insights display
│       ├── SmartFilterBar.jsx  # Division/Budget/Readiness filters
│       ├── ScoreCard.jsx       # Athletic/Academic score display
│       ├── SelectField.jsx     # Dropdown component
│       ├── EditableCell.jsx    # Inline edit wrapper
│       ├── StatusBadge.jsx     # Status display
│       ├── SkeletonRow.jsx     # Loading skeleton
│       └── ui/                 # Shared UI components
│
├── vercel.json                 # Vercel config (SPA routing, CSP)
├── .env.example                # Environment variable template
└── CLAUDE.md                   # This file!
```

---

## Database Schema (Supabase)

### Core Tables

| Table | Purpose | Key Fields |
|-------|---------|------------|
| `athletes` | Main athlete profiles | 105+ columns (see columnConfig.js) |
| `user_profiles` | Auth users with roles | `user_id`, `role`, `email` |
| `change_history` | Field-level audit log | `entity_id`, `field_name`, `old_value`, `new_value` |
| `athlete_versions` | Full snapshots for restore | `athlete_id`, `version_number`, `snapshot` (JSONB) |
| `scrape_logs` | Stats scraping debug history | `athlete_id`, `url`, `status`, `stats_found` |
| `athlete_tasks` | AI-generated onboarding tasks | `athlete_id`, `title`, `status`, `priority`, `category` |
| `athlete_college_urls` | Multiple college URLs per athlete (transfer support) | `athlete_id`, `school_name`, `stats_url`, `division`, `is_current` |
| `college_season_stats` | Normalized college stats (one row per season) | `athlete_id`, `season_year`, `school_name`, `division`, `goals`, `assists` |

### Migrations (in `supabase/migrations/`)

```
002_expand_athlete_fields.sql   # Added ~70 columns
003_scouts_table.sql            # Scout management
004_college_stats.sql           # 5-year college stats columns
005_version_control.sql         # change_history + athlete_versions tables
006_scrape_logs.sql             # Scrape logging + URL columns
007_athlete_tasks.sql           # AI onboarding tasks table
008_athlete_college_urls.sql    # Multiple college URLs for transfers
009_college_season_stats.sql    # Normalized college stats table
010_college_stats_view.sql      # Aggregation view for backward compatibility
```

---

## Authentication & Roles

Uses Supabase Auth with email/password.

| Role | Permissions | UI Access |
|------|-------------|-----------|
| `admin` | Full access, user management | Trash button, Restore versions, all features |
| `team_manager` | View & edit athletes | No Trash, no Restore, no destructive actions |

**Auth files:**
- `src/lib/auth.jsx` - AuthContext provider, exposes `useAuth()` hook
- `src/lib/supabaseClient.js` - Supabase client configuration

### Creating New Users

Use the `create-user` Edge Function (requires service_role key):

```bash
curl -X POST https://wwomwawpxmkrykybpqok.supabase.co/functions/v1/create-user \
  -H "Authorization: Bearer <service_role_key>" \
  -H "Content-Type: application/json" \
  -d '{"email":"new@example.com", "password":"SecurePass123", "role":"team_manager"}'
```

New users are auto-confirmed and get a `user_profiles` entry with the specified role.

### RLS Helper Function

`is_admin_user()` - A `SECURITY DEFINER` function that checks if the current user is an admin. Use this in RLS policies to avoid recursive query issues:

```sql
-- Example RLS policy using the helper
CREATE POLICY "admins_can_do_x" ON some_table
  FOR ALL USING (is_admin_user());
```

### ⚠️ Critical Known Issue

Supabase's `navigator.locks` API can cause `getSession()` to hang indefinitely when stale locks exist from crashed tabs. **We bypass this with a no-op lock**:

```javascript
// src/lib/supabaseClient.js
auth: {
    lockAcquireTimeout: 1000,
    lock: async (name, acquireTimeout, fn) => {
        return await fn()  // No-op - bypasses cross-tab locking
    },
}
```

**DO NOT REMOVE THIS** - it prevents infinite loading on app startup.

---

## Environment Variables

Required in `.env` (local) and Vercel dashboard (production):

```bash
# Required
VITE_SUPABASE_URL=https://wwomwawpxmkrykybpqok.supabase.co
VITE_SUPABASE_ANON_KEY=<supabase-anon-key>

# Optional (features will be disabled if missing)
VITE_GEMINI_API_KEY=<gemini-api-key>      # For RosterAI chat
VITE_FIRECRAWL_API_KEY=<firecrawl-key>    # For stats scraping
```

---

## Code Patterns

### Fetching Athletes (with TanStack Query)

```javascript
import { useAthletes } from '../lib/athleteQueries'

function MyComponent() {
    const { data: athletes, isLoading, error } = useAthletes(filters)
    // Automatic caching, deduplication, background refresh
}
```

### Updating an Athlete

```javascript
import { updateAthlete } from '../lib/athleteService'

// This automatically:
// 1. Updates the record
// 2. Logs changes to change_history
// 3. Creates a version snapshot
await updateAthlete(athleteId, {
    first_name: 'John',
    athletic_score: 8
})
```

### Using Mutation Hook

```javascript
import { useUpdateAthlete } from '../lib/athleteQueries'

function MyComponent() {
    const updateMutation = useUpdateAthlete()

    const handleSave = async () => {
        await updateMutation.mutateAsync({
            id: athleteId,
            updates: { field: value }
        })
    }
}
```

### Calling Gemini AI

```javascript
import { callGemini } from '../lib/geminiClient'
import { createAthleteContext } from '../lib/athleteContext'
import { AI_PROMPTS } from '../lib/promptTemplates'

const context = createAthleteContext(athlete, academics)
const response = await callGemini(
    AI_PROMPTS.coachEmail.prompt,
    context,
    { temperature: 0.7 }
)
```

### Checking User Role

```javascript
import { useAuth } from '../lib/auth'

function MyComponent() {
    const { isAdmin, user, loading } = useAuth()

    if (loading) return <Spinner />
    if (!isAdmin) return <p>Admin access required</p>
    // ...
}
```

### Using Smart Search

```javascript
import { createSmartSearch, highlightMatch } from '../lib/smartSearch'

// Create search instance with athletes data
const smartSearch = createSmartSearch(athletes)

// Search returns scored results with highlights
const results = smartSearch.search('john smith')
// Returns: [{ item: athlete, score: 0.1, matches: [...] }]

// Highlight matching text in UI
const highlighted = highlightMatch('John Smith', 'john')
// Returns: '<mark>John</mark> Smith'
```

### Working with AI Tasks

```javascript
import { useAthleteTasks, useGenerateTasks } from '../lib/taskQueries'

function TasksComponent({ athleteId }) {
    const { data: tasks } = useAthleteTasks(athleteId)
    const generateMutation = useGenerateTasks()

    // Generate AI tasks from athlete profile
    const handleGenerate = async () => {
        await generateMutation.mutateAsync({
            athleteId,
            athleteData: athlete
        })
    }

    // Tasks have: title, status, priority, category, notes
}
```

### Handling Large Datasets (1000+ rows)

Supabase has a server-side limit of 1000 rows per request. Use these patterns:

```javascript
// For counts - use exact count (no row limit)
const { count } = await supabase
    .from('athletes')
    .select('*', { count: 'exact', head: true })

// For aggregations - use RPC functions
const { data } = await supabase.rpc('get_status_counts').single()

// For full data - use pagination helper in athleteService.js
import { getAthletes } from '../lib/athleteService'
const allAthletes = await getAthletes(filters) // Handles pagination internally
```

**RPC Functions Available:**
- `get_status_counts()` - Returns `{ "Placed": 688, "New": 290, ... }`
- `get_cycle_counts()` - Returns `{ "all": 1104, "fall-2026": 116, ... }`

### Null Safety for Nested Objects (Prevents Crashes!)

**Common crash pattern:** Accessing `formData.academic.gpa` crashes if `academic` is undefined. This causes a black screen in React with no helpful error message.

```tsx
// ❌ CRASHES if academic is undefined (black screen, no error)
const gpa = formData.academic.gpa;

// ✅ SAFE - always define fallback objects at the top of component
const academic = formData?.academic || { gpa: 0, sat: 0, toefl: 0, major: '' };
const budget = formData?.budget || { min: 0, max: 0 };
const commitment = athlete?.commitment || { scholarshipAmount: 0, university: '', division: '' };

// Now these are safe:
const gpa = academic.gpa;  // Returns 0 if no data, never crashes
```

**Where to use this pattern:**
- All drawer tabs (`AcademicTab.tsx`, `OverviewTab.tsx`, etc.)
- Any component accessing `athlete.academic`, `athlete.budget`, `athlete.commitment`
- Any place with nested object access from database/API data

**Debugging tip:** If a tab shows a black screen when clicked, check for direct nested property access without fallbacks.

---

## Styling Conventions

All styles are in `src/index.css`, organized by section:

```css
/* ========================================
   SECTION NAME
   ======================================== */
```

**CSS Variables (use these!):**
```css
--bg-primary: #0f172a;
--bg-secondary: #1e293b;
--bg-tertiary: #334155;
--text-primary: #f8fafc;
--text-secondary: #cbd5e1;
--accent-primary: #6366f1;
--accent-success: #10b981;
--accent-warning: #f59e0b;
--accent-danger: #ef4444;
--radius-sm: 4px;
--radius-md: 8px;
--radius-lg: 12px;
```

---

## UI Component Patterns

### InfoTooltip Positioning

The `InfoTooltip` component (`src/components/v3/InfoTooltip.tsx`) supports 4 positions via the `side` prop:

| Position | Use When |
|----------|----------|
| `side="right"` | **Default choice** - Works for most cases, especially cards/fields near left edge |
| `side="bottom"` | Element is high on the page with room below |
| `side="left"` | Element is near right edge (e.g., rightmost column) |
| `side="top"` | Element is low on the page with room above |

**Common Issue:** Tooltips get clipped when positioned near container edges due to `overflow: hidden` on parent elements (like `.drawer__card`). If a tooltip appears cut off:
1. Change the `side` prop to point toward more available space
2. `side="right"` is usually the safest choice for left-aligned content

**Example:**
```tsx
// Card near left edge - use right
<InfoTooltip text="GPA explanation" side="right" />

// Card in center - bottom works
<InfoTooltip text="Some info" side="bottom" />

// Card near right edge - use left
<InfoTooltip text="Some info" side="left" />
```

---

## Common Tasks

### Adding a New Athlete Field

1. **Add column in Supabase** - Dashboard → SQL Editor
2. **Add to columnConfig.js** - Include in COLUMNS array with metadata
3. **Add to ProfileSections.jsx or AcademicSection.jsx** - Create input
4. **Add to FIELD_LABELS** in ChangeHistory.jsx for display name

### Adding a New Component

1. Create `src/components/NewComponent.jsx` (keep under 200 lines)
2. If complex, create a folder with `index.jsx` + `useHook.js`
3. Import services from `lib/` (not direct Supabase calls)
4. Add styles to `index.css`

### Modifying Permissions

1. Check `useAuth()` hook for `isAdmin` boolean
2. Conditionally render UI based on role
3. Example: `{isAdmin && <RestoreButton />}`

### Running Locally

```bash
cd quick-view
npm install
npm run dev
# Opens at http://localhost:5173
```

### Deploying

**Standard Workflow (Always Use This):**
```bash
# 1. Build locally to catch errors
npm run build

# 2. Stage, commit, and push - Vercel auto-deploys from main
git add -A
git commit -m "Your message"
git push origin main
```

Vercel auto-deploys when you push to `main`. This is the preferred method because:
- Changes are tracked in Git history
- Team can see what changed
- Easy rollback via Git
- Vercel shows which commit each deploy is from

**Verify Deployment:**
```bash
# Check latest deployment on GitHub
gh api repos/warubisports2017/ausa-ger-admin/commits/main --jq '.sha[0:7]'

# Check Vercel deployment status
gh api repos/warubisports2017/ausa-ger-admin/deployments --jq '.[0] | "\(.sha[0:7]) | \(.environment)"'
```

**Troubleshooting Git Hangs:**
If git commands hang/timeout:
```bash
# 1. Kill stuck git processes
pkill -9 -f git

# 2. Remove stale lock files
rm -f .git/index.lock .git/*.lock

# 3. Verify GitHub auth is working
gh auth status

# 4. Re-setup git credential helper (if needed)
gh auth setup-git

# 5. Retry git commands
git add -A && git commit -m "message" && git push origin main
```

**Emergency Direct Deploy (Skip Git):**
```bash
npx vercel --prod
```
Only use this if you need an immediate deploy without committing. Changes won't be in Git history.

**Deployment URLs:**
- Production: https://ausa-ger-admin.vercel.app
- Vercel Dashboard: https://vercel.com/warubi-sports-projects/ausa-ger-admin
- GitHub Repo: https://github.com/warubisports2017/ausa-ger-admin

---

## DO's and DON'Ts

### ✅ DO

- Use `updateAthlete()` from athleteService.js - it handles version logging
- Use TanStack Query hooks for data fetching (automatic caching)
- Keep files under 200 lines (split into hook + components)
- Use CSS variables from index.css for consistent styling
- Check `isAdmin` before showing sensitive features
- Test with `npm run build` before pushing

### ❌ DON'T

- Don't remove the `lock: async () => fn()` workaround in supabaseClient.js
- Don't use `supabase.from('athletes').update()` directly (bypasses logging)
- Don't create files over 200 lines (extract hooks/components)
- Don't create new CSS files - add to index.css
- Don't hardcode colors - use CSS variables

---

## Troubleshooting

### "Infinite loading on login"
The Supabase lock workaround may have been removed. Check `src/lib/supabaseClient.js` for the no-op lock.

### "Athletes not loading"
1. Check Supabase RLS policies
2. Verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
3. Check browser console for errors

### "AI features not working"
VITE_GEMINI_API_KEY may be missing or invalid.

### "Stats scraping fails"
Check `scrape_logs` table for errors. API key is stored in Edge Function secrets.

### "Stats show wrong numbers" / "Grid missing athletes"
Supabase has a **1000 row server-side limit**. If you see round numbers like 1000 or stats don't match the database, check:
1. Queries use `fetchAllRowsPaginated()` helper for large tables
2. Count queries use `{ count: 'exact', head: true }`
3. Aggregations use RPC functions (`get_status_counts`, `get_cycle_counts`)

### "Failed to fetch" on production login
Environment variables are missing in Vercel. The code falls back to `placeholder.supabase.co` when `VITE_SUPABASE_URL` is not set. Fix:
1. Go to Vercel Dashboard → Project Settings → Environment Variables
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
3. Redeploy with `npx vercel --prod`

### "html2canvas fails with oklch error"
**Error:** `Attempting to parse an unsupported color function "oklch"`

**Cause:** Tailwind CSS v4 uses `oklch()` color format by default, which html2canvas cannot parse.

**Fix:** Use explicit hex colors instead of CSS variables in any element that will be captured by html2canvas:
```tsx
// ❌ Breaks html2canvas
style={{ background: 'var(--fm-bg-primary)', color: 'var(--fm-text-primary)' }}

// ✅ Works with html2canvas
style={{ background: '#0d0d1a', color: '#e8e8e8' }}
```

**Affected components:** `QuickShareModal.tsx` (visual card export)

---

## Recent Changes (Jan 2026)

- ✅ **QuickShareModal Redesign** - FM-style modal with Copy Image/Text functionality
  - Uses hex colors for html2canvas compatibility (Tailwind v4 oklch fix)
  - Proper error handling for clipboard operations
  - Two-column layout: visual card preview + text tools
- ✅ **V3 Now Default Route** - V3 serves at `/`, V2 at `/v2`, V1 at `/v1`
- ✅ **90% Bundle Reduction** - AppV3 chunk: 832KB → 86KB via lazy loading
  - `AthleteDrawer`, `ComparisonView`, all modals load on-demand
  - Pattern: `const Component = lazy(() => import('./Component').then(m => ({ default: m.Component })))`
  - Wrap in `<Suspense fallback={null}>` where rendered
- ✅ **Searchable Athlete Selector** - Custom dropdown for ComparisonView
  - `AthleteSelector.tsx` with Fuse.js fuzzy search
  - Position badges, athletic scores, cohort display
  - Keyboard navigation (↑↓ arrows, Enter, Escape)
  - Both selectors show all 860 athletes (merges current + Historic cohorts)
- ✅ **Admissions Tab Crash Fix** - Null safety for drawer tabs
  - Added `meritAid` to eligibility calculation (GPA-based merit aid estimate)
  - Pattern: Always use fallback objects for nested data (`formData?.academic || defaults`)

## Recent Changes (Dec 2024)

- ✅ **College Stats Transfer Support** - Full pipeline for tracking athletes across multiple schools
  - New tables: `athlete_college_urls` (multiple URLs per athlete), `college_season_stats` (normalized)
  - Enhanced `stats-scrape` Edge Function (v17) with SIDEARM detection, division auto-detect
  - `CollegeUrlManager.jsx` component for managing multiple school URLs
  - Updated `StatsImport.jsx` and `StatsPreviewModal.jsx` for normalized data
  - `StatsOverview.jsx` displays division badges (D1, D2, D3, NAIA, NJCAA) with transfer indicator
  - Backward compatible with denormalized `college_year_1-5_*` columns
- ✅ **Supabase 1000 Row Limit Fix** - All queries now return complete data
  - `fetchAllRowsPaginated()` helper for large table queries
  - `get_status_counts()` RPC for accurate status breakdown
  - `get_cycle_counts()` RPC for accurate cycle tab counts
  - Stats bar now shows correct totals (1104 athletes, not 1000)
- ✅ **Google Sheets Sync Disabled** - Supabase is now the single source of truth
  - Cron jobs for `sheets-sync` and `sheets-export` disabled
  - Frontend sync UI removed
  - Edge Functions kept dormant (can be re-enabled if needed)
- ✅ **Bulk Eval Parser** - Extract structured data from eval notes in batch
  - Parses SAT, TOEFL, GPA, Major, Budget, Height from free-text notes
  - Preview before apply workflow
  - Only populates empty fields (preserves existing values)
- ✅ **Column Name Fixes** - Fixed 12 mismatches between DB and frontend
  - `citizenship_1` → `citizenship`
  - `budget_self_reported` → `budget_min`
  - `pred_ncaa_d1_score` → `pred_ncaa_d1`
  - And 9 more across columnConfig, QuickAddAthlete, RosterAI, exportUtils
- ✅ **Clean Architecture Refactoring** - Split monolithic files into focused modules
  - `supabase.js` → 5 service modules
  - `ai.js` → 5 AI modules
  - `queries.js` → 5 query modules
  - `DataGrid.jsx` → 8 components
  - `AthleteDetail.jsx` → 9 components
- ✅ All modules now under 200 lines (Single Responsibility Principle)
- ✅ TanStack Query for data fetching with caching
- ✅ Custom hooks extract state from components
- ✅ Edge Functions for secure API calls (Gemini, Firecrawl)
- ✅ **Smart Search** - Fuse.js fuzzy search with keyboard navigation (↑↓ arrows, Enter)
- ✅ **AI Onboarding Flow** - AI-generated tasks for athlete profile completion
  - TasksPanel with AI Evaluation button
  - Task count badges in DataGrid rows
  - InsightsBar task aggregations (pending tasks, priority breakdown)
  - Inline task completion with notes
- ✅ **Vercel Consolidation** - Single deployment at `ausa-ger-admin.vercel.app`
- ✅ **Stats Scraping Improvements** - Grid displays scrape metadata
  - Source badge (⚽ FuPa / 📊 Transfermarkt) and status badge (✓/⚠️)
  - Aggregated stats columns (Games, Goals, Assists, Seasons, Freshness)
  - `athlete_stats_summary` view includes scrape source/status
  - Bulk scrape queue for batch processing selected athletes
- ✅ **AI Score Cards** - Visual athlete scoring in DataGrid and AthleteDetail
  - `scoringService.js` calculates Athletic, Academic, Eligibility scores
  - `ScoreCard.jsx` displays scores with confidence levels and missing field indicators
  - Color-coded badges: green (high), amber (medium), red (low confidence)
  - Profile readiness percentage with critical/important field breakdown
- ✅ **Smart Filters** - Quick filtering for coach matching workflows
  - `SmartFilterBar.jsx` with Division, Budget, and Profile Readiness filters
  - Division: D1, D2, D3, NAIA, NJCAA (checks `eligible_*` fields)
  - Budget: Min/Max range in thousands (e.g., "20" = $20,000)
  - Profile Readiness: Ready (80%+), Partial (40-79%), Needs Work (<40%)
  - Filters combine (AND logic) with match count display
- ✅ **AI Quick Summary** - Gemini-powered athlete briefs
  - `summaryService.js` generates summaries via Edge Function
  - Returns: 2-3 sentence summary, strengths array, gaps array
  - Cached in Supabase (`ai_quick_summary`, `ai_summary_strengths`, `ai_summary_gaps`)
  - Auto-invalidates when profile data changes (hash comparison)
  - `AISummarySection.jsx` displays in AthleteDetail panel
- ✅ **Mobile UX & CoachCard** - Quick lookup and share for field work (Dec 2024)
  - `CoachCard.jsx` - Premium summary card with one-tap copy/share
  - `MobileAthleteDetail.jsx` - Full-screen mobile athlete view
  - Copy button generates formatted text (name, sport, academics, eligibility, video)
  - Web Share API integration for native mobile sharing
  - PDF export access from mobile menu
  - Enhanced mobile search (16px font prevents iOS zoom, 48px touch targets)
  - Haptic feedback on interactions
- ✅ **V2 Redesign** - New athlete management interface at `/v2` route (Dec 2024)
  - Premium slide-out DetailPanel with animated score rings
  - Tab navigation (Overview, Academics, Placement)
  - Responsive AthleteList (table on desktop, cards on mobile)
  - `useAthleteData` hook with caching and filters
- ✅ **V2 Bug Fixes** - Critical fixes for V2 stability (Dec 2024)
  - Fixed 1000-row pagination limit using `.range()` batching in `athleteStore.js`
  - Fixed mobile rendering by rendering both layouts, CSS controls visibility
  - Added 10-second timeout protection for inline edits (graceful error handling)
- ✅ **V2 Cycle Filter Fix** - Added "Unassigned" tab for data quality (Dec 2024)
  - **690 athletes** have NULL `recruiting_class` and were invisible in cycle tabs
  - Added "Unassigned" tab to surface these records for cleanup
  - Fall 2026 now uses `recruiting_class=2026 OR placement_season LIKE '%fall 2026%'`
  - Filter logic in `src/lib/athleteStore.js` `filterByCycle()` function
- ✅ **V2 Improvements** - Pipedrive, budget, college stats (Dec 2024)
  - Added Pipedrive deal link to KeyLinks in StatsOverview
  - Added `budget_self_reported` column (client-reported vs AUSA assessment)
  - Similar Athletes now shows college stats of placed athletes
- ✅ **Athletic Score Algorithm Refinement** - Data-driven updates (Dec 2024)
  - Height thresholds updated from placed athlete data (see section below)
  - Added confidence indicator (high/medium/low) based on data completeness
  - Backup saved as `scoringService.v3-backup.js`
- ✅ **Playwright Backup Scraper** - Free alternative when Firecrawl credits exhausted (Jan 2026)
  - `scripts/fupa-stats-scraper.js` - Local Playwright-based stats scraper
  - `scripts/fupa-bulk-lookup.js` - URL finder with umlaut/nickname matching
  - `scripts/FUPA-SCRAPING.md` - Complete scraping documentation
  - Handles German name quirks: umlauts (ö→oe), middle names, nicknames
  - Rate-limited (2.5s delay), progress saves every 10 athletes
- ✅ **AI Placement Analysis Cache** - Persist Gemini analyses in Supabase (Jan 2026)
  - `ai_placement_analysis` (TEXT) - Cached Gemini placement analysis HTML
  - `ai_placement_analysis_at` (TIMESTAMPTZ) - Cache timestamp
  - Loaded via `athleteTransformer.js`, displayed in `OverviewTab.tsx`
  - Shows "Generated Xm ago" timestamp and "Regenerate" button when cached
  - Saves API costs by avoiding redundant Gemini calls

---

## Data Pipelines

> **Full documentation**: `scripts/DATA-PIPELINES.md` - Unified documentation for all 6 import pipelines.

### Quick Reference

| Pipeline | Script | Data |
|----------|--------|------|
| FuPa Stats | `fupa-stats-scraper.js` | German amateur stats |
| Transfermarkt | `transfermarkt-scraper.js` | Austrian/pro stats |
| College Stats | `college-stats-scraper.js` | US college stats |
| Pipedrive Sync | `sync-pipedrive-full.js` | CRM contact data |
| WordPress | `scrape-profile-dob.js` | DOB, height |
| AI Summaries | `generate-ai-summaries.js` | Marketing copy |

### Common Commands

```bash
export SUPABASE_SERVICE_KEY="your-key"

# FuPa stats
node scripts/fupa-stats-scraper.js --limit=5

# College stats
node scripts/college-stats-scraper.js --limit=10

# Pipedrive sync
node scripts/sync-pipedrive-full.js --dry-run

# AI summaries
node scripts/generate-ai-summaries.js --limit=10
```

All scripts support `--dry-run`, `--limit=N`, and `--force` flags.

### Key Files

| File | Purpose |
|------|---------|
| `scripts/DATA-PIPELINES.md` | **Main documentation** (all 6 pipelines) |
| `scripts/FUPA-SCRAPING.md` | Legacy FuPa docs (redirects to DATA-PIPELINES) |

---

## Athletic Score Algorithm

> **Important context for future AI sessions working on scoring.**

### Current Algorithm (V3)

Location: `src/lib/scoringService.js`

```
Final Score = Base Score + Height Bonus + Speed Bonus
              (0-100)      (-10 to +15)   (0 to +15)
```

**Base Score Sources (priority order):**
1. Manual `athletic_score` field (1-10 × 10) - Scout's video assessment
2. Calculated from stats - Position-weighted goals/assists/games

### Height Thresholds (Data-Driven, Dec 2024)

Based on analysis of 683 placed athletes:

| Position | Ideal (cm) | Good (cm) | Placed Avg | Importance |
|----------|------------|-----------|------------|------------|
| Goalkeeper | 187 | 183 | 187.4 cm | High (+15 max) |
| Defender | 186 | 181 | 185.9 cm | Medium (+10 max) |
| Forward | 186 | 180 | 187.0 cm | Low (+5 max) |
| Midfielder | 178 | 173 | — | Low (+5 max) |
| Winger | — | — | 173.0 cm | None |

### Stats Weights by Position

| Position | Goals | Assists | Games | Minutes |
|----------|-------|---------|-------|---------|
| Forward | 5 | 3 | 2 | 1 |
| Winger | 3 | 4 | 2 | 1 |
| Midfielder | 2 | 3 | 3 | 2 |
| Defender | 1 | 1 | 4 | 3 |
| Goalkeeper | 0 | 0 | 5 | 3 |

### League Tier Multipliers

| League | Multiplier |
|--------|------------|
| Bundesliga / 2. Bundesliga | 2.0x |
| 3. Liga | 1.6x |
| Regionalliga | 1.3x |
| Oberliga | 1.0x |
| Verbandsliga | 0.7x |
| Landesliga | 0.5x |
| Bezirksliga | 0.35x |
| Kreisliga | 0.2x |

### Confidence Indicator

Each score now includes confidence level:

- **High**: 3-4 data factors present (manual score, stats, height, speed)
- **Medium**: 2 factors, or scout assessment only
- **Low**: Limited data available

### Data Gaps (Dec 2024 Analysis)

What we **don't have** for placed athletes:
- `university_division`: 683/683 are NULL (no D1/D2/D3 data)
- `college_year_X_stats`: 0 placed athletes have college stats
- Height: Only ~5% have height recorded
- Athletic score: Only ~8% have manual scores

### Future Refinement Plan

**Phase 1: Data Collection** (ongoing)
- Scrape more German stats via FuPa/Transfermarkt
- Fill in `university_division` for placed athletes
- Track college stats for placed athletes

**Phase 2: Re-analyze** (when data improves)
- Re-run placement analysis with division data
- Calculate position-specific stat benchmarks by division
- Example: "D1 strikers from Regionalliga averaged 0.5 goals/game"

**Phase 3: Calibrate Weights**
- Replace estimated weights with data-driven values
- Create division-specific scoring (D1 vs D2 vs D3)
- Validate against new placements

### Key Files

| File | Purpose |
|------|---------|
| `src/lib/scoringService.js` | All scoring algorithms |
| `src/lib/scoringService.v3-backup.js` | Backup before Dec 2024 changes |
| `src/components/v2/StatsOverview.jsx` | Score breakdown display |
| `src/components/v2/SimilarAthletes.jsx` | Similar athlete comparison |

---

## Contacts

- **Project Owner**: Athletes USA / Warubi Sports
- **Admin Account**: herbert@warubi-sports.com
