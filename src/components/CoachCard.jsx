/**
 * CoachCard - Quick-share summary card for coaches
 *
 * A condensed, professional athlete summary optimized for:
 * - One-tap copy to clipboard (WhatsApp/Email ready)
 * - Quick share via Web Share API
 * - Visual snapshot of key recruiting info
 *
 * Design: Premium sports card with clean data hierarchy
 */
import { useState, useMemo, useCallback } from 'react'
import { Icon } from './ui'
import { hapticSuccess, hapticLight, hapticMedium } from '../lib/haptic'

/**
 * Generate coach-ready text summary
 */
function generateCoachSummary(athlete, academics) {
    const parts = []

    // Header
    const name = `${athlete.first_name} ${athlete.last_name}`
    parts.push(`⚽ ${name}`)
    parts.push('')

    // Sport & Position
    const sportLine = [
        athlete.sport,
        athlete.position_primary || athlete.position,
        athlete.recruiting_class ? `Class of ${athlete.recruiting_class}` : null
    ].filter(Boolean).join(' | ')
    if (sportLine) parts.push(sportLine)

    // Physical
    const physical = []
    if (athlete.height_display || athlete.height) {
        physical.push(athlete.height_display || athlete.height)
    }
    if (athlete.weight) physical.push(`${athlete.weight} lbs`)
    if (athlete.birth_date) {
        const age = new Date().getFullYear() - new Date(athlete.birth_date).getFullYear()
        physical.push(`${age} years old`)
    }
    if (physical.length) parts.push(physical.join(' | '))

    // Location
    const location = [athlete.city, athlete.country].filter(Boolean).join(', ')
    if (location) parts.push(`📍 ${location}`)

    parts.push('')

    // Academics
    if (academics || athlete.gpa || athlete.sat_total) {
        parts.push('📚 ACADEMICS')
        const gpa = academics?.gpa || athlete.gpa
        const sat = academics?.sat_total || athlete.sat_total
        const toefl = academics?.toefl_score || athlete.toefl_score

        if (gpa) parts.push(`GPA: ${gpa}`)
        if (sat) parts.push(`SAT: ${sat}`)
        if (toefl) parts.push(`TOEFL: ${toefl}`)
        const major = academics?.intended_major || athlete.intended_major
        if (major) parts.push(`Intended Major: ${major}`)
        parts.push('')
    }

    // NCAA Eligibility
    const divisions = []
    if (athlete.pred_ncaa_d1) divisions.push('NCAA D1')
    if (athlete.pred_ncaa_d2) divisions.push('NCAA D2')
    if (athlete.pred_ncaa_d3) divisions.push('NCAA D3')
    if (athlete.eligible_naia) divisions.push('NAIA')
    if (athlete.eligible_njcaa) divisions.push('NJCAA')

    if (divisions.length) {
        parts.push('✅ ELIGIBLE FOR')
        parts.push(divisions.join(' • '))
        parts.push('')
    }

    // Scores
    if (athlete.athletic_score || athlete.academic_score) {
        parts.push('📊 SCORES')
        if (athlete.athletic_score) parts.push(`Athletic: ${athlete.athletic_score}/10`)
        if (athlete.academic_score) parts.push(`Academic: ${athlete.academic_score}/10`)
        parts.push('')
    }

    // Stats
    if (athlete.stats_total_goals || athlete.stats_total_games) {
        parts.push('📈 STATS')
        const statsLine = [
            athlete.stats_total_goals ? `${athlete.stats_total_goals} Goals` : null,
            athlete.stats_total_assists ? `${athlete.stats_total_assists} Assists` : null,
            athlete.stats_total_games ? `${athlete.stats_total_games} Games` : null
        ].filter(Boolean).join(' | ')
        if (statsLine) parts.push(statsLine)
        parts.push('')
    }

    // Highlight video
    if (athlete.highlight_video_url) {
        parts.push('🎥 HIGHLIGHT VIDEO')
        parts.push(athlete.highlight_video_url)
        parts.push('')
    }

    // Budget
    if (athlete.budget_min || athlete.budget_max) {
        const budget = athlete.budget_min && athlete.budget_max
            ? `$${athlete.budget_min.toLocaleString()} - $${athlete.budget_max.toLocaleString()}`
            : athlete.budget_min
                ? `From $${athlete.budget_min.toLocaleString()}`
                : `Up to $${athlete.budget_max.toLocaleString()}`
        parts.push(`💰 Budget: ${budget}`)
        parts.push('')
    }

    // Footer
    parts.push('—')
    parts.push('Athletes USA | www.athletes-usa.de')

    return parts.join('\n')
}

/**
 * CoachCard component
 */
