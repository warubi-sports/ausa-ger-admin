import { useState, useEffect } from 'react'
import { scrapeViaEdgeFunction, detectSource } from '../lib/scrapeClient'
import { supabase } from '../lib/supabaseClient'
import { updateAthlete } from '../lib/athleteService'
import { generateStatsSummary } from '../lib/statsSummary'

/**
 * BatchScrape Component
 * Scrapes stats for multiple athletes at once
 */
export function BatchScrape({ athletes, onClose, onComplete }) {
    const [status, setStatus] = useState('idle') // 'idle' | 'scraping' | 'done'
    const [results, setResults] = useState([])
    const [currentIndex, setCurrentIndex] = useState(0)
    const [stats, setStats] = useState({ success: 0, failed: 0, skipped: 0 })

    // Filter athletes that have a home_statistics_url
    const athletesWithUrls = athletes.filter(a => a.home_statistics_url)
    const athletesWithoutUrls = athletes.filter(a => !a.home_statistics_url)

    const startScraping = async () => {
        setStatus('scraping')
        setResults([])
        setStats({ success: 0, failed: 0, skipped: 0 })

        const newResults = []
        let successCount = 0
        let failedCount = 0

        for (let i = 0; i < athletesWithUrls.length; i++) {
            const athlete = athletesWithUrls[i]
            setCurrentIndex(i)

            const result = {
                athlete,
                status: 'pending',
                message: '',
                seasonsFound: 0,
                attempts: 0
            }

            try {
                // Scrape stats via Edge Function (with retry callback)
                const scrapeResult = await scrapeViaEdgeFunction(
                    athlete.home_statistics_url,
                    'home',
                    {
                        onRetry: (attempt, delay) => {
                            result.message = `Retrying (attempt ${attempt + 1})...`
                            newResults[newResults.length] = { ...result }
                            setResults([...newResults])
                        }
                    }
                )

                result.attempts = scrapeResult.attempts || 1

                if (!scrapeResult.success) {
                    result.status = 'error'
                    result.message = scrapeResult.attempts > 1
                        ? `Failed after ${scrapeResult.attempts} attempts: ${scrapeResult.error}`
                        : scrapeResult.error || 'Scraping failed'
                    failedCount++
                } else {
                    const seasons = scrapeResult.data?.seasons || []
                    result.seasonsFound = seasons.length
                    result.status = 'success'
                    result.message = scrapeResult.attempts > 1
                        ? `${seasons.length} seasons (${scrapeResult.attempts} attempts)`
                        : `${seasons.length} seasons found`

                    // Save seasons to database
                    await saveSeasons(athlete.id, seasons, athlete.home_statistics_url)

                    // Update athlete's last scraped timestamp
                    await updateAthlete(athlete.id, {
                        stats_last_scraped_at: new Date().toISOString()
                    })

                    successCount++
                }

                // Log the scrape attempt
                await supabase.from('scrape_logs').insert({
                    athlete_id: athlete.id,
                    url: athlete.home_statistics_url,
                    source: detectSource(athlete.home_statistics_url),
                    status: result.status === 'success' ? 'success' : 'error',
                    stats_found: scrapeResult.data || null,
                    error_message: result.status === 'error' ? result.message : null,
                    seasons_updated: result.seasonsFound
                })

            } catch (err) {
                result.status = 'error'
                result.message = err.message || 'Unknown error'
                failedCount++
            }

            newResults.push(result)
            setResults([...newResults])
            setStats({
                success: successCount,
                failed: failedCount,
                skipped: athletesWithoutUrls.length
            })

            // Small delay between requests to avoid rate limiting
            if (i < athletesWithUrls.length - 1) {
                await new Promise(r => setTimeout(r, 1000))
            }
        }

        setStatus('done')
    }

    const saveSeasons = async (athleteId, seasons, statsUrl) => {
        // Delete existing seasons for this athlete
        await supabase
            .from('athlete_season_stats')
            .delete()
            .eq('athlete_id', athleteId)

        // Insert new seasons (max 4)
        for (let i = 0; i < seasons.length && i < 4; i++) {
            const s = seasons[i]
            const seasonYear = s.seasonYear
                ? parseInt(s.seasonYear.split('/')[0])
                : (new Date().getFullYear() - i)

            await supabase.from('athlete_season_stats').insert({
                athlete_id: athleteId,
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
                stats_url: statsUrl
            })
        }
    }

    const getStatusIcon = (status) => {
        switch (status) {
            case 'success': return '✅'
            case 'error': return '❌'
            case 'pending': return '⏳'
            default: return '○'
        }
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="batch-scrape-modal" onClick={e => e.stopPropagation()}>
                <div className="batch-scrape-header">
                    <h2>📊 Batch Stats Scrape</h2>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>

                <div className="batch-scrape-content">
                    {status === 'idle' && (
                        <div className="batch-scrape-summary">
                            <p>
                                <strong>{athletesWithUrls.length}</strong> athletes have stats URLs and will be scraped.
                            </p>
                            {athletesWithoutUrls.length > 0 && (
                                <p className="warning">
                                    <strong>{athletesWithoutUrls.length}</strong> athletes have no stats URL and will be skipped.
                                </p>
                            )}
                            {athletesWithUrls.length === 0 ? (
                                <p className="error">
                                    No athletes have stats URLs configured. Add URLs first.
                                </p>
                            ) : (
                                <button
                                    className="start-btn"
                                    onClick={startScraping}
                                >
                                    Start Scraping ({athletesWithUrls.length} athletes)
                                </button>
                            )}
                        </div>
                    )}

                    {status === 'scraping' && (
                        <div className="batch-scrape-progress">
                            <div className="progress-bar">
                                <div
                                    className="progress-fill"
                                    style={{ width: `${((currentIndex + 1) / athletesWithUrls.length) * 100}%` }}
                                />
                            </div>
                            <p className="progress-text">
                                Processing {currentIndex + 1} of {athletesWithUrls.length}...
                            </p>
                        </div>
                    )}

                    {(status === 'scraping' || status === 'done') && results.length > 0 && (
                        <div className="batch-scrape-results">
                            <div className="results-stats">
                                <span className="stat success">✅ {stats.success} success</span>
                                <span className="stat failed">❌ {stats.failed} failed</span>
                                {stats.skipped > 0 && (
                                    <span className="stat skipped">⏭️ {stats.skipped} skipped</span>
                                )}
                            </div>
                            <ul className="results-list">
                                {results.map((r, i) => (
                                    <li key={i} className={r.status}>
                                        <span className="status-icon">{getStatusIcon(r.status)}</span>
                                        <span className="athlete-name">
                                            {r.athlete.first_name} {r.athlete.last_name}
                                        </span>
                                        <span className="result-message">{r.message}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {status === 'done' && (
                        <div className="batch-scrape-actions">
                            <button className="done-btn" onClick={onComplete}>
                                Done - Refresh Data
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
