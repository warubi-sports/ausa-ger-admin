# Stats Scraping Pipeline (FuPa + Transfermarkt)

> **Note**: This document is now part of [DATA-PIPELINES.md](./DATA-PIPELINES.md).
> For the complete, unified documentation covering all 6 data import pipelines, see DATA-PIPELINES.md.
> The content below is kept for backward compatibility.

---

> Complete documentation for scraping German/Austrian football stats from fupa.net and transfermarkt.com

---

## Overview

This pipeline scrapes player statistics from [FuPa.net](https://www.fupa.net) (German amateur football database) and stores them in Supabase for the Athletes USA recruitment platform.

### Data Flow

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Google Sheet   │────▶│    Supabase      │────▶│   FuPa.net      │
│  (FuPa URLs)    │     │  athletes table  │     │  (stats source) │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                               │                         │
                               │    ┌────────────────────┘
                               │    │
                               ▼    ▼
                        ┌──────────────────┐
                        │ athlete_season_  │
                        │     stats        │
                        └──────────────────┘
```

### Scraping Methods

| Source | Method | Use Case | Cost |
|--------|--------|----------|------|
| **FuPa** | Firecrawl | Normal operations, API credits available | ~$0.01/page |
| **FuPa** | Playwright | Credits exhausted, bulk imports | Free |
| **Transfermarkt** | Playwright | Austrian/professional players | Free |

---

## Quick Start

### Prerequisites

```bash
# Install dependencies (from quick-view root)
npm install

# Playwright browser (one-time)
npx playwright install chromium
```

### Environment Variables

```bash
# For Playwright scraper (scripts/)
export SUPABASE_SERVICE_KEY="your-service-role-key"

# For Firecrawl Edge Function (set in Supabase dashboard)
# FIRECRAWL_API_KEY
# SUPABASE_SERVICE_ROLE_KEY
```

---

## Method 1: Firecrawl (Primary)

Uses the `batch-scrape-fupa` Edge Function with Firecrawl's AI extraction.

### When to Use
- Regular operations with API credits available
- Smaller batches (5-20 athletes)
- When you need reliable AI-powered extraction

### How to Run

```bash
# Scrape 10 athletes
curl -X POST 'https://wwomwawpxmkrykybpqok.supabase.co/functions/v1/batch-scrape-fupa' \
  -H 'Content-Type: application/json' \
  -d '{"limit": 10}'
```

### Response Format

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

### Error Codes

| Code | Meaning | Solution |
|------|---------|----------|
| 402 | Payment required | Top up Firecrawl credits |
| 429 | Rate limit exceeded | Wait and retry, or use Playwright |
| 500 | Server error | Check logs, retry |

---

## Method 2: Playwright (Backup)

Local browser automation - no API costs.

### When to Use
- Firecrawl credits exhausted
- Large bulk imports (100+ athletes)
- Testing/debugging extraction

### How to Run

```bash
cd /Users/ramon/Documents/code/data-ausa/quick-view

# Set service key
export SUPABASE_SERVICE_KEY="your-key-here"

# Test with 5 athletes first
node scripts/fupa-stats-scraper.js --limit=5

# Run full batch (all athletes needing stats)
node scripts/fupa-stats-scraper.js

# Debug mode (saves screenshots)
node scripts/fupa-stats-scraper.js --limit=3 --debug --headed
```

### Command Line Options

| Flag | Description | Default |
|------|-------------|---------|
| `--limit=N` | Process only N athletes | All |
| `--headed` | Show browser window | Headless |
| `--debug` | Save screenshots to `scripts/debug/` | Off |
| `--dry-run` | Extract but don't save to DB | Off |

### Output Files

| File | Purpose |
|------|---------|
| `scripts/fupa-scrape-results.json` | Final results |
| `scripts/fupa-scrape-progress.json` | Progress (saved every 10) |
| `scripts/debug/*.png` | Screenshots (if --debug) |

---

## Method 3: Transfermarkt (Playwright)

For players from Austria or those with professional/semi-professional careers tracked on Transfermarkt.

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
cd /Users/ramon/Documents/code/data-ausa/quick-view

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

## Database Schema

### `athlete_season_stats` Table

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
| `stats_url` | TEXT | Source FuPa URL |
| `is_pre_college` | BOOLEAN | TRUE = before placement, FALSE = after, NULL = unknown |
| `created_at` | TIMESTAMP | When scraped |

### Pre-College Flag for ML Training

The `is_pre_college` column enables training ML models on pre-placement stats:

```sql
-- Get pre-college stats for ML training
SELECT * FROM athlete_season_stats
WHERE is_pre_college = true;

-- Compare pre-college stats between D1 and D2 placements
SELECT
  a.university_division,
  AVG(s.goals) as avg_goals,
  AVG(s.games_played) as avg_games
FROM athlete_season_stats s
JOIN athletes a ON a.id = s.athlete_id
WHERE s.is_pre_college = true
  AND a.process_status = 'Placed'
GROUP BY a.university_division;
```

### Data Model

```
One athlete can have multiple rows:
├── 2025: Club A - Landesliga (15 games, 3 goals)
├── 2025: Club B - Oberliga (8 games, 1 goal)  ← Transfer mid-season
├── 2024: Club A - Landesliga (22 games, 7 goals)
└── 2023: Club A U19 - Landesliga (18 games, 5 goals)
```

**Key principle**: One row per team per season (preserves transfer history).

---

## URL Lookup Pipeline (v2 - Smart Matching)

Before scraping stats, you need FuPa profile URLs for each athlete.

### Script: `fupa-bulk-lookup.js`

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

### Confidence Scoring (v2)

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

### New Command Line Options

| Flag | Description |
|------|-------------|
| `--input=FILE` | Input JSON file |
| `--output=FILE` | Output JSON file |
| `--review=FILE` | Review queue JSON file |
| `--strict` | Only output HIGH confidence with club/age validation |
| `--no-extract` | Skip profile extraction (faster, less accurate) |
| `--headed` | Show browser window |
| `--debug` | Save screenshots |

### Input Format

The input file now supports additional context for better matching:

```json
[
  {
    "name": "Jan Schröder",
    "id": "381153f1-06c0-42d3-ad72-ae86f485f2ca",
    "dateOfBirth": "2003-04-15",
    "knownClubs": ["Eintracht Frankfurt", "Karbener SV"]
  },
  {
    "name": "Max Mustermann"
  }
]
```

When context is provided:
- Multiple search results are checked (up to 3 candidates)
- Each candidate's profile is visited to extract DOB and clubs
- Candidates are scored and ranked by match quality
- Best match is selected based on score

### Name Matching Features

- **Umlaut normalization**: ö→oe, ä→ae, ü→ue, ß→ss
- **Middle names**: "Bo Drath" matches "Bo Börge Drath"
- **Nicknames**: Maximilian↔Max, Alexander↔Alex, etc.
- **Asterisk cleanup**: Removes `*` from database names

### Import Script: `import-fupa-urls.js`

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

### Review Workflow for MEDIUM Confidence

1. **Run lookup with context:**
   ```bash
   node scripts/fupa-bulk-lookup.js --output=fupa-results.json
   ```

2. **Generate review CSV:**
   ```bash
   node scripts/import-fupa-urls.js --review-csv
   # Creates fupa-review-queue.csv
   ```

3. **Review in spreadsheet:**
   - Open `fupa-review-queue.csv`
   - Check each URL manually
   - Mark correct/incorrect

4. **Import verified matches:**
   ```bash
   # Edit fupa-results.json to remove incorrect matches
   # Then import with --include-medium
   node scripts/import-fupa-urls.js --include-medium
   ```

### Known Limitations (Much Reduced in v2)

| Scenario | v1 Risk | v2 Risk | Notes |
|----------|---------|---------|-------|
| Common names | HIGH | LOW | DOB + club context disambiguates |
| Player vs Coach | HIGH | MEDIUM | Profile extraction shows career history |
| Recent transfers | MEDIUM | LOW | Club history checked against all clubs |
| No context provided | HIGH | HIGH | Falls back to v1 behavior |

### Manual URL Verification

When MEDIUM confidence results need verification:

1. **Quick check** - Open URL in browser, verify:
   - Age matches athlete (~18-22 for college recruits)
   - Position matches (Mittelfeld, Abwehr, Sturm, etc.)
   - League level makes sense (youth Bundesliga, Regionalliga, Oberliga)
   - Has actual game stats (not 0 games)

2. **If wrong profile found** - Search FuPa manually:
   - Go to https://www.fupa.net
   - Search for athlete name
   - Look for correct age/club combination
   - Copy the correct URL

3. **Update database:**
   ```sql
   UPDATE athletes
   SET home_statistics_url = 'https://www.fupa.net/player/correct-slug'
   WHERE id = 'athlete-uuid';
   ```

---

## Fixing Wrong Profile Matches

When an incorrect FuPa profile is linked to an athlete (discovered during stats review or athlete feedback), follow this process:

### Signs of a Wrong Profile

| Indicator | Description |
|-----------|-------------|
| **Wrong clubs** | Stats show clubs athlete never played for |
| **Wrong age** | Profile DOB doesn't match athlete's |
| **Wrong position** | GK profile linked to a forward |
| **No relevant seasons** | Stats from years athlete wasn't active |

### Step 1: Find the Correct URL

1. **Go to FuPa**: https://www.fupa.net
2. **Search with context**: `[First Name] [Last Name] [Known Club]`
   - Example: "Jan Schröder Eintracht Frankfurt"
3. **Verify the profile**:
   - DOB matches athlete's date of birth
   - Career history includes known clubs (youth teams, current team)
   - Position makes sense

### Step 2: Update the Database

**Option A: SQL Editor (quick fix)**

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

**Option B: Create a fix script (for tracking/rollback)**

```bash
# Copy the template
cp scripts/fix-jan-schroeder-url.js scripts/fix-[athlete-name]-url.js

# Edit with correct values
# - ATHLETE_ID
# - WRONG_URL (for verification)
# - CORRECT_URL

# Run with service key
SUPABASE_SERVICE_KEY="key" node scripts/fix-[athlete-name]-url.js
```

### Step 3: Re-scrape Stats

After fixing the URL, trigger a new scrape:

```bash
# Option 1: Firecrawl
curl -X POST 'https://wwomwawpxmkrykybpqok.supabase.co/functions/v1/batch-scrape-fupa' \
  -H 'Content-Type: application/json' \
  -d '{"athleteIds": ["athlete-uuid"]}'

# Option 2: Playwright (if Firecrawl unavailable)
node scripts/fupa-stats-scraper.js --athlete-id=athlete-uuid
```

### Example: Jan Schröder Fix

**Problem**: URL pointed to wrong player (Riepsdorf) instead of Eintracht Frankfurt player.

| Field | Wrong Value | Correct Value |
|-------|-------------|---------------|
| URL | `.../jan-schroeder-2023879` | `.../nv-jan-schroeder-1425023` |
| Profile DOB | Unknown | April 15, 2003 |
| Clubs shown | Riepsdorf | Karbener SV → Eintracht Frankfurt |

**Fix applied**:
```sql
UPDATE athletes
SET home_statistics_url = 'https://www.fupa.net/player/nv-jan-schroeder-1425023',
    stats_last_scraped_at = NULL
WHERE id = '381153f1-06c0-42d3-ad72-ae86f485f2ca';
```

### Preventing Future Wrong Matches

1. **Always provide context** when looking up URLs:
   ```json
   {
     "name": "Jan Schröder",
     "dateOfBirth": "2003-04-15",
     "knownClubs": ["Eintracht Frankfurt", "Karbener SV"]
   }
   ```

2. **Use strict mode** for imports:
   ```bash
   node scripts/import-fupa-urls.js --strict
   ```

3. **Review MEDIUM confidence matches** before importing:
   ```bash
   node scripts/import-fupa-urls.js --review-csv
   # Check fupa-review-queue.csv manually
   ```

---

## Troubleshooting

### "Firecrawl error: 402"

**Cause**: API credits exhausted

**Solution**:
1. Top up credits at [firecrawl.dev](https://firecrawl.dev)
2. Or use Playwright backup: `node scripts/fupa-stats-scraper.js`

### "No seasons found"

**Cause**: Player has no stats on FuPa, or page structure changed

**Solution**:
1. Check the URL manually in browser
2. Run with `--debug` to see screenshot
3. Some players genuinely have no recorded stats

### "Timeout" errors

**Cause**: Network issues or FuPa slow response

**Solution**:
1. Retry the batch
2. Use `--headed` to watch what's happening
3. Check if FuPa is accessible in browser

### Duplicate season entries

**Cause**: Player played for multiple teams in same season

**This is expected behavior** - we preserve granularity for college coaches.

---

## Maintenance

### Checking Scrape Status

```sql
-- Athletes with URLs but no stats (need scraping)
SELECT COUNT(*) FROM athletes a
LEFT JOIN athlete_season_stats s ON s.athlete_id = a.id
WHERE a.home_statistics_url LIKE '%fupa.net%'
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

-- Stats coverage summary
SELECT
  CASE WHEN s.id IS NOT NULL THEN 'Has Stats' ELSE 'No Stats' END as status,
  COUNT(*) as count
FROM athletes a
LEFT JOIN athlete_season_stats s ON s.athlete_id = a.id
WHERE a.home_statistics_url IS NOT NULL
GROUP BY status;
```

### Re-scraping Athletes

To re-scrape an athlete (e.g., after season update):

```sql
-- Clear the scraped flag to re-scrape
UPDATE athletes
SET stats_last_scraped_at = NULL
WHERE id = 'athlete-uuid-here';
```

Then run the scraper again - it will pick up athletes with `stats_last_scraped_at = NULL`.

---

## Files Reference

```
quick-view/
├── scripts/
│   ├── fupa-stats-scraper.js       # FuPa Playwright scraper
│   ├── transfermarkt-scraper.js    # Transfermarkt Playwright scraper
│   ├── fupa-bulk-lookup.js         # URL lookup (v2 with smart matching)
│   ├── import-fupa-urls.js         # URL import with validation
│   ├── fix-jan-schroeder-url.js    # Example URL fix script
│   ├── test-fupa-extract.js        # Quick extraction test
│   ├── FUPA-SCRAPING.md            # This documentation
│   ├── names-to-lookup.json        # Input: athletes to lookup
│   ├── fupa-results.json           # Output: lookup results
│   ├── fupa-review-queue.json      # Output: MEDIUM matches for review
│   ├── fupa-review-queue.csv       # Output: CSV for manual review
│   └── fupa-scrape-results.json    # Stats scrape results
│
└── supabase/
    └── functions/
        └── batch-scrape-fupa/      # Firecrawl Edge Function
            └── index.ts
```

---

## Version History

| Date | Change |
|------|--------|
| Jan 2026 | **Wrong Profile Fix Guide** - Added "Fixing Wrong Profile Matches" section with step-by-step process |
| Jan 2026 | **v2 Smart Matching** - Multi-factor validation (name + club + age) to prevent wrong profiles |
| Jan 2026 | **Profile extraction** - Extracts DOB and clubs from FuPa profiles for validation |
| Jan 2026 | **Confidence scoring** - 0-100 score based on validation factors |
| Jan 2026 | **Review queue** - MEDIUM confidence matches exported for manual review |
| Jan 2026 | **Documented lookup limitations** - Added manual verification guidance |
| Jan 2026 | **Transfermarkt scraper** - Added Playwright scraper for TM profiles |
| Jan 2026 | **100% coverage** - 287 athletes, 2,505 seasons scraped |
| Jan 2026 | **Full career history** - Removed 6-season limit, captures ALL seasons |
| Jan 2026 | **Pre-college flag** - Added `is_pre_college` column for ML training |
| Jan 2026 | Added Playwright backup scraper |
| Dec 2025 | Improved name matching (umlauts, nicknames) |
| Dec 2025 | Initial Firecrawl integration |

---

## Quick Commands Cheat Sheet

```bash
# === SETUP ===
export SUPABASE_SERVICE_KEY="your-service-role-key"

# === URL LOOKUP (v2 with Smart Matching) ===
# Find FuPa URLs with validation
node scripts/fupa-bulk-lookup.js --limit=20

# Import HIGH confidence results only
node scripts/import-fupa-urls.js --dry-run      # Preview
node scripts/import-fupa-urls.js                # Apply

# Strict mode (require club/age validation)
node scripts/import-fupa-urls.js --strict

# Generate review CSV for MEDIUM matches
node scripts/import-fupa-urls.js --review-csv

# === FIX WRONG URLS ===
# Fix Jan Schröder's URL (example)
SUPABASE_SERVICE_KEY="key" node scripts/fix-jan-schroeder-url.js

# === FUPA: FIRECRAWL (Primary) ===
curl -X POST 'https://wwomwawpxmkrykybpqok.supabase.co/functions/v1/batch-scrape-fupa' \
  -H 'Content-Type: application/json' -d '{"limit": 20}'

# === FUPA: PLAYWRIGHT (Backup) ===
node scripts/fupa-stats-scraper.js              # Full scrape
node scripts/fupa-stats-scraper.js --limit=5    # Test run
node scripts/fupa-stats-scraper.js --debug      # With screenshots

# === TRANSFERMARKT ===
node scripts/transfermarkt-scraper.js           # All TM athletes
node scripts/transfermarkt-scraper.js --debug   # With screenshots

# === STATUS CHECK ===
# See current coverage (run in Supabase SQL editor)
SELECT COUNT(DISTINCT athlete_id) as athletes, COUNT(*) as seasons
FROM athlete_season_stats;
```
