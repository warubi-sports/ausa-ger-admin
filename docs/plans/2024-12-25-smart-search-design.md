# Smart Search Design

> Natural language search for athlete discovery

**Date:** 2024-12-25
**Status:** Approved
**Phase:** 1 of 2 (Phase 2: AI-Assisted Data Entry)

---

## Problem

Finding the right athletes in a roster of 1000+ is slow:
- Coach requests: "Do you have D1-ready soccer players from Germany?"
- Manual filtering through 105 fields takes time
- Current search only matches names

## Solution

Enhance the search bar to understand natural language queries and translate them into DataGrid filters.

**Example queries:**
- "D1 soccer players from Germany"
- "Ready to promote with GPA above 3.5"
- "Class of 2026 basketball"
- "High athletic score, missing SAT"

---

## User Experience

### Flow

1. User types in search bar: *"D1 ready soccer players from Germany"*
2. AI icon appears indicating smart query processing (~500ms)
3. DataGrid filters to show matching athletes
4. Filter chips appear below search bar showing interpreted filters
5. User can click chips to remove individual filters

### Search Bar States

| State | Visual |
|-------|--------|
| Empty | Placeholder: *"Search athletes or try: D1 soccer from Germany..."* |
| Typing | Normal input, debounce timer (300ms) |
| AI Processing | Sparkle icon + "AI searching..." |
| Results | Filter chips below search bar |
| Fallback | Silent fallback to text search if AI fails |

### Filter Chips

```
[Division: D1 ×] [Sport: Soccer ×] [Country: Germany ×] [Clear all]
```

- Click × to remove individual filter
- "Clear all" resets to full roster
- Chips persist until cleared

---

## Architecture

### Data Flow

```
User types query
    ↓
Debounce (300ms)
    ↓
Detect smart query vs regular text
  - Contains filter words? (GPA, D1, ready, from, etc.)
  - More than 2 words?
    ↓
Smart query → Gemini API
Regular text → Name search (current behavior)
    ↓
Gemini returns structured filters
    ↓
Apply filters to DataGrid
    ↓
Show filter chips + results
```

### Files to Modify

| File | Change |
|------|--------|
| `src/lib/smartSearch.js` | NEW - Query detection + AI parsing |
| `src/lib/promptTemplates.js` | Add SMART_SEARCH_PROMPT |
| `src/components/DataGrid/GridToolbar.jsx` | Smart search integration + chips |
| `src/lib/athleteService.js` | Extend getAthletes() filter support |
| `src/index.css` | Chip styling |

---

## Gemini Prompt

```javascript
const SMART_SEARCH_PROMPT = {
  prompt: `You are a search assistant for a sports recruitment database.

Given a natural language query, extract structured filters.

AVAILABLE FILTERS:
- sport: Soccer, Basketball, Baseball, Tennis, Golf, etc.
- position: Goalkeeper, Forward, Guard, Pitcher, etc.
- process_status: "Building Profile", "Ready to Promote", "In Conversation", "Placed"
- pred_ncaa_d1: true/false (D1 potential)
- pred_ncaa_d2: true/false (D2 potential)
- pred_ncaa_d3: true/false (D3 potential)
- citizenship: Country name
- residence_country: Country name
- state: US state
- city: City name
- grad_year: 2024, 2025, 2026, etc.
- gpa_min: number (0-4.0)
- gpa_max: number (0-4.0)
- sat_min: number (400-1600)
- sat_max: number (400-1600)
- athletic_score_min: number (1-10)
- has_highlight_video: true/false
- gender: "Male", "Female"

RULES:
1. Only return filters you're confident about
2. If ambiguous (e.g., "German" = citizenship OR residence), include BOTH fields
3. Return empty object {} if query is just a name search
4. Be lenient with synonyms:
   - "ready" = process_status: "Ready to Promote"
   - "D1" = pred_ncaa_d1: true
   - "placed" = process_status: "Placed"
   - "new" or "building" = process_status: "Building Profile"

Return JSON only, no explanation.`,

  temperature: 0.1,
  maxTokens: 200
}
```

### Example Mappings

| User Query | AI Returns |
|------------|------------|
| "D1 soccer players from Germany" | `{ pred_ncaa_d1: true, sport: "Soccer", citizenship: "Germany" }` |
| "Ready to promote with GPA above 3.5" | `{ process_status: "Ready to Promote", gpa_min: 3.5 }` |
| "Class of 2026 basketball" | `{ grad_year: 2026, sport: "Basketball" }` |
| "John Smith" | `{}` (falls back to text search) |
| "German athletes" | `{ citizenship: "Germany", residence_country: "Germany" }` |
| "Female soccer D2" | `{ gender: "Female", sport: "Soccer", pred_ncaa_d2: true }` |
| "No video, ready to promote" | `{ has_highlight_video: false, process_status: "Ready to Promote" }` |

---

## Implementation

### smartSearch.js (~80 lines)

