# Data Import Pipelines

> **The single source of truth for all AUSA data scraping and sync pipelines.**

---

## Overview

This document covers all 6 data import pipelines used by Athletes USA to populate and maintain athlete records. Each pipeline handles a specific data source and feeds into the central Supabase database.

### Quick Reference

| # | Pipeline | Source | Data | Script/Method | Cost |
|---|----------|--------|------|---------------|------|
| 1 | **FuPa Stats** | fupa.net | German amateur football stats | `fupa-stats-scraper.js` or Firecrawl | Free / ~$0.01/page |
| 2 | **Transfermarkt** | transfermarkt.us | Austrian/professional stats | `transfermarkt-scraper.js` | Free |
| 3 | **College Stats** | SIDEARM/PrestoSports | US college athletics | `college-stats-scraper.js` | Free |
| 4 | **Pipedrive Sync** | Pipedrive CRM | Contact info, notes | `sync-pipedrive-full.js` | Free |
| 5 | **WordPress Profiles** | athletesusa.org | DOB, height | `scrape-profile-dob.js` | Free |
| 6 | **AI Summaries** | Gemini 2.0 Flash | Marketing copy | `generate-ai-summaries.js` | API costs |

### Data Flow Architecture

```
                                  ┌─────────────────────────────────────────────┐
                                  │              SUPABASE                       │
                                  │                                             │
┌──────────────┐                 │  ┌─────────────┐    ┌────────────────────┐  │
│   FuPa.net   │─────────────────┼─▶│  athletes   │    │ athlete_season_    │  │
└──────────────┘                 │  │   table     │◀──▶│     stats          │  │
                                  │  └─────────────┘    └────────────────────┘  │
┌──────────────┐                 │        │                                    │
│ Transfermarkt│─────────────────┼────────┘                                    │
└──────────────┘                 │        │            ┌────────────────────┐  │
                                  │        │            │ college_season_    │  │
┌──────────────┐                 │        ▼            │     stats          │  │
│   College    │─────────────────┼────────────────────▶│                    │  │
│   Sites      │                 │                     └────────────────────┘  │
└──────────────┘                 │                                             │
                                  │  ┌─────────────────────────────────────┐   │
┌──────────────┐                 │  │        Field Sources Tracking        │   │
│  Pipedrive   │─────────────────┼─▶│  field_sources: {"email": "pipedrive"}│  │
└──────────────┘                 │  │  field_updated_at: {"email": "..."}   │  │
                                  │  └─────────────────────────────────────┘   │
┌──────────────┐                 │                                             │
│  WordPress   │─────────────────┼──────────────────────┘                      │
└──────────────┘                 │                                             │
                                  │                                             │
┌──────────────┐                 │  ┌─────────────────────────────────────┐   │
│ Gemini AI    │─────────────────┼─▶│  ai_quick_summary, ai_summary_*     │   │
└──────────────┘                 │  └─────────────────────────────────────┘   │
                                  └─────────────────────────────────────────────┘
```

### Source Priority System

When multiple sources have data for the same field, priority determines which value wins:

| Priority | Source | Description |
|----------|--------|-------------|
| 1 (highest) | `portal` | Athlete self-input |
| 2 | `quick_view` | Manual edits in dashboard |
| 3 | `sheets` | Google Sheets sync |
| 4 | `pipedrive` | Pipedrive CRM data |
| 5 | `wordpress` | WordPress profile scraping |
| 6 | `fupa` | FuPa stats scraping |
| 7 | `college_scraper` | College stats scraping |
| 8 (lowest) | `ai` | AI-generated fields |

**Behavior:**
- Higher priority overwrites lower (portal can overwrite pipedrive)
- Equal priority overwrites (sheets can update sheets)
- Empty fields can be filled by any source

---

## Environment Setup

### Prerequisites

```bash
# Install dependencies (from quick-view root)
cd /Users/ramon/code/data-ausa/quick-view
npm install

# Playwright browser (one-time, for FuPa/TM/College scrapers)
npx playwright install chromium
```

### Environment Variables

```bash
# Required for all local scripts
export SUPABASE_SERVICE_KEY="your-service-role-key"

# For Firecrawl Edge Function (set in Supabase dashboard)
# FIRECRAWL_API_KEY
# SUPABASE_SERVICE_ROLE_KEY

# For AI features
# VITE_GEMINI_API_KEY (or set in script)
```

### Getting the Service Key

1. Go to Supabase Dashboard → Settings → API
2. Copy the `service_role` key (NOT the anon key)
3. Store securely - this key bypasses RLS

