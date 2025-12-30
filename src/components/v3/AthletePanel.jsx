/**
 * AthletePanel - Slide-out detail view for quick evaluation
 *
 * Layout:
 * 1. Header (name, status, close)
 * 2. ScoreBar (3 prominent scores)
 * 3. SeasonGrid (German + US seasons)
 * 4. AI Summary (brief, strengths, gaps)
 * 5. QuickLinks (video, profile)
 * 6. EligibilityBudget (badges + range)
 */

import { useMemo, useState } from 'react'
import { Icon, Button } from '../ui'
import {
  getAthleticScore,
  getAcademicScore,
  getProfileReadiness
} from '../../lib/scoringService'
import { generateQuickSummary, saveAthleteSummary } from '../../lib/summaryService'

// Score labels
const getScoreLabel = (score, type) => {
  if (type === 'athletic') {
    if (score >= 80) return 'D1 Fit'
    if (score >= 60) return 'D2 Fit'
    if (score >= 40) return 'D3/NAIA'
    return 'Developing'
  }
  if (type === 'academic') {
    if (score >= 80) return 'Strong'
    if (score >= 60) return 'Solid'
    if (score >= 40) return 'Needs Work'
    return 'At Risk'
  }
  if (type === 'readiness') {
    if (score >= 80) return 'Ready'
    if (score >= 60) return 'Almost'
    if (score >= 40) return 'Building'
    return 'New'
  }
  return ''
}

// Score color
const getScoreColor = (score) => {
  if (score >= 80) return 'green'
  if (score >= 60) return 'amber'
  if (score >= 40) return 'orange'
  return 'red'
}

// ScoreBar component
function ScoreBar({ athlete }) {
  const athleticResult = useMemo(() => getAthleticScore(athlete), [athlete])
  const academicResult = useMemo(() => getAcademicScore(athlete), [athlete])
  const readinessResult = useMemo(() => getProfileReadiness(athlete), [athlete])

  const scores = [
    {
      label: 'Athletic',
      value: athleticResult?.score || 0,
      type: 'athletic',
      icon: 'Dumbbell'
    },
    {
      label: 'Academic',
      value: academicResult?.score || 0,
      type: 'academic',
      icon: 'GraduationCap'
    },
    {
      label: 'Readiness',
      value: readinessResult?.percentage || 0,
      type: 'readiness',
      icon: 'Target'
    }
  ]

  return (
    <div className="v3-score-bar">
      {scores.map(score => (
        <div key={score.label} className="v3-score-item">
          <div className="v3-score-header">
            <Icon name={score.icon} size="sm" />
            <span>{score.label}</span>
          </div>
          <div className={`v3-score-value ${getScoreColor(score.value)}`}>
            {score.value > 0 ? Math.round(score.value) : '—'}
          </div>
          <div className={`v3-score-label ${getScoreColor(score.value)}`}>
            {score.value > 0 ? getScoreLabel(score.value, score.type) : 'No data'}
          </div>
        </div>
      ))}
    </div>
  )
}

