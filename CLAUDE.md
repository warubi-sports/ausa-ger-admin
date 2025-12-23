# AI Context - Athletes USA Quick View

> This file provides context for AI assistants working on this project.

## Project Overview

**Purpose**: Internal admin dashboard for managing athlete profiles at Athletes USA (sports recruitment agency).

**Tech Stack**:
- Frontend: React 18 + Vite
- Backend/Auth/DB: Supabase
- Hosting: Vercel
- AI Features: Google Gemini 2.0 Flash (for RosterAI chat)

**Live URL**: https://ausa-ger-admin.vercel.app/

---

## Authentication & Roles

Uses Supabase Auth with email/password. Roles stored in `user_profiles` table.

| Role | Permissions |
|------|-------------|
| `admin` | Full access, can restore version history |
| `team_manager` | View & edit athletes, cannot restore versions |

**Initial Admin**: herbert@warubi-sports.com

### Auth Architecture
- `src/lib/auth.jsx` - AuthContext provider, exposes `useAuth()` hook
- `src/lib/supabase.js` - Supabase client configuration

### Known Issue & Fix (Important!)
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

---

## Database Schema (Supabase)

### Core Tables
- `athletes` - Main athlete profiles (name, sport, position, status, etc.)
- `user_profiles` - Auth users with roles (linked to auth.users)
- `change_history` - Field-level change log for audit trail
- `athlete_versions` - Full snapshots for version restore

### Key Fields in `athletes`
- `process_status`: 'building profile', 'ready to promote', 'placed', etc.
- `sport`: 'Soccer', 'Basketball', etc.
- `launch_stage`, `transfer_status`, `academic_year`, `placement_season`

---

## File Structure

```
src/
├── App.jsx              # Main app, routing, state
├── index.css            # All styles (single CSS file)
├── lib/
│   ├── auth.jsx         # Auth context & useAuth hook
│   └── supabase.js      # Supabase client + CRUD functions
└── components/
    ├── Login.jsx        # Login form
    ├── DataGrid.jsx     # Main athlete table with inline editing
    ├── AthleteDetail.jsx # Full athlete profile modal
    ├── ChangeHistory.jsx # Version history & restore UI
    ├── QuickAddAthlete.jsx # Add new athlete form
    ├── BulkExport.jsx   # Export selected athletes
    └── RosterAI.jsx     # AI chat assistant (Gemini)
```

---

## Environment Variables

Required in `.env` (local) and Vercel dashboard (production):

```
VITE_SUPABASE_URL=https://wwomwawpxmkrykybpqok.supabase.co
VITE_SUPABASE_ANON_KEY=<supabase-anon-key>
VITE_GEMINI_API_KEY=<gemini-api-key>
VITE_FIRECRAWL_API_KEY=<firecrawl-api-key>
```

---

## Deployment

- **Platform**: Vercel (auto-deploys from `main` branch)
- **Repo**: https://github.com/warubisports2017/ausa-ger-admin
- **Config**: `vercel.json` handles SPA routing, CSP headers, caching

### CSP Header Note
The CSP includes `'unsafe-eval'` because Supabase client requires it:
```
script-src 'self' 'unsafe-inline' 'unsafe-eval'
```

---

## Common Tasks

### Adding a new athlete field
1. Add column in Supabase dashboard
2. Update `AthleteDetail.jsx` form
3. Update `FIELD_LABELS` in `ChangeHistory.jsx` for display name

### Modifying permissions
1. Check `useAuth()` hook for `isAdmin` boolean
2. Conditionally render UI based on role (see `ChangeHistory.jsx` restore button)

### Running locally
```bash
npm install
npm run dev
```

---

## Recent Changes (Dec 2024)

- Added email/password authentication with role-based access
- Fixed Supabase auth lock issue causing infinite loading
- Admin role can restore athlete versions, team managers cannot
