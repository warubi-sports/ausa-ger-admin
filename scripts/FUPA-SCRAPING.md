# Stats Scraping Pipeline (FuPa + Transfermarkt)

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

## URL Lookup Pipeline

Before scraping stats, you need FuPa profile URLs for each athlete.

### Script: `fupa-bulk-lookup.js`

Searches FuPa for player profiles and returns URLs with confidence scores.

```bash
# Create input file
echo '[{"name": "Max Mustermann", "id": "optional-db-id"}]' > scripts/names-to-lookup.json

# Run lookup
node scripts/fupa-bulk-lookup.js --limit=10

# Results saved to scripts/fupa-results.json
```

### Confidence Levels

| Level | Meaning | Action |
|-------|---------|--------|
| **HIGH** | Single match or exact name | Auto-import |
| **MEDIUM** | Multiple matches, one has URL | Review recommended |
| **LOW** | No matches or too many | Manual lookup |

### Name Matching Features

- **Umlaut normalization**: ö→oe, ä→ae, ü→ue, ß→ss
- **Middle names**: "Bo Drath" matches "Bo Börge Drath"
- **Nicknames**: Maximilian↔Max, Alexander↔Alex, etc.
- **Asterisk cleanup**: Removes `*` from database names

### Known Limitations

**The lookup script clicks the FIRST search result** - it does not rank results by relevance. This causes wrong matches when:

| Scenario | Risk | Recommendation |
|----------|------|----------------|
| Common names (Johannes, Max, etc.) | HIGH | Always verify MEDIUM confidence results |
| Name exists as player AND coach | HIGH | Check profile shows player stats, not "Co-Trainer" |
| Player transferred recently | MEDIUM | Verify current club matches |
| Unique names | LOW | Usually safe to auto-import |

**Example of what goes wrong:** A search for "Dan Karsten" might return:
1. Dan Karsten (Co-Trainer, age 40) ← Script picks this first result
2. Daniel Karsten (Player, age 20) ← This is who we actually wanted
3. Dan Karsten (Referee, age 35)

**Future improvement idea:** Add metadata filtering (birth year, club, position) to rank results.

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
│   ├── fupa-bulk-lookup.js         # URL lookup script
│   ├── test-fupa-extract.js        # Quick extraction test
│   ├── FUPA-SCRAPING.md            # This documentation
│   ├── fupa-results.json           # URL lookup results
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

# === URL LOOKUP ===
# Find FuPa URLs for athletes
node scripts/fupa-bulk-lookup.js --limit=20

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
