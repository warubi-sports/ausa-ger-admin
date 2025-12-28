import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabaseClient'
import { updateAthlete } from '../lib/athleteService'
import { hasFirecrawlKey, detectSource } from '../lib/scrapeClient'
import { scrapeHomeStats, scrapeCollegeStats } from '../lib/statsScraper'
import { generateStatsSummary } from '../lib/statsSummary'
import { StatsPreviewModal } from './StatsPreviewModal'

/**
 * Stats Import Component
 * Allows team to paste URLs and fetch stats from FuPa/college sites
 * Features auto-scrape when a valid URL is pasted
 */
export function StatsImport({ athlete, onUpdate }) {
    const [homeUrl, setHomeUrl] = useState(athlete.home_statistics_url || '')
    const [collegeUrl, setCollegeUrl] = useState(athlete.college_statistics_url || '')
    const [homeStats, setHomeStats] = useState([])
    const [_collegeStats, _setCollegeStats] = useState([])
    const [scraping, setScraping] = useState(null) // 'home' | 'college' | null
    const [error, setError] = useState(null)
    const [success, setSuccess] = useState(null)
    const [scrapeLogs, setScrapeLogs] = useState([])
    const [autoScrapeEnabled, setAutoScrapeEnabled] = useState(() => {
        // Load from localStorage, default to true
        const saved = localStorage.getItem('autoScrapeEnabled')
        return saved !== null ? saved === 'true' : true
    })

    // Preview modal state
    const [showPreview, setShowPreview] = useState(false)
    const [pendingData, setPendingData] = useState(null) // { type, data, url }

    // Refs to track pending auto-scrape
    const pendingAutoScrapeRef = useRef(null)

    // Load existing stats and logs on mount, reset state when athlete changes
    useEffect(() => {
        // Reset state when switching athletes (prevents stale "Fetching..." state)
        setScraping(null)
        setError(null)
        setSuccess(null)
        setShowPreview(false)
        setPendingData(null)
        loadExistingData()
    }, [athlete.id])

    const loadExistingData = async () => {
        // Load season stats
        const { data: seasons } = await supabase
            .from('athlete_season_stats')
            .select('*')
            .eq('athlete_id', athlete.id)
            .order('season_number', { ascending: true })

        if (seasons) setHomeStats(seasons)

        // Load scrape logs
        const { data: logs } = await supabase
            .from('scrape_logs')
            .select('*')
            .eq('athlete_id', athlete.id)
            .order('scraped_at', { ascending: false })
            .limit(5)

        if (logs) setScrapeLogs(logs)
    }

    const handleSaveUrl = async (type, url) => {
        const field = type === 'home' ? 'home_statistics_url' : 'college_statistics_url'
        try {
            // Use updateAthlete helper to ensure version logging
            const data = await updateAthlete(athlete.id, { [field]: url })
            if (onUpdate && data) onUpdate(data)
        } catch (err) {
            console.error('Failed to save URL:', err)
        }
    }

    /**
     * Validate if a URL is from a supported stats source
     */
    const isValidStatsUrl = (url, type) => {
        if (!url || typeof url !== 'string') return false
        const source = detectSource(url)
        if (type === 'home') {
            return source === 'fupa' || source === 'transfermarkt'
        }
        return source === 'college'
    }

    /**
     * Handle paste event - detect valid URL and trigger auto-scrape
     */
    const handlePaste = async (e, type) => {
        const pastedText = e.clipboardData?.getData('text')?.trim()
        if (!pastedText) return

        // Check if it's a valid URL for this type
        if (!isValidStatsUrl(pastedText, type)) return

        // Clear any pending auto-scrape
        if (pendingAutoScrapeRef.current) {
            clearTimeout(pendingAutoScrapeRef.current)
        }

        // Set the URL immediately
        if (type === 'home') {
            setHomeUrl(pastedText)
        } else {
            setCollegeUrl(pastedText)
        }

        // Only auto-scrape if enabled and API key is available
        if (!autoScrapeEnabled || !hasFirecrawlKey()) return

        // Show feedback
        setSuccess(`URL detected - auto-scraping in 1s...`)

        // Schedule auto-scrape after a short delay (allows user to cancel)
        pendingAutoScrapeRef.current = setTimeout(async () => {
            // Save URL first
            await handleSaveUrl(type, pastedText)

            // Trigger scrape
            if (type === 'home') {
                handleFetchHomeStats()
            } else {
                handleFetchCollegeStats()
            }
        }, 1000)
    }

    /**
     * Cancel pending auto-scrape (e.g., if user manually edits)
     */
    const cancelAutoScrape = () => {
        if (pendingAutoScrapeRef.current) {
            clearTimeout(pendingAutoScrapeRef.current)
            pendingAutoScrapeRef.current = null
            setSuccess(null)
        }
    }

    /**
     * Toggle auto-scrape and persist to localStorage
     */
    const toggleAutoScrape = () => {
        const newValue = !autoScrapeEnabled
        setAutoScrapeEnabled(newValue)
        localStorage.setItem('autoScrapeEnabled', String(newValue))
    }

    const handleFetchHomeStats = async () => {
        if (!homeUrl.trim()) return

        setScraping('home')
        setError(null)
        setSuccess(null)

        // Failsafe timeout - if ANYTHING hangs for 30s, reset UI
        // This catches ALL possible hang points (save URL, auth, fetch)
        const failsafeTimeout = setTimeout(() => {
            console.error('Stats fetch failsafe timeout triggered after 30s')
            setScraping(null)
            setError('Request timed out. Please refresh the page and try again.')
        }, 30000)

        try {
            // Save URL first (with timeout protection)
            const savePromise = handleSaveUrl('home', homeUrl)
            const saveTimeout = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Saving URL timed out')), 10000)
            )
            await Promise.race([savePromise, saveTimeout])

            // Scrape stats (already has internal timeout)
            const result = await scrapeHomeStats(homeUrl)

            // Log the scrape attempt
            await supabase.from('scrape_logs').insert({
                athlete_id: athlete.id,
                url: homeUrl,
                source: 'fupa',
                status: result.success ? 'success' : 'error',
                stats_found: result.success ? result.data : null,
                error_message: result.success ? null : result.error,
                seasons_updated: result.success ? result.data.seasons?.length : 0
            })

            if (!result.success) {
                setError(result.error)
                loadExistingData() // Refresh logs
                return
            }

            // Check for empty results before showing preview
            if (result.data?.seasons?.length > 0) {
                setPendingData({ type: 'home', data: result.data, url: homeUrl })
                setShowPreview(true)
            } else {
                setError("No seasons found on this page. Try the 'All seasons' view or add stats manually.")
                loadExistingData()
            }

        } catch (err) {
            setError(err.message)
        } finally {
            clearTimeout(failsafeTimeout)
            setScraping(null)
        }
    }

    const handleFetchCollegeStats = async () => {
        if (!collegeUrl.trim()) return

        setScraping('college')
        setError(null)
        setSuccess(null)

        // Failsafe timeout - if ANYTHING hangs for 30s, reset UI
        // This catches ALL possible hang points (save URL, auth, fetch)
        const failsafeTimeout = setTimeout(() => {
            console.error('College stats fetch failsafe timeout triggered after 30s')
            setScraping(null)
            setError('Request timed out. Please refresh the page and try again.')
        }, 30000)

        try {
            // Save URL first (with timeout protection)
            const savePromise = handleSaveUrl('college', collegeUrl)
            const saveTimeout = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Saving URL timed out')), 10000)
            )
            await Promise.race([savePromise, saveTimeout])

            // Scrape stats (already has internal timeout)
            const result = await scrapeCollegeStats(collegeUrl)

            // Log the scrape attempt
            await supabase.from('scrape_logs').insert({
                athlete_id: athlete.id,
                url: collegeUrl,
                source: 'college',
                status: result.success ? 'success' : 'error',
                stats_found: result.success ? result.data : null,
                error_message: result.success ? null : result.error,
                seasons_updated: result.success ? result.data.seasons?.length : 0
            })

            if (!result.success) {
                setError(result.error)
                loadExistingData()
                return
            }

            // Check for empty results before showing preview
            if (result.data?.seasons?.length > 0) {
                setPendingData({ type: 'college', data: result.data, url: collegeUrl })
                setShowPreview(true)
            } else {
                setError("No seasons found on this page. Try a different URL or add stats manually.")
                loadExistingData()
            }

        } catch (err) {
            setError(err.message)
        } finally {
            clearTimeout(failsafeTimeout)
            setScraping(null)
        }
    }

    /**
     * Save confirmed seasons from preview modal
     */
    const handleConfirmSave = async (editedSeasons) => {
        setShowPreview(false)
        setError(null)

        try {
            if (pendingData.type === 'home') {
                // Delete existing seasons for this athlete (we're replacing them)
                await supabase
                    .from('athlete_season_stats')
                    .delete()
                    .eq('athlete_id', athlete.id)

                // Insert new seasons (using edited data from modal)
                for (let i = 0; i < editedSeasons.length && i < 4; i++) {
                    const s = editedSeasons[i]
                    const seasonYear = s.seasonYear ? parseInt(s.seasonYear.split('/')[0]) : (new Date().getFullYear() - i)
                    await supabase.from('athlete_season_stats').insert({
                        athlete_id: athlete.id,
                        season_year: seasonYear,
                        club_name: s.clubName,
                        league_name: s.levelCategory,
                        league_tier: s.tierDivision || null,
                        level_category: s.levelCategory,
                        games_total: s.gamesTotal,
                        games_played: s.gamesPlayed,
                        minutes_played: s.minutesPlayed || 0,
                        goals: s.goals,
                        assists: s.assists,
                        stats_url: pendingData.url,
                        // German league classification
                        league_category: s.leagueCategory || null,
                        league_age_group: s.leagueAgeGroup || null,
                        league_tier_computed: s.leagueTier || null
                    })
                }

                await updateAthlete(athlete.id, { stats_last_scraped_at: new Date().toISOString() })
                setSuccess(`Saved ${editedSeasons.length} seasons: ${generateStatsSummary(editedSeasons, 'home')}`)

            } else {
                // College stats - map to athlete columns
                const updates = {
                    stats_last_scraped_at: new Date().toISOString()
                }

                editedSeasons.forEach((s, i) => {
                    if (i < 5) {
                        const yearNum = i + 1
                        updates[`college_year_${yearNum}_club`] = pendingData.data.university
                        updates[`college_year_${yearNum}_division`] = pendingData.data.division
                        updates[`college_year_${yearNum}_games`] = s.gamesPlayed
                        updates[`college_year_${yearNum}_goals`] = s.goals
                        updates[`college_year_${yearNum}_assists`] = s.assists
                        updates[`college_year_${yearNum}_minutes`] = s.minutesPlayed
                    }
                })

                await updateAthlete(athlete.id, updates)

                // Also update athlete_placements if exists
                const { data: placement } = await supabase
                    .from('athlete_placements')
                    .select('id')
                    .eq('athlete_id', athlete.id)
                    .single()

                if (placement) {
                    await supabase
                        .from('athlete_placements')
                        .update({
                            university_name: pendingData.data.university,
                            division: pendingData.data.division,
                            conference: pendingData.data.conference,
                            college_stats_profile_url: pendingData.url,
                            college_stats_summary: generateStatsSummary(editedSeasons, 'college')
                        })
                        .eq('id', placement.id)
                }

                setSuccess(`Saved ${editedSeasons.length} college seasons: ${generateStatsSummary(editedSeasons, 'college')}`)
            }

            loadExistingData()
        } catch (err) {
            setError(err.message)
        } finally {
            setPendingData(null)
        }
    }

    /**
     * Cancel preview and discard scraped data
     */
    const handleCancelPreview = () => {
        setShowPreview(false)
        setPendingData(null)
        setSuccess(null)
        setScraping(null)  // Reset button state to prevent stuck "Fetching..."
    }

    const formatDate = (dateStr) => {
        if (!dateStr) return ''
        const date = new Date(dateStr)
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    const hasApiKey = hasFirecrawlKey()

    // Generate search URLs for finding player profiles
    const athleteName = `${athlete.first_name || ''} ${athlete.last_name || ''}`.trim()
    const encodedName = encodeURIComponent(athleteName)
    const fupaSearchUrl = `https://www.fupa.net/suche?q=${encodedName}`
    const transfermarktSearchUrl = `https://www.transfermarkt.com/schnellsuche/ergebnis/schnellsuche?query=${encodedName}`

    return (
        <div className="stats-import-section">
            <div className="stats-import-header">
                <h3>📊 Stats Import</h3>
                {hasApiKey && (
                    <label className="auto-scrape-toggle">
                        <input
                            type="checkbox"
                            checked={autoScrapeEnabled}
                            onChange={toggleAutoScrape}
                        />
                        <span>Auto-scrape on paste</span>
                    </label>
                )}
            </div>

            {!hasApiKey && (
                <div className="stats-import-warning">
                    ⚠️ Add <code>VITE_FIRECRAWL_API_KEY</code> to .env file to enable stats fetching
                </div>
            )}

            {/* Home Country Stats */}
            <div className="stats-import-group">
                <label>Home Country Stats (FuPa, Transfermarkt)</label>

                {/* URL Finder Helper */}
                {!homeUrl && athleteName && (
                    <div className="url-finder">
                        <span className="url-finder-label">🔎 Find profile:</span>
                        <a href={fupaSearchUrl} target="_blank" rel="noopener noreferrer" className="url-finder-link">
                            FuPa
                        </a>
                        <a href={transfermarktSearchUrl} target="_blank" rel="noopener noreferrer" className="url-finder-link">
                            Transfermarkt
                        </a>
                        <span className="url-finder-hint">→ Copy player URL and paste below</span>
                    </div>
                )}

                <div className="stats-import-row">
                    <input
                        type="url"
                        value={homeUrl}
                        onChange={(e) => {
                            setHomeUrl(e.target.value)
                            cancelAutoScrape() // Cancel if user manually types
                        }}
                        onPaste={(e) => handlePaste(e, 'home')}
                        onBlur={() => homeUrl !== athlete.home_statistics_url && handleSaveUrl('home', homeUrl)}
                        placeholder="https://www.fupa.net/player/..."
                        disabled={scraping === 'home'}
                    />
                    <button
                        onClick={handleFetchHomeStats}
                        disabled={!hasApiKey || !homeUrl.trim() || scraping}
                        className="fetch-btn"
                    >
                        {scraping === 'home' ? '⏳ Fetching...' : '🔍 Fetch'}
                    </button>
                </div>

                {/* Show existing home stats */}
                {homeStats.length > 0 && (
                    <div className="stats-table-container">
                        <table className="stats-table">
                            <thead>
                                <tr>
                                    <th>Season</th>
                                    <th>Club</th>
                                    <th>Level</th>
                                    <th>GP</th>
                                    <th>G</th>
                                    <th>A</th>
                                </tr>
                            </thead>
                            <tbody>
                                {homeStats.map((s, i) => (
                                    <tr key={i}>
                                        <td>{s.season_year || s.season_number || '—'}</td>
                                        <td>{s.club_name || '—'}</td>
                                        <td>{s.level_category || s.league_name || s.league_tier || '—'}</td>
                                        <td>{s.games_played ?? s.games_total ?? '—'}</td>
                                        <td>{s.goals ?? '—'}</td>
                                        <td>{s.assists ?? '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* College Stats */}
            <div className="stats-import-group">
                <label>College Stats (US Athletics Sites)</label>
                <div className="stats-import-row">
                    <input
                        type="url"
                        value={collegeUrl}
                        onChange={(e) => {
                            setCollegeUrl(e.target.value)
                            cancelAutoScrape() // Cancel if user manually types
                        }}
                        onPaste={(e) => handlePaste(e, 'college')}
                        onBlur={() => collegeUrl !== athlete.college_statistics_url && handleSaveUrl('college', collegeUrl)}
                        placeholder="https://gohofstra.com/sports/mens-soccer/roster/..."
                        disabled={scraping === 'college'}
                    />
                    <button
                        onClick={handleFetchCollegeStats}
                        disabled={!hasApiKey || !collegeUrl.trim() || scraping}
                        className="fetch-btn"
                    >
                        {scraping === 'college' ? '⏳ Fetching...' : '🔍 Fetch'}
                    </button>
                </div>

                {/* Show college stats from athlete columns */}
                {athlete.college_year_1_games && (
                    <div className="stats-table-container">
                        <table className="stats-table">
                            <thead>
                                <tr>
                                    <th>Year</th>
                                    <th>School</th>
                                    <th>Div</th>
                                    <th>GP</th>
                                    <th>G</th>
                                    <th>A</th>
                                </tr>
                            </thead>
                            <tbody>
                                {[1, 2, 3, 4, 5].map(yr => {
                                    const games = athlete[`college_year_${yr}_games`]
                                    if (!games) return null
                                    return (
                                        <tr key={yr}>
                                            <td>Year {yr}</td>
                                            <td>{athlete[`college_year_${yr}_club`] || '—'}</td>
                                            <td>{athlete[`college_year_${yr}_division`] || '—'}</td>
                                            <td>{games}</td>
                                            <td>{athlete[`college_year_${yr}_goals`] ?? '—'}</td>
                                            <td>{athlete[`college_year_${yr}_assists`] ?? '—'}</td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Success/Error Messages */}
            {success && (
                <div className="stats-import-success">
                    ✅ {success}
                </div>
            )}
            {error && (
                <div className="stats-import-error">
                    {error.includes('timed out') || error.includes('Session timed out')
                        ? '⏱️ Session timed out - please refresh the page and try again.'
                        : error.includes('No seasons')
                        ? `📭 ${error}`
                        : `❌ ${error}`}
                </div>
            )}

            {/* Scrape History */}
            {scrapeLogs.length > 0 && (
                <div className="stats-import-history">
                    <h4>Recent Imports</h4>
                    <ul>
                        {scrapeLogs.map((log, i) => (
                            <li key={i} className={log.status}>
                                <span className="log-date">{formatDate(log.scraped_at)}</span>
                                <span className="log-source">{log.source}</span>
                                <span className="log-status">
                                    {log.status === 'success'
                                        ? `✅ ${log.seasons_updated} seasons`
                                        : `❌ ${log.error_message?.slice(0, 30) || 'Error'}`
                                    }
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Preview Modal */}
            <StatsPreviewModal
                isOpen={showPreview}
                type={pendingData?.type}
                scrapedData={pendingData?.data}
                url={pendingData?.url}
                onSave={handleConfirmSave}
                onCancel={handleCancelPreview}
            />
        </div>
    )
}