export function CoachCard({ athlete, academics, onExport, compact = false }) {
    const [copied, setCopied] = useState(false)
    const [showFullCard, setShowFullCard] = useState(!compact)

    const coachText = useMemo(
        () => generateCoachSummary(athlete, academics),
        [athlete, academics]
    )

    // Copy to clipboard
    const handleCopy = useCallback(async () => {
        hapticMedium()
        try {
            await navigator.clipboard.writeText(coachText)
            hapticSuccess()
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch (err) {
            console.error('Copy failed:', err)
        }
    }, [coachText])

    // Share via Web Share API
    const handleShare = useCallback(async () => {
        hapticLight()
        const name = `${athlete.first_name} ${athlete.last_name}`

        if (navigator.share) {
            try {
                await navigator.share({
                    title: `${name} - Athlete Profile`,
                    text: coachText
                })
                hapticSuccess()
            } catch (err) {
                if (err.name !== 'AbortError') {
                    // Fallback to copy
                    handleCopy()
                }
            }
        } else {
            handleCopy()
        }
    }, [athlete, coachText, handleCopy])

    // Toggle expand/collapse in compact mode
    const handleToggle = useCallback(() => {
        hapticLight()
        setShowFullCard(prev => !prev)
    }, [])

    // Divisions for display
    const divisions = useMemo(() => {
        const d = []
        if (athlete.pred_ncaa_d1) d.push({ label: 'D1', color: 'success' })
        if (athlete.pred_ncaa_d2) d.push({ label: 'D2', color: 'primary' })
        if (athlete.pred_ncaa_d3) d.push({ label: 'D3', color: 'purple' })
        if (athlete.eligible_naia) d.push({ label: 'NAIA', color: 'warning' })
        if (athlete.eligible_njcaa) d.push({ label: 'NJCAA', color: 'tertiary' })
        return d
    }, [athlete])

    const hasVideo = !!athlete.highlight_video_url

    return (
        <div className={`coach-card ${compact && !showFullCard ? 'compact' : ''}`}>
            {/* Header Row */}
            <div className="coach-card-header">
                <div className="coach-card-title">
                    <h3>Coach Summary</h3>
                    <span className="coach-card-subtitle">Ready to share</span>
                </div>
                <div className="coach-card-actions">
                    <button
                        className={`coach-card-btn copy ${copied ? 'success' : ''}`}
                        onClick={handleCopy}
                        aria-label={copied ? 'Copied!' : 'Copy to clipboard'}
                    >
                        <Icon name={copied ? 'Check' : 'Copy'} size="sm" />
                        <span>{copied ? 'Copied!' : 'Copy'}</span>
                    </button>
                    <button
                        className="coach-card-btn share"
                        onClick={handleShare}
                        aria-label="Share profile"
                    >
                        <Icon name="Share2" size="sm" />
                    </button>
                </div>
            </div>

            {/* Quick Stats Row */}
            <div className="coach-card-stats">
                {athlete.athletic_score && (
                    <div className="coach-stat athletic">
                        <span className="stat-value">{athlete.athletic_score}</span>
                        <span className="stat-label">Athletic</span>
                    </div>
                )}
                {athlete.academic_score && (
                    <div className="coach-stat academic">
                        <span className="stat-value">{athlete.academic_score}</span>
                        <span className="stat-label">Academic</span>
                    </div>
                )}
                {(academics?.gpa || athlete.gpa) && (
                    <div className="coach-stat gpa">
                        <span className="stat-value">{academics?.gpa || athlete.gpa}</span>
                        <span className="stat-label">GPA</span>
                    </div>
                )}
                {(academics?.sat_total || athlete.sat_total) && (
                    <div className="coach-stat sat">
                        <span className="stat-value">{academics?.sat_total || athlete.sat_total}</span>
                        <span className="stat-label">SAT</span>
                    </div>
                )}
            </div>

            {/* Divisions */}
            {divisions.length > 0 && (
                <div className="coach-card-divisions">
                    {divisions.map(d => (
                        <span key={d.label} className={`division-badge ${d.color}`}>
                            {d.label}
                        </span>
                    ))}
                </div>
            )}

            {/* Expandable Details */}
            {showFullCard && (
                <div className="coach-card-details">
                    {/* Physical */}
                    <div className="coach-detail-row">
                        <Icon name="Ruler" size="sm" />
                        <span>
                            {[
                                athlete.height_display || athlete.height,
                                athlete.weight ? `${athlete.weight} lbs` : null
                            ].filter(Boolean).join(' · ') || 'Height/Weight TBD'}
                        </span>
                    </div>

                    {/* Location */}
                    {(athlete.city || athlete.country) && (
                        <div className="coach-detail-row">
                            <Icon name="MapPin" size="sm" />
                            <span>{[athlete.city, athlete.country].filter(Boolean).join(', ')}</span>
                        </div>
                    )}

                    {/* Stats */}
                    {(athlete.stats_total_goals || athlete.stats_total_games) && (
                        <div className="coach-detail-row">
                            <Icon name="TrendingUp" size="sm" />
                            <span>
                                {[
                                    athlete.stats_total_goals ? `${athlete.stats_total_goals}G` : null,
                                    athlete.stats_total_assists ? `${athlete.stats_total_assists}A` : null,
                                    athlete.stats_total_games ? `${athlete.stats_total_games} Games` : null
                                ].filter(Boolean).join(' · ')}
                            </span>
                        </div>
                    )}

                    {/* Video */}
                    {hasVideo && (
                        <a
                            href={athlete.highlight_video_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="coach-detail-row video-link"
                        >
                            <Icon name="Play" size="sm" />
                            <span>Watch Highlight Video</span>
                            <Icon name="ExternalLink" size="xs" />
                        </a>
                    )}
                </div>
            )}

            {/* Expand/Collapse for compact mode */}
            {compact && (
                <button className="coach-card-toggle" onClick={handleToggle}>
                    <span>{showFullCard ? 'Show less' : 'Show more'}</span>
                    <Icon name={showFullCard ? 'ChevronUp' : 'ChevronDown'} size="sm" />
                </button>
            )}

            {/* PDF Export */}
            {onExport && (
                <button className="coach-card-export" onClick={onExport}>
                    <Icon name="FileText" size="sm" />
                    <span>Export PDF Profile</span>
                </button>
            )}
        </div>
    )
}
