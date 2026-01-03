/**
 * DetailPanel - World-class athlete detail panel for V2
 *
 * Premium slide-out panel with:
 * - AI-powered overview with scores
 * - Quick actions (Video, Email, CoachCard)
 * - Tab navigation (Overview, Academics, Placement)
 * - Smooth animations and keyboard navigation
 */

import { useState, useEffect, useCallback, memo } from 'react'
import { Icon, Button } from '../../ui'
import { StatusBadge } from '../index'
import {
  getAllScores,
  generateDataHash,
  calculateAthleticScoreV3
} from '../../../lib/scoringService'
import { updateAthlete } from '../../../lib/athleteService'
import { fetchAthleteSeasonStats, fetchCollegeSeasonStats } from '../../../lib/athleteStore'
import { generateQuickSummary, saveAthleteSummary } from '../../../lib/summaryService'
import { scrapeViaEdgeFunction } from '../../../lib/scrapeClient'
import { supabase } from '../../../lib/supabaseClient'
import { callGemini } from '../../../lib/geminiClient'
import { createAthleteContext } from '../../../lib/athleteContext'
import { AI_PROMPTS } from '../../../lib/promptTemplates'
import { TABS } from './helpers'
import { OverviewTab } from './tabs/OverviewTab'
import { AcademicsTab } from './tabs/AcademicsTab'
import { PlacementTab } from './tabs/PlacementTab'
import './DetailPanel.css'

/**
 * Main DetailPanel Component
 */