// SeasonGrid component
function SeasonGrid({ athlete }) {
  // German seasons (home stats)
  const germanSeasons = []
  for (let i = 1; i <= 5; i++) {
    const team = athlete[`home_stats_season_${i}_team`]
    const games = athlete[`home_stats_season_${i}_games`]
    const goals = athlete[`home_stats_season_${i}_goals`]
    const assists = athlete[`home_stats_season_${i}_assists`]

    if (team || games) {
      germanSeasons.push({
        year: athlete[`home_stats_season_${i}_year`] || `Season ${i}`,
        team: team || '—',
        stats: games ? `${games}G ${goals || 0}⚽ ${assists || 0}A` : '—'
      })
    }
  }

  // US seasons (college stats)
  const usSeasons = []
  for (let i = 1; i <= 4; i++) {
    const team = athlete[`college_year_${i}_team`]
    const games = athlete[`college_year_${i}_games`]
    const goals = athlete[`college_year_${i}_goals`]
    const assists = athlete[`college_year_${i}_assists`]

    if (team || games) {
      usSeasons.push({
        year: `Y${i}`,
        team: team || '—',
        stats: games ? `${games}G ${goals || 0}⚽ ${assists || 0}A` : '—'
      })
    }
  }

  if (germanSeasons.length === 0 && usSeasons.length === 0) {
    return (
      <div className="v3-season-grid empty">
        <Icon name="Calendar" size="md" />
        <span>No season data</span>
      </div>
    )
  }

  return (
    <div className="v3-season-grid">
      {germanSeasons.length > 0 && (
        <div className="v3-season-column">
          <h4><Icon name="Flag" size="sm" /> German Seasons</h4>
          <table>
            <tbody>
              {germanSeasons.slice(0, 4).map((s, i) => (
                <tr key={i}>
                  <td className="year">{s.year}</td>
                  <td className="team">{s.team}</td>
                  <td className="stats">{s.stats}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {usSeasons.length > 0 && (
        <div className="v3-season-column">
          <h4><Icon name="Star" size="sm" /> US Seasons</h4>
          <table>
            <tbody>
              {usSeasons.map((s, i) => (
                <tr key={i}>
                  <td className="year">{s.year}</td>
                  <td className="team">{s.team}</td>
                  <td className="stats">{s.stats}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// AISummary component
function AISummary({ athlete, onRefresh }) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState(null)

  const summary = athlete.ai_quick_summary
  const strengths = athlete.ai_summary_strengths
  const gaps = athlete.ai_summary_gaps

  // Handle generate
  const handleGenerate = async () => {
    setIsGenerating(true)
    setError(null)
    try {
      const result = await generateQuickSummary(athlete)
      await saveAthleteSummary(athlete.id, result, null)
      if (onRefresh) onRefresh()
    } catch (err) {
      setError(err.message || 'Failed to generate summary')
    } finally {
      setIsGenerating(false)
    }
  }

  if (!summary && !strengths && !gaps) {
    return (
      <div className="v3-ai-summary empty">
        <Icon name="Sparkles" size="md" />
        <span>AI summary not generated yet</span>
        <Button
          variant="primary"
          size="sm"
          onClick={handleGenerate}
          disabled={isGenerating}
          style={{ marginTop: '12px' }}
        >
          {isGenerating ? (
            <><Icon name="Loader2" size="sm" className="spinner" /> Generating...</>
          ) : (
            <><Icon name="Sparkles" size="sm" /> Generate Summary</>
          )}
        </Button>
        {error && <span className="v3-error-text">{error}</span>}
      </div>
    )
  }

  // Parse strengths/gaps (stored as comma-separated or JSON)
  const parseList = (value) => {
    if (!value) return []
    if (Array.isArray(value)) return value
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? parsed : [value]
    } catch {
      return value.split(',').map(s => s.trim()).filter(Boolean)
    }
  }

  const strengthsList = parseList(strengths)
  const gapsList = parseList(gaps)

  return (
    <div className="v3-ai-summary">
      <div className="v3-ai-summary-header">
        <h4><Icon name="Sparkles" size="sm" /> AI Summary</h4>
        <button
          className="v3-regenerate-btn"
          onClick={handleGenerate}
          disabled={isGenerating}
          title="Regenerate summary"
        >
          <Icon name={isGenerating ? "Loader2" : "RefreshCw"} size="sm" className={isGenerating ? "spinner" : ""} />
        </button>
      </div>
      {summary && <p className="v3-summary-text">{summary}</p>}

      <div className="v3-tags">
        {strengthsList.map((s, i) => (
          <span key={i} className="v3-tag strength">
            <Icon name="Plus" size="xs" /> {s}
          </span>
        ))}
        {gapsList.map((g, i) => (
          <span key={i} className="v3-tag gap">
            <Icon name="Minus" size="xs" /> {g}
          </span>
        ))}
      </div>
      {error && <span className="v3-error-text">{error}</span>}
    </div>
  )
}

// QuickLinks component
function QuickLinks({ athlete }) {
  const links = [
    { label: 'Video', url: athlete.highlight_video_url, icon: 'Play' },
    { label: 'Full', url: athlete.full_game_1_url, icon: 'Film' },
    { label: 'Profile', url: athlete.ausa_profile_url, icon: 'User' },
    { label: 'Deal', url: athlete.pipedrive_deal_url, icon: 'Briefcase' }
  ].filter(l => l.url)

  if (links.length === 0) {
    return null
  }

  return (
    <div className="v3-quick-links">
      {links.map(link => (
        <a
          key={link.label}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="v3-quick-link"
        >
          <Icon name={link.icon} size="sm" />
          <span>{link.label}</span>
        </a>
      ))}
    </div>
  )
}

// EligibilityBudget component
function EligibilityBudget({ athlete }) {
  // Eligibility badges
  const badges = []
  if (athlete.eligible_ncaa_d1) badges.push('D1')
  if (athlete.eligible_ncaa_d2) badges.push('D2')
  if (athlete.eligible_ncaa_d3) badges.push('D3')
  if (athlete.eligible_naia) badges.push('NAIA')
  if (athlete.eligible_njcaa) badges.push('NJCAA')

  // Budget
  const min = athlete.budget_min
  const max = athlete.budget_max
  const formatK = (n) => n >= 1000 ? `$${Math.round(n/1000)}K` : `$${n}`
  const budgetText = min && max && min !== max
    ? `${formatK(min)} - ${formatK(max)}`
    : min || max
      ? formatK(min || max)
      : 'Not specified'

  return (
    <div className="v3-eligibility-budget">
      <div className="v3-eligibility">
        <span className="v3-label">Eligible:</span>
        {badges.length > 0 ? (
          <span className="v3-badges">
            {badges.map(b => (
              <span key={b} className="v3-badge-item">{b}</span>
            ))}
          </span>
        ) : (
          <span className="v3-no-data">Not set</span>
        )}
      </div>
      <div className="v3-budget">
        <span className="v3-label">Budget:</span>
        <span className="v3-value">{budgetText}</span>
      </div>
    </div>
  )
}

// Main AthletePanel component
export function AthletePanel({ athlete, onClose, onRefresh }) {
  if (!athlete) return null

  return (
    <div className="v3-panel-overlay" onClick={onClose}>
      <aside className="v3-panel" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <header className="v3-panel-header">
          <div className="v3-panel-title">
            <h2>{athlete.first_name} {athlete.last_name}</h2>
            <div className="v3-panel-meta">
              <span>{athlete.position_primary || 'No position'}</span>
              <span>•</span>
              <span className={`v3-status ${(athlete.process_status || '').toLowerCase().replace(/\s+/g, '-')}`}>
                {athlete.process_status || 'Unknown'}
              </span>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <Icon name="X" size="md" />
          </Button>
        </header>

        {/* Content */}
        <div className="v3-panel-content">
          <ScoreBar athlete={athlete} />
          <SeasonGrid athlete={athlete} />
          <AISummary athlete={athlete} onRefresh={onRefresh} />
          <QuickLinks athlete={athlete} />
          <EligibilityBudget athlete={athlete} />
        </div>

        {/* Footer */}
        <footer className="v3-panel-footer">
          <span className="v3-panel-id">ID: {athlete.athlete_id}</span>
          <span className="v3-panel-class">
            Class: {athlete.recruiting_class || 'Unassigned'}
          </span>
        </footer>
      </aside>
    </div>
  )
}
