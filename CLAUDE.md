@~/.claude/CLAUDE.md

# AI Context - Athletes USA Quick View

> **Read this first!** This document provides complete context for AI assistants working on this project. It explains the architecture, patterns, and common tasks.

---

## Quick Reference

| Item | Value |
|------|-------|
| **Purpose** | Internal admin dashboard for Athletes USA (sports recruitment agency) |
| **Live URL** | https://ausa-ger-admin.vercel.app/ |
| **Repo** | https://github.com/warubisports2017/ausa-ger-admin |
| **Tech Stack** | React 19 + Vite 7 + Supabase + Vercel |
| **Supabase Project** | `wwomwawpxmkrykybpqok` |

---

## Architecture Overview

```mermaid
graph TB
    subgraph Frontend["Frontend (React + Vite)"]
        App[App.jsx]
        DataGrid[DataGrid.jsx]
        AthleteDetail[AthleteDetail.jsx]
        RosterAI[RosterAI.jsx]
    end
    
    subgraph Services["Service Layer"]
        Supabase[supabase.js]
        Auth[auth.jsx]
        AI[ai.js]
        Scrape[scrapeService.js]
    end
    
    subgraph External["External Services"]
        SupabaseDB[(Supabase DB)]
        Gemini[Gemini API]
        Firecrawl[Firecrawl API]
    end
    
    App --> DataGrid
    App --> AthleteDetail
    DataGrid --> Supabase
    AthleteDetail --> Supabase
    AthleteDetail --> Scrape
    RosterAI --> AI
    Supabase --> SupabaseDB
    AI --> Gemini
    Scrape --> Firecrawl
```

---

## File Structure

```
quick-view/
├── src/
│   ├── App.jsx                 # Main app, routing, state management
│   ├── main.jsx                # Entry point
│   ├── index.css               # ALL styles (single file, ~3200 lines)
│   ├── App.css                 # Minimal app-specific overrides
│   │
│   ├── lib/                    # Service layer
│   │   ├── auth.jsx            # AuthContext, useAuth() hook
│   │   ├── supabase.js         # Supabase client + CRUD operations
│   │   ├── ai.js               # Gemini API calls, prompts
│   │   ├── columnConfig.js     # 105 column definitions for DataGrid
│   │   └── scrapeService.js    # Firecrawl stats scraping
│   │
│   └── components/             # 17 React components
│       ├── Login.jsx           # Auth form
│       ├── DataGrid.jsx        # Main athlete table (inline editing)
│       ├── GridCell.jsx        # Individual cell renderer
│       ├── AthleteDetail.jsx   # Full athlete profile panel (28KB!)
│       ├── ChangeHistory.jsx   # Version history & restore UI
│       ├── QuickAddAthlete.jsx # Add new athlete modal
│       ├── BulkExport.jsx      # Multi-athlete export
│       ├── CoachExport.jsx     # PDF export for coaches
│       ├── RosterAI.jsx        # AI chat (roster-wide insights)
│       ├── AIEvaluation.jsx    # AI evaluation per athlete
│       ├── AIAssistant.jsx     # Older AI component (deprecated?)
│       ├── StatsImport.jsx     # Firecrawl stats scraping UI
│       ├── CareerTimeline.jsx  # Visual career/stats display
│       ├── SelectField.jsx     # Reusable dropdown component
│       ├── EditableCell.jsx    # Inline edit wrapper
│       ├── StatusBadge.jsx     # Status display component
│       └── AthleteTable.jsx    # Legacy table (may be unused)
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

### Migrations (in `supabase/migrations/`)

```
002_expand_athlete_fields.sql   # Added ~70 columns
003_scouts_table.sql            # Scout management
004_college_stats.sql           # 5-year college stats columns
005_version_control.sql         # change_history + athlete_versions tables
006_scrape_logs.sql             # Scrape logging + URL columns
```

### Key Athletes Table Columns

The `athletes` table has 105+ columns organized into groups:

| Group | Example Columns |
|-------|-----------------|
| **Identity** | `athlete_id`, `first_name`, `last_name`, `gender`, `citizenship_1` |
| **Athletic** | `sport`, `position_primary`, `height_cm`, `strong_foot` |
| **Evaluation** | `athletic_score`, `academic_score`, `pred_ncaa_d1_score` |
| **Academic** | `sat_score`, `toefl_score`, `gpa_overall`, `intended_major` |
| **Home Stats** | `home_season_1_club_name`, `home_season_1_goals`, etc. (4 seasons) |
| **College Stats** | `college_year_1_club`, `college_year_1_goals`, etc. (5 years) |
| **Placement** | `committed_university_name`, `committed_division` |

---

## Authentication & Roles

Uses Supabase Auth with email/password.

| Role | Permissions |
|------|-------------|
| `admin` | Full access, can restore version history |
| `team_manager` | View & edit athletes, cannot restore versions |

**Auth files:**
- `src/lib/auth.jsx` - AuthContext provider, exposes `useAuth()` hook
- `src/lib/supabase.js` - Supabase client configuration

### ⚠️ Critical Known Issue

Supabase's `navigator.locks` API can cause `getSession()` to hang indefinitely when stale locks exist from crashed tabs. **We bypass this with a no-op lock**:

```javascript
// src/lib/supabase.js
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

