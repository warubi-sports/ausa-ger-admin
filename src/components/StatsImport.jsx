import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import {
    scrapeHomeStats,
    scrapeCollegeStats,
    detectSource,
    hasFirecrawlKey,
    generateStatsSummary
} from '../lib/scrapeService'

/**
 * Stats Import Component
 * Allows team to paste URLs and fetch stats from FuPa/college sites
 */
export function StatsImport({ athlete, onUpdate }) {
    const [homeUrl, setHomeUrl] = useState(athlete.home_statistics_url || '')
    const [collegeUrl, setCollegeUrl] = useState(athlete.college_statistics_url || '')
    const [homeStats, setHomeStats] = useState([])
    const [collegeStats, setCollegeStats] = useState([])
    const [scraping, setScraping] = useState(null) // 'home' | 'college' | null
    const [error, setError] = useState(null)
    const [success, setSuccess] = useState(null)
    const [scrapeLogs, setScrapeLogs] = useState([])

    // Load existing stats and logs on mount
    useEffect(() => {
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
            const { data } = await supabase
                .from('athletes')
                .update({ [field]: url })
                .eq('id', athlete.id)
                .select()
                .single()

            if (onUpdate && data) onUpdate(data)
        } catch (err) {
            console.error('Failed to save URL:', err)
        }
    }

    const handleFetchHomeStats = async () => {
        if (!homeUrl.trim()) return

        setScraping('home')
        setError(null)
        setSuccess(null)

        try {
            // Save URL first
            await handleSaveUrl('home', homeUrl)

            // Scrape stats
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

            // Save seasons to database
            const seasons = result.data.seasons || []

            // Delete existing seasons for this athlete (we're replacing them)
            await supabase
                .from('athlete_season_stats')
                .delete()
                .eq('athlete_id', athlete.id)

            // Insert new seasons
            for (let i = 0; i < seasons.length && i < 4; i++) {
                const s = seasons[i]
                await supabase.from('athlete_season_stats').insert({
                    athlete_id: athlete.id,
                    season_number: i + 1,
                    club_name: s.clubName,
                    level_category: s.levelCategory,
                    tier_division: s.tierDivision,
                    games_total: s.gamesTotal,
                    games_played: s.gamesPlayed,
                    minutes_played: s.minutesPlayed,
                    goals: s.goals,
                    assists: s.assists,
                    stats_url: homeUrl,
                    last_4_seasons_summary: generateStatsSummary(seasons, 'home')
                })
            }

            // Update athlete's last scraped timestamp
            await supabase
                .from('athletes')
                .update({ stats_last_scraped_at: new Date().toISOString() })
                .eq('id', athlete.id)

            setSuccess(`Found ${seasons.length} seasons: ${generateStatsSummary(seasons, 'home')}`)
            loadExistingData() // Refresh data

        } catch (err) {
            setError(err.message)
        } finally {
            setScraping(null)
        }
    }

    const handleFetchCollegeStats = async () => {
        if (!collegeUrl.trim()) return

        setScraping('college')
        setError(null)
        setSuccess(null)

        try {
            // Save URL first
            await handleSaveUrl('college', collegeUrl)

            // Scrape stats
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

            // Map seasons to college year columns
            const seasons = result.data.seasons || []
            const updates = {
                stats_last_scraped_at: new Date().toISOString()
            }

            // Map first 5 seasons to college_year_X columns
            seasons.forEach((s, i) => {
                if (i < 5) {
                    const yearNum = i + 1
                    updates[`college_year_${yearNum}_club`] = result.data.university
                    updates[`college_year_${yearNum}_division`] = result.data.division
                    updates[`college_year_${yearNum}_games`] = s.gamesPlayed
                    updates[`college_year_${yearNum}_goals`] = s.goals
                    updates[`college_year_${yearNum}_assists`] = s.assists
                    updates[`college_year_${yearNum}_minutes`] = s.minutesPlayed
                }
            })

            await supabase
                .from('athletes')
                .update(updates)
                .eq('id', athlete.id)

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
                        university_name: result.data.university,
                        division: result.data.division,
                        conference: result.data.conference,
                        college_stats_profile_url: collegeUrl,
                        college_stats_summary: generateStatsSummary(seasons, 'college')
                    })
                    .eq('id', placement.id)
            }

            setSuccess(`Found ${seasons.length} college seasons: ${generateStatsSummary(seasons, 'college')}`)
            loadExistingData()

        } catch (err) {
            setError(err.message)
        } finally {
            setScraping(null)
        }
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

    return (
        <div className="stats-import-section">
            <h3>📊 Stats Import</h3>

            {!hasApiKey && (
                <div className="stats-import-warning">
                    ⚠️ Add <code>VITE_FIRECRAWL_API_KEY</code> to .env file to enable stats fetching
                </div>
            )}

            {/* Home Country Stats */}
            <div className="stats-import-group">
                <label>Home Country Stats (FuPa, Transfermarkt)</label>
                <div className="stats-import-row">
                    <input
                        type="url"
                        value={homeUrl}
                        onChange={(e) => setHomeUrl(e.target.value)}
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
                                        <td>{s.season_number}</td>
                                        <td>{s.club_name || '—'}</td>
                                        <td>{s.level_category || s.tier_division || '—'}</td>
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
                        onChange={(e) => setCollegeUrl(e.target.value)}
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
                    ❌ {error}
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
        </div>
    )
}