export const DetailPanel = memo(function DetailPanel({
  athlete: initialAthlete,
  onClose,
  onUpdate,
  allAthletes = [],
  onSelectAthlete
}) {
  const [activeTab, setActiveTab] = useState('overview')
  const [isClosing, setIsClosing] = useState(false)
  const [athlete, setAthlete] = useState(initialAthlete)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)

  // Home stats state
  const [homeStats, setHomeStats] = useState([])
  const [loadingStats, setLoadingStats] = useState(false)
  const [statsError, setStatsError] = useState(null)
  const [refreshingStats, setRefreshingStats] = useState(false)

  // College stats state
  const [collegeStats, setCollegeStats] = useState([])

  // AI Summary state
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState(null)

  // AI Action state
  const [actionLoading, setActionLoading] = useState(null)
  const [actionOutput, setActionOutput] = useState(null)

  // Fetch stats when athlete changes
  useEffect(() => {
    let cancelled = false

    if (athlete?.id) {
      setLoadingStats(true)
      setStatsError(null)

      Promise.all([
        fetchAthleteSeasonStats(athlete.id),
        fetchCollegeSeasonStats(athlete.id)
      ])
        .then(([homeData, collegeData]) => {
          if (!cancelled) {
            setHomeStats(homeData)
            setCollegeStats(collegeData)
          }
        })
        .catch(err => {
          if (!cancelled) setStatsError(err.message || 'Failed to load stats')
        })
        .finally(() => {
          if (!cancelled) setLoadingStats(false)
        })
    }

    return () => {
      cancelled = true
      setHomeStats([])
      setCollegeStats([])
      setStatsError(null)
    }
  }, [athlete?.id])

  // Handle stats refresh
  const handleRefreshStats = useCallback(async () => {
    const statsUrl = athlete?.home_statistics_url
    if (!statsUrl || refreshingStats) return

    setRefreshingStats(true)
    setStatsError(null)

    try {
      const seasons = await scrapeViaEdgeFunction(statsUrl, 'home')

      if (!seasons || seasons.length === 0) {
        throw new Error('No stats found')
      }

      await supabase
        .from('athlete_season_stats')
        .delete()
        .eq('athlete_id', athlete.id)

      for (let i = 0; i < seasons.length && i < 4; i++) {
        const s = seasons[i]
        const seasonYear = s.seasonYear
          ? parseInt(s.seasonYear.split('/')[0])
          : (new Date().getFullYear() - i)

        await supabase.from('athlete_season_stats').insert({
          athlete_id: athlete.id,
          season_year: seasonYear,
          club_name: s.clubName,
          league_name: s.levelCategory,
          league_tier: s.tierDivision || null,
          level_category: s.levelCategory,
          games_total: s.gamesTotal,
          games_played: s.gamesPlayed,
          goals: s.goals,
          assists: s.assists,
          minutes_played: s.minutes,
          source_url: statsUrl,
          scraped_at: new Date().toISOString()
        })
      }

      await updateAthlete(athlete.id, {
        stats_last_scraped_at: new Date().toISOString()
      })

      setAthlete(prev => ({
        ...prev,
        stats_last_scraped_at: new Date().toISOString()
      }))

      const freshStats = await fetchAthleteSeasonStats(athlete.id)
      setHomeStats(freshStats)

    } catch (err) {
      console.error('Stats refresh failed:', err)
      setStatsError(err.message || 'Failed to refresh stats')
    } finally {
      setRefreshingStats(false)
    }
  }, [athlete?.id, athlete?.home_statistics_url, refreshingStats])

  // Calculate scores
  const scores = getAllScores(athlete, homeStats)
  const athleticV3 = calculateAthleticScoreV3(athlete, homeStats)

  // Handle field edit
  const handleEdit = useCallback(async (field, value) => {
    const previousValue = athlete[field]
    setAthlete(prev => ({ ...prev, [field]: value }))
    setSaveError(null)
    setIsSaving(true)

    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Save timed out. Please try again.')), 10000)
    })

    try {
      await Promise.race([
        updateAthlete(athlete.id, { [field]: value }),
        timeoutPromise
      ])
      if (onUpdate) {
        onUpdate({ ...athlete, [field]: value })
      }
    } catch (err) {
      setAthlete(prev => ({ ...prev, [field]: previousValue }))
      setSaveError(err.message || `Failed to save ${field}`)
      console.error('Save error:', err)
    } finally {
      setIsSaving(false)
    }
  }, [athlete, onUpdate])

  // Handle AI Summary generation
  const handleRegenerateSummary = useCallback(async () => {
    setSummaryLoading(true)
    setSummaryError(null)

    try {
      const result = await generateQuickSummary(athlete)
      const hash = generateDataHash(athlete)
      await saveAthleteSummary(athlete.id, result, hash)

      setAthlete(prev => ({
        ...prev,
        ai_quick_summary: result.summary,
        ai_summary_strengths: result.strengths,
        ai_summary_gaps: result.gaps,
        ai_summary_data_hash: hash,
        ai_summary_generated_at: new Date().toISOString()
      }))

      if (onUpdate) {
        onUpdate({
          ...athlete,
          ai_quick_summary: result.summary,
          ai_summary_strengths: result.strengths,
          ai_summary_gaps: result.gaps
        })
      }
    } catch (err) {
      setSummaryError(err.message || 'Failed to generate summary')
      console.error('Summary generation failed:', err)
    } finally {
      setSummaryLoading(false)
    }
  }, [athlete, onUpdate])

  // Handle AI action
  const handleAIAction = useCallback(async (actionKey) => {
    const action = AI_PROMPTS[actionKey]
    if (!action) return

    setActionLoading(actionKey)
    try {
      const context = createAthleteContext(athlete)
      const result = await callGemini(action.prompt, context, {
        temperature: action.temperature,
        maxTokens: action.maxTokens
      })
      setActionOutput({
        key: actionKey,
        title: action.label,
        content: result
      })
    } catch (err) {
      console.error('AI action error:', err)
      setSummaryError(err.message || 'AI action failed')
    } finally {
      setActionLoading(null)
    }
  }, [athlete])

  // Handle regenerate action
  const handleRegenerateAction = useCallback(async () => {
    if (actionOutput?.key) {
      await handleAIAction(actionOutput.key)
    }
  }, [actionOutput, handleAIAction])

  // Handle close with animation
  const handleClose = useCallback(() => {
    setIsClosing(true)
    setTimeout(() => {
      onClose()
    }, 200)
  }, [onClose])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleClose])

  // Prevent body scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  const {
    first_name,
    last_name,
    sport,
    position_primary,
    highlight_video_url,
    process_status,
    recruiting_class,
    city,
    country,
    gpa_overall,
    sat_score,
    toefl_score
  } = athlete

  const fullName = `${first_name} ${last_name}`

  // Generate shareable text
  const generateShareText = useCallback(() => {
    const parts = [`⚽ ${fullName}`]
    const sportLine = [sport, position_primary, recruiting_class ? `Class of ${recruiting_class}` : null]
      .filter(Boolean).join(' | ')
    if (sportLine) parts.push(sportLine)
    const location = [city, country].filter(Boolean).join(', ')
    if (location) parts.push(`📍 ${location}`)
    if (gpa_overall || sat_score) {
      parts.push('')
      parts.push('📚 Academics')
      if (gpa_overall) parts.push(`GPA: ${gpa_overall}`)
      if (sat_score) parts.push(`SAT: ${sat_score}`)
      if (toefl_score) parts.push(`TOEFL: ${toefl_score}`)
    }
    if (highlight_video_url) {
      parts.push('')
      parts.push('🎥 Highlight Video')
      parts.push(highlight_video_url)
    }
    parts.push('')
    parts.push('—')
    parts.push('Athletes USA | www.athletes-usa.de')
    return parts.join('\n')
  }, [fullName, sport, position_primary, recruiting_class, city, country, gpa_overall, sat_score, toefl_score, highlight_video_url])

  // Quick Action: Email
  const handleEmail = useCallback(() => {
    const subject = encodeURIComponent(`${fullName} - Athlete Profile`)
    const body = encodeURIComponent(generateShareText())
    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank')
  }, [fullName, generateShareText])

  // Quick Action: Share
  const handleShare = useCallback(async () => {
    const shareText = generateShareText()
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${fullName} - Athlete Profile`,
          text: shareText
        })
      } catch (err) {
        if (err.name !== 'AbortError') {
          await navigator.clipboard.writeText(shareText)
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareText)
        alert('Profile copied to clipboard!')
      } catch (err) {
        console.error('Copy failed:', err)
      }
    }
  }, [fullName, generateShareText])

  // Quick Action: Export
  const handleExport = useCallback(() => {
    window.open(`/?athlete=${athlete.id}`, '_blank')
  }, [athlete.id])

  return (
    <>
      {/* Backdrop */}
      <div
        className={`detail-backdrop ${isClosing ? 'closing' : ''}`}
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        className={`detail-panel-v2 ${isClosing ? 'closing' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
      >
        {/* Header */}
        <header className="panel-header">
          <div className="panel-identity">
            <h2 id="detail-title" className="panel-name">{fullName}</h2>
            <div className="panel-meta">
              <span className="meta-sport">{sport}</span>
              {position_primary && (
                <>
                  <span className="meta-sep">·</span>
                  <span className="meta-position">{position_primary}</span>
                </>
              )}
              <StatusBadge status={process_status} size="sm" />
            </div>
          </div>
          <button className="panel-close" onClick={handleClose}>
            <Icon name="X" size="md" />
          </button>
        </header>

        {/* Quick Actions */}
        <div className="quick-actions-bar">
          {highlight_video_url && (
            <button
              className="quick-action"
              onClick={() => window.open(highlight_video_url, '_blank')}
            >
              <Icon name="Play" size="sm" />
              <span>Video</span>
            </button>
          )}
          <button className="quick-action" onClick={handleEmail}>
            <Icon name="Mail" size="sm" />
            <span>Email</span>
          </button>
          <button className="quick-action" onClick={handleShare}>
            <Icon name="Share2" size="sm" />
            <span>Share</span>
          </button>
          <button className="quick-action" onClick={handleExport}>
            <Icon name="FileText" size="sm" />
            <span>Export</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <nav className="panel-tabs">
          {TABS.map(tab => (
            <button
              key={tab.id}
              className={`panel-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon name={tab.icon} size="sm" />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Tab Content */}
        <div className="panel-content">
          {isSaving && <div className="save-indicator">Saving...</div>}
          {saveError && <div className="save-error">{saveError}</div>}

          {activeTab === 'overview' && (
            <OverviewTab
              athlete={athlete}
              scores={scores}
              athleticV3={athleticV3}
              onEdit={handleEdit}
              homeStats={homeStats}
              collegeStats={collegeStats}
              loadingStats={loadingStats}
              statsError={statsError}
              summaryLoading={summaryLoading}
              summaryError={summaryError}
              onRegenerateSummary={handleRegenerateSummary}
              allAthletes={allAthletes}
              onAthleteClick={onSelectAthlete}
              onRefreshStats={handleRefreshStats}
              refreshingStats={refreshingStats}
              actionLoading={actionLoading}
              actionOutput={actionOutput}
              onAIAction={handleAIAction}
              onCloseActionOutput={() => setActionOutput(null)}
              onRegenerateAction={handleRegenerateAction}
            />
          )}
          {activeTab === 'academics' && (
            <AcademicsTab athlete={athlete} scores={scores} onEdit={handleEdit} />
          )}
          {activeTab === 'placement' && (
            <PlacementTab athlete={athlete} scores={scores} onEdit={handleEdit} />
          )}
        </div>
      </div>
    </>
  )
})

export default DetailPanel