## Component Deep Dive

### DataGrid.jsx (Main View)

The primary interface. Shows athletes in a spreadsheet-like grid.

**Key features:**
- Inline cell editing (click to edit)
- Column visibility toggle
- Pre-built views (Recruiting, Academic, Placement, etc.)
- Row selection for bulk export
- View Details button (👁) opens AthleteDetail panel

**Key state:**
```javascript
const [athletes, setAthletes] = useState([])
const [currentView, setCurrentView] = useState('recruiting')
const [visibleColumns, setVisibleColumns] = useState([...])
const [editingCell, setEditingCell] = useState(null)
```

### AthleteDetail.jsx (Profile Panel)

Full athlete profile editor. **This is the largest component (28KB).**

**Sections:**
1. Header with status badge
2. Personal info form
3. Athletic details
4. Academic info
5. Home country stats (4 seasons)
6. College stats (5 years)
7. StatsImport component (scraping)
8. CareerTimeline visualization
9. AI Evaluation
10. Change history tab

### RosterAI.jsx (AI Chat)

Chat interface for roster-wide insights.

**Quick prompts:**
- "Who's ready to promote?"
- "Find D1 candidates"
- "Missing academic data"

Uses Gemini 2.0 Flash via `src/lib/ai.js`.

### StatsImport.jsx (Web Scraping)

Scrapes player stats from FuPa, Transfermarkt, and US college sites.

**Flow:**
1. User enters URL
2. Firecrawl extracts data with LLM
3. Stats mapped to `home_season_X_*` or `college_year_X_*` columns
4. Results logged to `scrape_logs` table

---

## Code Patterns

### Fetching Athletes

```javascript
import { getAthletes } from '../lib/supabase'

const athletes = await getAthletes({
    sport: 'Soccer',      // optional filter
    status: 'placed',     // optional filter  
    search: 'John'        // searches first_name, last_name
})
```

### Updating an Athlete

```javascript
import { updateAthlete } from '../lib/supabase'

// This automatically:
// 1. Updates the record
// 2. Logs changes to change_history
// 3. Creates a version snapshot
await updateAthlete(athleteId, {
    first_name: 'John',
    athletic_score: 8
})
```

### Calling Gemini AI

```javascript
import { callGemini, createAthleteContext } from '../lib/ai'

const context = createAthleteContext(athlete)
const response = await callGemini(
    "Write a coach evaluation",
    context,
    { temperature: 0.7, maxTokens: 500 }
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

---

## Styling Conventions

All styles are in `src/index.css` (~3200 lines), organized by section:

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
--space-xs: 4px;
--space-sm: 8px;
--space-md: 16px;
--space-lg: 24px;
```

---

## Common Tasks

### Adding a New Athlete Field

1. **Add column in Supabase** - Dashboard → SQL Editor
2. **Add to columnConfig.js** - Include in COLUMNS array with metadata
3. **Add to AthleteDetail.jsx** - Create input in appropriate section
4. **Add to FIELD_LABELS** in ChangeHistory.jsx for display name

### Adding a New Component

1. Create `src/components/NewComponent.jsx`
2. Import in `App.jsx`
3. Add styles to appropriate section in `index.css`
4. If it needs Supabase data, import functions from `lib/supabase.js`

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

Push to `main` branch → Vercel auto-deploys

Manual:
```bash
npm run build
vercel --prod
```

---

## DO's and DON'Ts

### ✅ DO

- Use `updateAthlete()` from supabase.js - it handles version logging
- Use CSS variables from index.css for consistent styling
- Check `isAdmin` before showing sensitive features
- Test with `npm run build` before pushing (catches build errors)
- Add new columns to `columnConfig.js` with proper metadata

### ❌ DON'T

- Don't remove the `lock: async () => fn()` workaround in supabase.js
- Don't use `supabase.from('athletes').update()` directly (bypasses logging)
- Don't create new CSS files - add to index.css in appropriate section
- Don't hardcode colors - use CSS variables
- Don't expose API keys in client code (they're already exposed via VITE_ prefix - known limitation)

---

## Troubleshooting

### "Infinite loading on login"
The Supabase lock workaround may have been removed. Check `src/lib/supabase.js` for the no-op lock.

### "Athletes not loading"
1. Check Supabase RLS policies
2. Verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
3. Check browser console for errors

### "AI features not working"
VITE_GEMINI_API_KEY may be missing or invalid.

### "Stats scraping fails"
VITE_FIRECRAWL_API_KEY may be missing. Check `scrape_logs` table for errors.

---

## Recent Changes (Dec 2024)

- ✅ Added email/password authentication with role-based access
- ✅ Fixed Supabase auth lock issue causing infinite loading
- ✅ Admin role can restore athlete versions, team managers cannot
- ✅ Added View Details button (👁) for quick profile access
- ✅ Implemented stats scraping via Firecrawl
- ✅ Added version control with full snapshot restore
- ✅ Deployed to Vercel with CSP headers

---

## Contacts

- **Project Owner**: Athletes USA / Warubi Sports
- **Admin Account**: herbert@warubi-sports.com