```javascript
import { callGemini } from './geminiClient'
import { AI_PROMPTS } from './promptTemplates'

// Words that indicate a smart query (not just a name)
const SMART_KEYWORDS = [
  'gpa', 'sat', 'd1', 'd2', 'd3', 'division',
  'ready', 'promote', 'placed', 'building',
  'from', 'soccer', 'basketball', 'baseball',
  'class of', 'grad', 'year',
  'above', 'below', 'over', 'under',
  'athletic', 'score', 'video'
]

export function isSmartQuery(query) {
  const lower = query.toLowerCase()
  // More than 2 words AND contains filter keywords
  const words = query.trim().split(/\s+/)
  if (words.length < 2) return false
  return SMART_KEYWORDS.some(kw => lower.includes(kw))
}

export async function parseSmartQuery(query) {
  if (!isSmartQuery(query)) {
    return { isSmartQuery: false, filters: {} }
  }

  try {
    const result = await callGemini(
      AI_PROMPTS.smartSearch.prompt,
      query,
      { temperature: 0.1, maxTokens: 200 }
    )

    const filters = JSON.parse(result)
    return {
      isSmartQuery: true,
      filters,
      chips: filtersToChips(filters)
    }
  } catch (err) {
    console.error('Smart search parse failed:', err)
    return { isSmartQuery: false, filters: {} }
  }
}

export function filtersToChips(filters) {
  const labels = {
    pred_ncaa_d1: 'Division: D1',
    pred_ncaa_d2: 'Division: D2',
    pred_ncaa_d3: 'Division: D3',
    process_status: 'Status',
    sport: 'Sport',
    citizenship: 'Citizenship',
    residence_country: 'Country',
    state: 'State',
    grad_year: 'Class of',
    gpa_min: 'GPA ≥',
    sat_min: 'SAT ≥',
    athletic_score_min: 'Athletic ≥',
    has_highlight_video: 'Has Video',
    gender: 'Gender'
  }

  return Object.entries(filters).map(([key, value]) => ({
    key,
    label: labels[key] || key,
    value: value === true ? 'Yes' : value === false ? 'No' : value
  }))
}
```

### GridToolbar.jsx Changes (~50 lines)

```javascript
// Add to existing imports
import { parseSmartQuery } from '../../lib/smartSearch'

// Add state for smart search
const [smartFilters, setSmartFilters] = useState({})
const [chips, setChips] = useState([])
const [isSearching, setIsSearching] = useState(false)

// Debounced search handler
const handleSearchChange = useMemo(
  () => debounce(async (value) => {
    if (!value.trim()) {
      setSmartFilters({})
      setChips([])
      return
    }

    setIsSearching(true)
    const result = await parseSmartQuery(value)
    setIsSearching(false)

    if (result.isSmartQuery) {
      setSmartFilters(result.filters)
      setChips(result.chips)
      onFilterChange({ ...filters, ...result.filters })
    } else {
      // Fall back to text search
      onFilterChange({ ...filters, search: value })
    }
  }, 300),
  [filters, onFilterChange]
)

// Chip removal handler
const removeChip = (key) => {
  const newFilters = { ...smartFilters }
  delete newFilters[key]
  setSmartFilters(newFilters)
  setChips(chips.filter(c => c.key !== key))
  onFilterChange({ ...filters, ...newFilters })
}
```

### CSS (~40 lines)

```css
/* Smart Search */
.smart-search-wrapper {
  position: relative;
}

.smart-search-indicator {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--accent-primary);
  animation: pulse 1s infinite;
}

.smart-search-chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 8px;
}

.search-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  background: var(--bg-tertiary);
  border-radius: var(--radius-sm);
  font-size: 12px;
  color: var(--text-secondary);
}

.search-chip button {
  background: none;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 0 2px;
}

.search-chip button:hover {
  color: var(--accent-danger);
}

.clear-all-chips {
  font-size: 12px;
  color: var(--text-secondary);
  background: none;
  border: none;
  cursor: pointer;
}

.clear-all-chips:hover {
  color: var(--text-primary);
}
```

---

## Edge Cases

| Scenario | Handling |
|----------|----------|
| AI returns invalid JSON | Fall back to text search |
| AI takes > 2s | Timeout, fall back to text search |
| Ambiguous query ("German") | Return both citizenship + residence filters |
| Name that looks like filter ("John Ready") | isSmartQuery checks for keyword combinations |
| Empty results | Show "No athletes match these filters" + chips |

---

## Performance

- **Debounce:** 300ms wait before API call
- **Caching:** Store recent queries in memory (5-10 queries)
- **Timeout:** 2s max for AI response
- **Fallback:** Silent fallback to text search on any error

---

## Future Enhancements (Not in Scope)

- Query suggestions/autocomplete
- Save favorite searches
- Share search links
- Voice search

---

## Phase 2: AI-Assisted Data Entry

After Smart Search ships, the next feature:
- Paste raw text from emails/PDFs
- AI extracts field values
- User reviews and approves
- Reduces copy-paste work

---

## Estimated Effort

| Component | Lines |
|-----------|-------|
| `smartSearch.js` (new) | ~80 |
| `GridToolbar.jsx` changes | ~50 |
| `promptTemplates.js` addition | ~30 |
| `athleteService.js` filter support | ~20 |
| CSS styling | ~40 |
| **Total** | **~220 lines** |

**Build time:** 1-2 sessions