---

## 1. FuPa Stats (German Amateur Football)

> Scrapes German amateur football stats from [fupa.net](https://www.fupa.net) and stores per-season data.

### Data Flow

```
Google Sheet (FuPa URLs) → Supabase (athletes.home_statistics_url)
                                   ↓
                        ┌─────────────────────────┐
                        │  Firecrawl (primary)    │
                        │     OR                  │
                        │  Playwright (backup)    │
                        └─────────────────────────┘
                                   ↓
                        Supabase (athlete_season_stats)
```

### Methods

| Method | When to Use | Cost | Speed |
|--------|-------------|------|-------|
| **Firecrawl** | Normal ops, API credits available | ~$0.01/page | Fast |
| **Playwright** | Credits exhausted, bulk imports | Free | Slower |

### Method 1: Firecrawl (Primary)

Uses the `batch-scrape-fupa` Edge Function with Firecrawl's AI extraction.

**When to Use:**
- Regular operations with API credits available
- Smaller batches (5-20 athletes)
- When you need reliable AI-powered extraction

**How to Run:**

```bash
# Scrape 10 athletes
curl -X POST 'https://wwomwawpxmkrykybpqok.supabase.co/functions/v1/batch-scrape-fupa' \
  -H 'Content-Type: application/json' \
  -d '{"limit": 10}'

# Scrape specific athletes
curl -X POST 'https://wwomwawpxmkrykybpqok.supabase.co/functions/v1/batch-scrape-fupa' \
  -H 'Content-Type: application/json' \
  -d '{"athleteIds": ["uuid1", "uuid2"]}'
```

**Response Format:**

```json
{
  "success": true,
  "processed": 10,
  "successful": 8,
  "failed": 2,
  "results": [
    {
      "athleteId": "uuid",
      "name": "Max Mustermann",
      "success": true,
      "seasonsInserted": 4
    }
  ]
}
```

**Error Codes:**

| Code | Meaning | Solution |
|------|---------|----------|
| 402 | Payment required | Top up Firecrawl credits |
| 429 | Rate limit exceeded | Wait and retry, or use Playwright |
| 500 | Server error | Check logs, retry |

### Method 2: Playwright (Backup)

Local browser automation - no API costs.

**When to Use:**
- Firecrawl credits exhausted
- Large bulk imports (100+ athletes)
- Testing/debugging extraction

**How to Run:**

```bash
cd /Users/ramon/code/data-ausa/quick-view

# Set service key
export SUPABASE_SERVICE_KEY="your-key-here"

# Test with 5 athletes first
node scripts/fupa-stats-scraper.js --limit=5

# Run full batch (all athletes needing stats)
node scripts/fupa-stats-scraper.js

# Debug mode (saves screenshots)
node scripts/fupa-stats-scraper.js --limit=3 --debug --headed
```

**Command Line Options:**

| Flag | Description | Default |
|------|-------------|---------|
| `--limit=N` | Process only N athletes | All |
| `--headed` | Show browser window | Headless |
| `--debug` | Save screenshots to `scripts/debug/` | Off |
| `--dry-run` | Extract but don't save to DB | Off |

**Output Files:**

| File | Purpose |
|------|---------|
| `scripts/fupa-scrape-results.json` | Final results |
| `scripts/fupa-scrape-progress.json` | Progress (saved every 10) |
| `scripts/debug/*.png` | Screenshots (if --debug) |

### URL Lookup Pipeline (v2 - Smart Matching)

Before scraping stats, you need FuPa profile URLs for each athlete.

**Script: `fupa-bulk-lookup.js`**

Searches FuPa for player profiles and returns URLs with **multi-factor validation**.

```bash
# Create input file with context for better matching
echo '[{
  "name": "Jan Schröder",
  "id": "uuid-from-db",
  "dateOfBirth": "2003-04-15",
  "knownClubs": ["Eintracht Frankfurt", "Karbener SV"]
}]' > scripts/names-to-lookup.json

# Run lookup with validation
node scripts/fupa-bulk-lookup.js --limit=10

# Results saved to:
# - scripts/fupa-results.json (all results)
# - scripts/fupa-review-queue.json (MEDIUM confidence for review)
```

**Confidence Scoring:**

| Factors Matched | Score | Confidence | Action |
|-----------------|-------|------------|--------|
| Name + Club + Age | 100 | **HIGH** | Auto-import |
| Name + Club OR Name + Age | 65-75 | **HIGH** | Auto-import |
| Name only (multiple matches) | 25-40 | **MEDIUM** | Manual review required |
| No name matches | 0 | **LOW** | Skip |

**Scoring breakdown:**
- Name match: 25-40 points (exact=40, contains=30, nickname=25)
- Club match: 35 points (any known club matches FuPa career history)
- Age match: 15-25 points (exact year=25, ±1 year=15, ±2 years=5)

**Import Script: `import-fupa-urls.js`**

```bash
# Preview changes
node scripts/import-fupa-urls.js --dry-run

# Import HIGH confidence only (default)
node scripts/import-fupa-urls.js

# Strict mode: require club or age validation
node scripts/import-fupa-urls.js --strict

# Generate CSV for MEDIUM matches review
node scripts/import-fupa-urls.js --review-csv

# Import MEDIUM confidence (after manual review)
node scripts/import-fupa-urls.js --include-medium
```

**Name Matching Features:**
- **Umlaut normalization**: ö→oe, ä→ae, ü→ue, ß→ss
- **Middle names**: "Bo Drath" matches "Bo Börge Drath"
- **Nicknames**: Maximilian↔Max, Alexander↔Alex, etc.
- **Asterisk cleanup**: Removes `*` from database names

### Fixing Wrong Profile Matches

When an incorrect FuPa profile is linked (discovered during stats review or athlete feedback):

**Signs of a Wrong Profile:**

| Indicator | Description |
|-----------|-------------|
| **Wrong clubs** | Stats show clubs athlete never played for |
| **Wrong age** | Profile DOB doesn't match athlete's |
| **Wrong position** | GK profile linked to a forward |
| **No relevant seasons** | Stats from years athlete wasn't active |

**Step 1: Find the Correct URL**

1. Go to FuPa: https://www.fupa.net
2. Search with context: `[First Name] [Last Name] [Known Club]`
3. Verify the profile matches DOB, career history, and position

**Step 2: Update the Database**

```sql
-- Update the URL and clear scrape timestamp
UPDATE athletes
SET
  home_statistics_url = 'https://www.fupa.net/player/CORRECT-SLUG',
  stats_last_scraped_at = NULL  -- Allows re-scraping
WHERE id = 'athlete-uuid-here';

-- Delete old incorrect stats
DELETE FROM athlete_season_stats
WHERE athlete_id = 'athlete-uuid-here';
```

**Step 3: Re-scrape Stats**

```bash
# Option 1: Firecrawl
curl -X POST 'https://wwomwawpxmkrykybpqok.supabase.co/functions/v1/batch-scrape-fupa' \
  -H 'Content-Type: application/json' \
  -d '{"athleteIds": ["athlete-uuid"]}'

# Option 2: Playwright
node scripts/fupa-stats-scraper.js --athlete-id=athlete-uuid
```

---

## 2. Transfermarkt (Austrian/Professional)

> For players from Austria or those with professional/semi-professional careers tracked on Transfermarkt.

### When to Use

- Austrian players (Regionalliga Salzburg, etc.)
- Players with Transfermarkt profiles but no FuPa presence
- Professional/semi-professional players

### URL Format

Transfermarkt URLs should point to the "leistungsdatendetails" (detailed performance) page:

```
https://www.transfermarkt.us/PLAYER-NAME/leistungsdatendetails/spieler/PLAYER_ID
```

### How to Run

```bash
cd /Users/ramon/code/data-ausa/quick-view

# Set service key
export SUPABASE_SERVICE_KEY="your-key-here"

# Scrape all athletes with Transfermarkt URLs
node scripts/transfermarkt-scraper.js

# Scrape specific athlete
node scripts/transfermarkt-scraper.js --athlete-id=uuid-here

# Debug mode (saves screenshots)
node scripts/transfermarkt-scraper.js --debug --headed
```

### Command Line Options

| Flag | Description | Default |
|------|-------------|---------|
| `--athlete-id=UUID` | Scrape specific athlete | All with TM URLs |
| `--headed` | Show browser window | Headless |
| `--debug` | Save screenshots to `/tmp/` | Off |

### Goalkeeper Stats Note

For goalkeepers, Transfermarkt shows different columns:
- Goals Conceded instead of Goals Scored
- Clean Sheets instead of Assists

The scraper captures these in the goals/assists columns. When analyzing goalkeeper data, interpret accordingly.

### Example Output

```
[1/2] Christian Sekanina
  URL: https://www.transfermarkt.us/.../519177
  Player: Christian Sekanina
  ✅ Saved 3 seasons
     📚 2022: Unknown - 8G 0⚽ 18🅰️  ← 18 = conceded goals (GK)
     📚 2020: Unknown - 1G 0⚽ 2🅰️
     📚 2019: Unknown - 1G 0⚽ 1🅰️
```

---

## 3. College Stats (US Universities)

> Scrapes US college athletics stats from SIDEARM Sports and PrestoSports platforms.

### Data Flow

```
athletes.college_statistics_url → Playwright scraper → college_season_stats
```

### How to Run

```bash
cd /Users/ramon/code/data-ausa/quick-view

# Set service key
export SUPABASE_SERVICE_KEY="your-service-role-key"

# Scrape remaining athletes (skips already-scraped)
node scripts/college-stats-scraper.js

# Force re-scrape all athletes
node scripts/college-stats-scraper.js --force

# Test with limit
node scripts/college-stats-scraper.js --limit=10 --debug

# Run with visible browser
node scripts/college-stats-scraper.js --headed --limit=5
```

### Platforms Supported

| Platform | Detection | Common Sites |
|----------|-----------|--------------|
| **SIDEARM Sports** | URL contains `/roster/` + numeric ID | D1/D2 schools (bceagles.com, etc.) |
| **PrestoSports** | URL contains `/bios/` | NJCAA/NAIA (prestosports.com hosts) |

### Stats Captured

**Field Players:**
- GP, GS, Goals, Assists, Points, Shots, SOG, Minutes, GWG

**Goalkeepers:**
- GP, GS, Minutes, Saves, Goals Against, GAA, Shutouts

### Transfer Support

Athletes who transfer schools have multiple entries in `athlete_college_urls`:

| Table | Purpose |
|-------|---------|
| `athlete_college_urls` | Multiple URLs per athlete (one per school) |
| `college_season_stats` | Normalized stats (one row per season per school) |

**URL Management:**
- `is_current` flag marks the current school
- `division` auto-detected from URL patterns
- Old schools kept for historical stats

### Gotchas

1. **Nested tabs**: Some SIDEARM sites require clicking Stats tab → Career subtab
2. **No stats found**: Often means freshman or page layout differs
3. **Rate limiting**: 3-second delay between requests to avoid blocks
4. **Duplicate seasons**: Some athletes have two entries for same year (spring/fall)

### Coverage (Jan 2026)

| Metric | Count |
|--------|-------|
| Athletes with URLs | 351 |
| Athletes scraped | 236 (67%) |
| Total season records | 418 |

---

## 4. Pipedrive CRM Sync

> Syncs athlete data from Pipedrive CRM to Supabase, including Person fields and AI-extracted data from notes.

### Data Flow

```
Pipedrive Deals → Match by name → athletes.pipedrive_deal_id
                                        ↓
                             Pipedrive Persons API
                                        ↓
                   ┌────────────────────┴────────────────────┐
                   ↓                                         ↓
          Person Fields                              Notes (text)
   (email, phone, sport, etc.)                            ↓
                   ↓                              Gemini 3 Flash
                   ↓                         (extracts GPA, height, etc.)
                   └────────────────────┬────────────────────┘
                                        ↓
                             Supabase (athletes table)
```

### Scripts

| Script | Purpose |
|--------|---------|
| `scripts/sync-pipedrive.js` | Basic deal sync (links deals to athletes by name) |
| `scripts/sync-pipedrive-full.js` | Full sync with Person fields + AI extraction |
| `scripts/check-pipedrive-fields.js` | Analyze Pipedrive field population rates |

### How to Run

```bash
cd /Users/ramon/code/data-ausa/quick-view

# Full sync (with AI extraction from notes)
node scripts/sync-pipedrive-full.js

# Preview changes without updating
node scripts/sync-pipedrive-full.js --dry-run

# Test with limited athletes
node scripts/sync-pipedrive-full.js --limit=10

# Skip AI extraction (faster, Person fields only)
node scripts/sync-pipedrive-full.js --no-ai

# Force fresh fetch from Pipedrive (ignore cache)
node scripts/sync-pipedrive-full.js --fresh
```

### Field Mappings

**Pipedrive Person → Supabase athletes:**

| Pipedrive Field | Supabase Column |
|-----------------|-----------------|
| `email[0].value` | `email` |
| `phone[0].value` | `phone` |
| `f04cf6ce...` (Age/DOB) | `date_of_birth` |
| `f6f47581...` (Placement Year) | `placement_year` |
| `114820f9...` (Sport) | `sport` |
| `6015949...` (U.S. College Result) | `university_committed` |
| `3249b920...` (SAT Score) | `sat_score` |
| `f497ebb9...` (TOEFL Score) | `toefl_score` |
| `7a38c7d0...` (Highlight Video) | `highlight_video_url` |
| `749cf3e0...` (Instagram) | `instagram_url` |
| `a0d46272...` (Major) | `intended_major` |
| `be402112...` (College Budget) | `budget_notes` |

**AI-Extracted from Notes (Gemini 3 Flash):**

| Extracted Field | Supabase Column |
|-----------------|-----------------|
| GPA | `gpa_overall` |
| Height (cm) | `height_cm` |
| Weight (kg) | `weight_kg` |
| Primary position | `position_primary` |
| Secondary position | `position_secondary` |
| Strong foot | `strong_foot` |
| Max budget | `budget_max` |

### Sync Behavior

- **Never overwrites** existing Supabase data (only fills empty fields)
- **Rate limited**: 100ms Pipedrive, 200ms Gemini, 50ms Supabase
- **Caches** Pipedrive data for 24 hours (use `--fresh` to bypass)
- **Requires** `pipedrive_deal_id` to be set (run basic sync first if needed)

### Pipedrive API Details

- **API Token**: Stored in script
- **Company Domain**: `athletesusa2`
- **Custom fields**: Use SHA-like hashed keys (see field mappings above)

### Gotchas

1. **Person ID format**: Deals return `person_id` as object `{value: 123}`, not integer
2. **Custom field keys**: Pipedrive uses SHA-like hashes for custom field names
3. **Notes format**: Unstructured text, AI extraction may miss edge cases
4. **DOB field**: Pipedrive "Age" field actually stores date of birth
5. **Budget parsing**: AI extracts numeric max from text like "15,000-20,000 EUR"

### Sync Stats (Jan 2025)

- Athletes synced: 819
- Fields populated: 5,475
- AI extractions: 664
- Top fields: email (815), phone (775), intended_major (642), budget (637)

---

## 5. WordPress Profile Scraping

> Scrapes athlete data directly from athletesusa.org WordPress profiles (Ultimate Member plugin).

### Data Flow

```
Supabase (athletes.profile_url) → Fetch HTML → Parse fields → Supabase (athletes)
```

### Scripts

| Script | Purpose | Fields Extracted |
|--------|---------|------------------|
| `scripts/scrape-profile-dob.js` | Extract DOB from profiles | `date_of_birth` |
| `scripts/scrape-profile-height.js` | Extract height from profiles | `height_cm` |

### How to Run

```bash
cd /Users/ramon/code/data-ausa/quick-view

# Preview without updating
node scripts/scrape-profile-dob.js --dry-run

# Test with limited athletes
node scripts/scrape-profile-dob.js --limit=10

# Full run (all athletes with profile_url but missing data)
node scripts/scrape-profile-dob.js

# Height scraping
node scripts/scrape-profile-height.js --limit=10
node scripts/scrape-profile-height.js
```

### Profile Structure

- **URL format**: `https://athletesusa.org/user/[username]/`
- **Plugin**: Ultimate Member
- **Date formats supported**: "January 4, 2008", "04.01.2008", "01/04/2008", "2008-01-04"

### Behavior

- **Only fills empty fields** - never overwrites existing data
- **Rate limited**: 1 request/second to be respectful
- **Idempotent**: Safe to re-run (skips athletes who already have data)

### Scrape Results (Jan 2025)

| Field | Before | After | Extracted |
|-------|--------|-------|-----------|
| `date_of_birth` | 48% (490) | 70% (715) | +225 |
| `height_cm` | 44% (448) | 59% (604) | +156 |

### Gotchas

1. **Privacy settings**: Some profiles don't display DOB publicly (~40% extraction rate)
2. **Date parsing**: Multiple formats supported, but edge cases may exist
3. **Profile URL required**: Athletes without `profile_url` cannot be scraped
4. **HTML entity encoding**: WordPress encodes quotes as `&#039;` and `&quot;` - scraper decodes these
5. **Stale profile URLs**: ~70% of profile URLs return 404 (deleted accounts, username changes)

---

## 6. AI Summary Generation

> Generates marketing summaries for athletes using Gemini 2.0 Flash. Creates coach-ready descriptions highlighting athlete potential, key strengths, and data gaps.

### Data Flow

```
Supabase (athlete profile data) → Gemini 2.0 Flash → Supabase (ai_* fields)
```

### How to Run

```bash
cd /Users/ramon/code/data-ausa/quick-view

# Preview without updating
node scripts/generate-ai-summaries.js --dry-run

# Test with limited athletes
node scripts/generate-ai-summaries.js --limit=10

# Full run (athletes without summaries)
node scripts/generate-ai-summaries.js

# Force regenerate all summaries
node scripts/generate-ai-summaries.js --force
```

### Output Fields

| Field | Type | Purpose |
|-------|------|---------|
| `ai_quick_summary` | TEXT | 2-3 sentence marketing paragraph for coaches |
| `ai_summary_strengths` | TEXT[] | Array of key strengths (e.g., "International experience", "D1 prospect") |
| `ai_summary_gaps` | TEXT[] | Array of missing data (e.g., "No highlight video", "Academic records needed") |
| `ai_summary_generated_at` | TIMESTAMPTZ | Timestamp of last generation |

### Gemini Prompt Structure

The script sends athlete data to Gemini with a structured prompt requesting:
1. A 2-3 sentence marketing summary
2. An array of 3-5 key strengths
3. An array of data gaps needing attention

**Input data used:**
- Name, age, position, sport
- Height, weight
- Academic scores (GPA, SAT, TOEFL)
- Division predictions
- Current stats

### Behavior

- **Only fills empty fields** by default (use `--force` to regenerate)
- **Rate limited**: 250ms between Gemini calls (4 req/sec)
- **JSON parsing**: Extracts structured data from Gemini text response
- **Caching**: Results stored in Supabase to avoid redundant API calls

### Generation Results (Jan 2025)

| Metric | Before | After | Change |
|--------|--------|-------|--------|
| `ai_quick_summary` | 1% (11) | 99% (1011) | +1000 |

### Gotchas

1. **Gemini rate limits**: Script respects 4 req/sec limit
2. **JSON extraction**: Uses regex to extract JSON from Gemini text response
3. **Empty profiles**: Athletes with minimal data get generic summaries

---

## Database Schema Reference

### `athlete_season_stats` (FuPa/Transfermarkt)

Stores German/Austrian league stats - one row per team per season.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `athlete_id` | UUID | FK to athletes.id |
| `season_year` | INT | Year (e.g., 2025 for 24/25 season) |
| `club_name` | TEXT | Team name |
| `league_name` | TEXT | League + season (e.g., "Landesliga 24/25") |
| `games_played` | INT | Total appearances |
| `goals` | INT | Goals scored |
| `assists` | INT | Assists |
| `minutes_played` | INT | Minutes (often 0) |
| `stats_url` | TEXT | Source URL |
| `is_pre_college` | BOOLEAN | TRUE = before placement, FALSE = after, NULL = unknown |
| `created_at` | TIMESTAMP | When scraped |

**Data Model:**
```
One athlete can have multiple rows:
├── 2025: Club A - Landesliga (15 games, 3 goals)
├── 2025: Club B - Oberliga (8 games, 1 goal)  ← Transfer mid-season
├── 2024: Club A - Landesliga (22 games, 7 goals)
└── 2023: Club A U19 - Landesliga (18 games, 5 goals)
```

**Key principle**: One row per team per season (preserves transfer history).

### `college_season_stats` (US Colleges)

Stores US college stats - normalized format with one row per athlete per season.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `athlete_id` | UUID | FK to athletes.id |
| `season_year` | INT | Year (e.g., 2024) |
| `school_name` | TEXT | University name |
| `division` | TEXT | D1, D2, D3, NAIA, NJCAA |
| `gp` | INT | Games played |
| `gs` | INT | Games started |
| `goals` | INT | Goals scored |
| `assists` | INT | Assists |
| `points` | INT | Total points |
| `shots` | INT | Shots taken |
| `sog` | INT | Shots on goal |
| `minutes` | INT | Minutes played |
| `gwg` | INT | Game-winning goals |
| `is_goalkeeper` | BOOLEAN | GK-specific stats flag |
| `saves` | INT | GK: Saves |
| `goals_against` | INT | GK: Goals against |
| `gaa` | DECIMAL | GK: Goals against average |
| `shutouts` | INT | GK: Clean sheets |
| `created_at` | TIMESTAMP | When scraped |

### `athlete_college_urls` (Transfer Support)

Tracks multiple college URLs per athlete (for transfers).

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `athlete_id` | UUID | FK to athletes.id |
| `school_name` | TEXT | University name |
| `stats_url` | TEXT | Profile/stats URL |
| `division` | TEXT | D1, D2, D3, NAIA, NJCAA |
| `is_current` | BOOLEAN | Currently at this school |
| `created_at` | TIMESTAMP | When added |

### Source Tracking Columns (on `athletes`)

| Column | Type | Description |
|--------|------|-------------|
| `field_sources` | JSONB | Maps field → source (e.g., `{"email": "pipedrive"}`) |
| `field_updated_at` | JSONB | Maps field → timestamp |

### `scrape_logs` (Debug History)

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `athlete_id` | UUID | FK to athletes.id |
| `url` | TEXT | URL scraped |
| `status` | TEXT | success, error, no_data |
| `stats_found` | INT | Number of seasons found |
| `error_message` | TEXT | Error details if failed |
| `created_at` | TIMESTAMP | When scraped |

---

## Troubleshooting

### FuPa Issues

**"Firecrawl error: 402"**
- **Cause**: API credits exhausted
- **Solution**: Top up credits at firecrawl.dev OR use Playwright backup

**"No seasons found"**
- **Cause**: Player has no stats on FuPa, or page structure changed
- **Solution**: Check URL manually, run with `--debug` to see screenshot

**"Timeout" errors**
- **Cause**: Network issues or FuPa slow response
- **Solution**: Retry, use `--headed` to watch, check if FuPa is accessible

**Duplicate season entries**
- **Cause**: Player played for multiple teams in same season
- **This is expected behavior** - we preserve granularity

### College Stats Issues

**"No stats table found"**
- **Cause**: Different page layout, player is a freshman, or protected page
- **Solution**: Check URL manually, may need manual entry

**"Constraint violation on season"**
- **Cause**: Duplicate season entry (spring/fall in same year)
- **Solution**: Check for existing entries before insert

### Pipedrive Issues

**"Person not found"**
- **Cause**: Deal exists but no person linked
- **Solution**: Link person to deal in Pipedrive UI

**"AI extraction returned empty"**
- **Cause**: Notes field is empty or unstructured
- **Solution**: Normal - AI only extracts from notes with actual content

### WordPress Issues

**"404 on profile URL"**
- **Cause**: User deleted account or changed username (~70% of profiles)
- **Solution**: Update profile_url in database if new URL is known

**"No DOB found"**
- **Cause**: Privacy setting hides DOB on profile
- **Solution**: Normal - ~40% of profiles have hidden DOB

### AI Summary Issues

**"Rate limit exceeded"**
- **Cause**: Too many rapid requests to Gemini
- **Solution**: Script has built-in delays, wait and retry

**"JSON parse error"**
- **Cause**: Gemini response wasn't valid JSON
- **Solution**: Script handles this gracefully, athlete skipped

---

## Maintenance Queries

### Checking Pipeline Status

```sql
-- FuPa: Athletes with URLs but no stats (need scraping)
SELECT COUNT(*) FROM athletes a
LEFT JOIN athlete_season_stats s ON s.athlete_id = a.id
WHERE a.home_statistics_url LIKE '%fupa.net%'
  AND s.id IS NULL;

-- College: Athletes with URLs but no stats
SELECT COUNT(*) FROM athletes a
LEFT JOIN college_season_stats s ON s.athlete_id = a.id
WHERE a.college_statistics_url IS NOT NULL
  AND s.id IS NULL;

-- Recent scrape activity
SELECT
  DATE(stats_last_scraped_at) as date,
  COUNT(*) as athletes_scraped
FROM athletes
WHERE stats_last_scraped_at IS NOT NULL
GROUP BY DATE(stats_last_scraped_at)
ORDER BY date DESC
LIMIT 10;

-- Data coverage summary
SELECT
  COUNT(*) as total,
  COUNT(home_statistics_url) as has_fupa_url,
  COUNT(college_statistics_url) as has_college_url,
  COUNT(ai_quick_summary) as has_ai_summary,
  COUNT(pipedrive_deal_id) as has_pipedrive
FROM athletes
WHERE deleted_at IS NULL;
```

### Re-scraping Athletes

```sql
-- Clear FuPa scraped flag to re-scrape
UPDATE athletes
SET stats_last_scraped_at = NULL
WHERE id = 'athlete-uuid-here';

-- Clear college scraped flag
UPDATE athletes
SET college_stats_scraped_at = NULL
WHERE id = 'athlete-uuid-here';

-- Clear AI summary to regenerate
UPDATE athletes
SET ai_quick_summary = NULL,
    ai_summary_strengths = NULL,
    ai_summary_gaps = NULL,
    ai_summary_generated_at = NULL
WHERE id = 'athlete-uuid-here';
```

---

## Quick Commands Cheat Sheet

```bash
# === SETUP ===
export SUPABASE_SERVICE_KEY="your-service-role-key"
cd /Users/ramon/code/data-ausa/quick-view

# === FUPA: URL LOOKUP ===
node scripts/fupa-bulk-lookup.js --limit=20
node scripts/import-fupa-urls.js --dry-run
node scripts/import-fupa-urls.js

# === FUPA: FIRECRAWL (Primary) ===
curl -X POST 'https://wwomwawpxmkrykybpqok.supabase.co/functions/v1/batch-scrape-fupa' \
  -H 'Content-Type: application/json' -d '{"limit": 20}'

# === FUPA: PLAYWRIGHT (Backup) ===
node scripts/fupa-stats-scraper.js --limit=5
node scripts/fupa-stats-scraper.js

# === TRANSFERMARKT ===
node scripts/transfermarkt-scraper.js
node scripts/transfermarkt-scraper.js --debug --headed

# === COLLEGE STATS ===
node scripts/college-stats-scraper.js --limit=10
node scripts/college-stats-scraper.js --force

# === PIPEDRIVE SYNC ===
node scripts/sync-pipedrive-full.js --dry-run
node scripts/sync-pipedrive-full.js
node scripts/sync-pipedrive-full.js --no-ai

# === WORDPRESS PROFILES ===
node scripts/scrape-profile-dob.js --limit=10
node scripts/scrape-profile-dob.js
node scripts/scrape-profile-height.js

# === AI SUMMARIES ===
node scripts/generate-ai-summaries.js --limit=10
node scripts/generate-ai-summaries.js
node scripts/generate-ai-summaries.js --force
```

---

## Files Reference

```
quick-view/
├── scripts/
│   ├── DATA-PIPELINES.md            # THIS DOCUMENTATION
│   │
│   ├── # FuPa/Transfermarkt Scrapers
│   ├── fupa-stats-scraper.js        # FuPa Playwright scraper
│   ├── transfermarkt-scraper.js     # Transfermarkt Playwright scraper
│   ├── fupa-bulk-lookup.js          # URL lookup (v2 with smart matching)
│   ├── import-fupa-urls.js          # URL import with validation
│   ├── fix-jan-schroeder-url.js     # Example URL fix script
│   │
│   ├── # College Stats
│   ├── college-stats-scraper.js     # US college Playwright scraper
│   │
│   ├── # Pipedrive Sync
│   ├── sync-pipedrive.js            # Basic deal sync
│   ├── sync-pipedrive-full.js       # Full sync with AI extraction
│   ├── check-pipedrive-fields.js    # Field analysis
│   │
│   ├── # WordPress Scraping
│   ├── scrape-profile-dob.js        # DOB extraction
│   ├── scrape-profile-height.js     # Height extraction
│   │
│   ├── # AI Generation
│   ├── generate-ai-summaries.js     # Gemini summary generation
│   │
│   ├── # Output Files (gitignored)
│   ├── names-to-lookup.json         # Input: athletes to lookup
│   ├── fupa-results.json            # Output: lookup results
│   ├── fupa-review-queue.json       # Output: MEDIUM matches for review
│   ├── fupa-scrape-results.json     # Stats scrape results
│   └── debug/                       # Debug screenshots
│
└── supabase/
    └── functions/
        └── batch-scrape-fupa/       # Firecrawl Edge Function
            └── index.ts
```

---

## Version History

| Date | Change |
|------|--------|
| **Jan 2026** | **Unified DATA-PIPELINES.md** - Consolidated all 6 pipelines into single document |
| Jan 2026 | **Source Tracking System** - Added `field_sources` and `field_updated_at` columns |
| Jan 2026 | **Deduplication System** - Added `dedup_hash` with unique index |
| Jan 2026 | **Wrong Profile Fix Guide** - Added process for fixing incorrect FuPa matches |
| Jan 2026 | **v2 Smart Matching** - Multi-factor validation (name + club + age) |
| Jan 2026 | **100% FuPa coverage** - 287 athletes, 2,505 seasons scraped |
| Jan 2026 | **Transfermarkt scraper** - Added Playwright scraper for TM profiles |
| Jan 2025 | **AI Summary Generation** - 99% coverage (1,011 athletes) |
| Jan 2025 | **Pipedrive Full Sync** - AI extraction from notes via Gemini |
| Jan 2025 | **WordPress Scraping** - DOB +225, Height +156 extracted |
| Dec 2024 | **College Stats Pipeline** - SIDEARM + PrestoSports support |
| Dec 2024 | **Transfer Support** - Multiple college URLs per athlete |
| Dec 2024 | Improved name matching (umlauts, nicknames) |
| Dec 2025 | Initial Firecrawl integration |
