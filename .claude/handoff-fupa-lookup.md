# Handoff: Bulk FuPa URL Lookup

> **Resume prompt:** "Continue the bulk FuPa URL lookup from the handoff document"

## Goal

Find FuPa.net player profile URLs for ~500 German athletes and update Supabase `athletes.home_statistics_url` field.

## Current State

- **1,019 total athletes** in Supabase
- **45 have FuPa URLs** (4.4%)
- **~500 names** provided to prioritize

## Key Discovery: Google Doesn't Work

FuPa is NOT indexed by Google. `site:fupa.net/player "Name"` returns nothing. Must use browser automation or direct FuPa search.

## Progress So Far (7 names searched)

| Name | FuPa URL | Confidence |
|------|----------|------------|
| Barnabas Blase | `https://www.fupa.net/player/nv-barnabas-blase-760257` | HIGH |
| Tilman Schinzel | `https://www.fupa.net/player/tilman-schinzel-1150915` | HIGH |
| Johannes Pex | `https://www.fupa.net/player/johannes-pex-413260` | HIGH |
| Luca Dähn | `https://www.fupa.net/player/luca-daehn-351382` | HIGH |
| Benjamin Pelz | Multiple matches (3 results) | MEDIUM - needs review |
| Niklas Höner | `https://www.fupa.net/player/niklas-hoener-1029074` | MEDIUM - 4 matches |
| Julian Hodek | Not found | LOW |

**URLs not yet saved to database** - waiting for batch update.

## Confidence Scoring

- **HIGH**: Single exact match → auto-update
- **MEDIUM**: Multiple matches → flag for review
- **LOW**: Not found or partial match → skip or manual

## Browser Search Workflow

```
1. Navigate to https://www.fupa.net/search
2. Click search box (coords ~620, 93)
3. Type name (use non-umlaut version if needed: ö→o, ä→a, ü→u)
4. Wait 2 seconds for results
5. If single match → click → capture URL from tab
6. If multiple matches → note as MEDIUM confidence
7. If no match → note as LOW confidence
```

## Names List (First 50)

From user's original list:
```
Barnabas Blase, Benjamin Pelz, Tilman Schinzel, Johannes Pex,
Luca Dähn, Julian Hodek, Niklas Höner, Robert Winkler,
Phillip Sander, Dustin Fink, Lauritz Beckmann, Darian Sperlich,
Ruben Fischer-Vallentin, Jamie Karakoc, Denis Huseinovic,
Jannis Keck, Maurice Krampe, Sinan Tekerci, Louis Heimann,
Maxim Kliuiev, Egor Malkov, Nino Mendes Vaz, Noah Arweiler,
Max Kister, Samuel Lengle, Alexander Horstmann, Benjamin Schneider,
Ilias Tsoulos, Tim Zech, Chris Schlitter, Henri Reichel,
Paul Tschersich, Nelio Teixeira, Leon Feder, Raphael Eliah Zach,
Mats Köhler, Levin Müller, Miguel Leyva, Bunjamin Kaba,
Milo Schmelter, Paul Ulrich, Adrian Stutz, Adrian Jansen,
Niklas Heger, Nils Aurich, Lukas Keck, Moritz Karl,
Ian Nderi, David Putz, Mika Rönn
```

(Full list has ~500 names - stored in session context)

## Recommended Next Steps

### Option A: Continue Browser Automation
- Resume at name #8 (Robert Winkler)
- ~20 seconds per name
- Total time: ~3 hours for remaining 493 names

### Option B: Write Playwright Script (Recommended)
- Create standalone Node.js + Playwright script
- Runs autonomously in background
- ~5 seconds per name = ~40 minutes total
- Outputs JSON with all URLs and confidence scores

### Option C: Check for Existing URLs First
Before searching, query Supabase to see which names already have URLs:
```sql
SELECT first_name, last_name, home_statistics_url
FROM athletes
WHERE LOWER(first_name || ' ' || last_name) IN ('barnabas blase', 'benjamin pelz', ...)
  AND deleted_at IS NULL;
```

## Files & Locations

- **Plan file:** `~/.claude/plans/encapsulated-tinkering-newell.md`
- **This handoff:** `quick-view/.claude/handoff-fupa-lookup.md`
- **Session log:** `quick-view/.claude/sessions.md`

## Database Update SQL (When Ready)

```sql
-- Batch update HIGH confidence URLs
UPDATE athletes SET home_statistics_url = 'https://www.fupa.net/player/nv-barnabas-blase-760257'
WHERE LOWER(first_name || ' ' || last_name) = 'barnabas blase' AND home_statistics_url IS NULL;

UPDATE athletes SET home_statistics_url = 'https://www.fupa.net/player/tilman-schinzel-1150915'
WHERE LOWER(first_name || ' ' || last_name) = 'tilman schinzel' AND home_statistics_url IS NULL;

UPDATE athletes SET home_statistics_url = 'https://www.fupa.net/player/johannes-pex-413260'
WHERE LOWER(first_name || ' ' || last_name) = 'johannes pex' AND home_statistics_url IS NULL;

UPDATE athletes SET home_statistics_url = 'https://www.fupa.net/player/luca-daehn-351382'
WHERE LOWER(first_name || ' ' || last_name) = 'luca daehn' AND home_statistics_url IS NULL;
```

## User Preferences

- HIGH confidence → auto-update without asking
- MEDIUM/LOW confidence → show for review before saving
