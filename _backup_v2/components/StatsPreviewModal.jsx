/**
 * Stats Preview Modal
 * Displays scraped stats for review before saving to database.
 * Allows inline editing of individual cells.
 * Includes automatic German league classification (Category + Tier).
 */
import { useState, useEffect, useMemo } from 'react'
import { Button, IconButton, Icon } from './ui'
import {
    classifyGermanLeague,
    getTierClass,
    getCategoryClass
} from '../lib/leagueClassifier'

export function StatsPreviewModal({ isOpen, type, scrapedData, url, onSave, onCancel }) {
    const [editableSeasons, setEditableSeasons] = useState([])

    // Initialize editable data when modal opens
    useEffect(() => {
        if (scrapedData?.seasons) {
            // Add classification fields to each season
            setEditableSeasons(scrapedData.seasons.map(s => {
                const classification = classifyGermanLeague(s.levelCategory)
                return {
                    ...s,
                    leagueCategory: classification.category,
                    leagueAgeGroup: classification.ageGroup,
                    leagueTier: classification.tier
                }
            }))
        }
    }, [scrapedData])

    // Compute classifications for display (recomputes when levelCategory changes)
    const classifications = useMemo(() => {
        return editableSeasons.map(s => classifyGermanLeague(s.levelCategory))
    }, [editableSeasons])

    // Find highest tier achieved (lowest number = best)
    const highestTier = useMemo(() => {
        const tiers = classifications.map(c => c.tier).filter(t => t !== null)
        return tiers.length > 0 ? Math.min(...tiers) : null
    }, [classifications])

    if (!isOpen || !scrapedData) return null

    const handleCellChange = (index, field, value) => {
        setEditableSeasons(prev => prev.map((season, i) => {
            if (i !== index) return season

            const updated = { ...season, [field]: value }

            // When levelCategory changes, re-classify automatically
            if (field === 'levelCategory') {
                const classification = classifyGermanLeague(value)
                updated.leagueCategory = classification.category
                updated.leagueAgeGroup = classification.ageGroup
                updated.leagueTier = classification.tier
            }

            return updated
        }))
    }

    // Handle manual category/tier override
    const handleClassificationChange = (index, field, value) => {
        setEditableSeasons(prev => prev.map((season, i) =>
            i === index ? { ...season, [field]: value } : season
        ))
    }

    // Parse number from input (empty string → null)
    const parseNum = (val) => val === '' ? null : parseInt(val) || 0

    const handleSave = () => {
        onSave(editableSeasons)
    }

    // Calculate summary
    const totalGames = editableSeasons.reduce((sum, s) => sum + (s.gamesPlayed || 0), 0)
    const totalGoals = editableSeasons.reduce((sum, s) => sum + (s.goals || 0), 0)
    const totalAssists = editableSeasons.reduce((sum, s) => sum + (s.assists || 0), 0)

    // Extract domain from URL for display
    const sourceDomain = url ? new URL(url).hostname.replace('www.', '') : 'Unknown'

    return (
        <div className="ai-modal-overlay" onClick={onCancel}>
            <div className="ai-modal stats-preview-modal" onClick={e => e.stopPropagation()}>
                <div className="ai-modal-header">
                    <div className="ai-modal-title">
                        <Icon name="Table" size="md" color="primary" />
                        <h3>Preview Scraped Stats</h3>
                    </div>
                    <IconButton icon="X" label="Close" onClick={onCancel} />
                </div>

                <div className="ai-modal-content">
                    <div className="stats-preview-source">
                        <span className="stats-preview-label">Source:</span>
                        <span className="stats-preview-url">{sourceDomain}</span>
                        <span className="stats-preview-count">Found {editableSeasons.length} season{editableSeasons.length !== 1 ? 's' : ''}</span>
                    </div>

                    {type === 'home' ? (
                        <table className="stats-preview-table">
                            <thead>
                                <tr>
                                    <th>Season</th>
                                    <th>Club</th>
                                    <th>Level</th>
                                    <th>Category</th>
                                    <th>Tier</th>
                                    <th>GP</th>
                                    <th>G</th>
                                    <th>A</th>
                                </tr>
                            </thead>
                            <tbody>
                                {editableSeasons.map((s, i) => {
                                    const cls = classifications[i] || {}
                                    return (
                                        <tr key={i}>
                                            <td>
                                                <input
                                                    value={s.seasonYear || ''}
                                                    onChange={e => handleCellChange(i, 'seasonYear', e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    value={s.clubName || ''}
                                                    onChange={e => handleCellChange(i, 'clubName', e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    value={s.levelCategory || ''}
                                                    onChange={e => handleCellChange(i, 'levelCategory', e.target.value)}
                                                />
                                            </td>
                                            <td className="classification-cell">
                                                <select
                                                    className={`classification-badge ${getCategoryClass(s.leagueCategory)}`}
                                                    value={s.leagueCategory || 'Adult'}
                                                    onChange={e => handleClassificationChange(i, 'leagueCategory', e.target.value)}
                                                >
                                                    <option value="Youth">Youth</option>
                                                    <option value="Adult">Adult</option>
                                                </select>
                                                {s.leagueCategory === 'Youth' && s.leagueAgeGroup && (
                                                    <span className="age-group-label">{s.leagueAgeGroup}</span>
                                                )}
                                            </td>
                                            <td className="classification-cell">
                                                <select
                                                    className={`classification-badge ${getTierClass(s.leagueTier)}`}
                                                    value={s.leagueTier || ''}
                                                    onChange={e => handleClassificationChange(i, 'leagueTier', e.target.value ? parseInt(e.target.value) : null)}
                                                >
                                                    <option value="">—</option>
                                                    <option value="1">1st</option>
                                                    <option value="2">2nd</option>
                                                    <option value="3">3rd</option>
                                                    <option value="4">4th</option>
                                                    <option value="5">5th</option>
                                                    <option value="6">6th</option>
                                                    <option value="7">7th</option>
                                                    <option value="8">8th</option>
                                                </select>
                                            </td>
                                            <td>
                                                <input
                                                    type="number"
                                                    value={s.gamesPlayed ?? ''}
                                                    onChange={e => handleCellChange(i, 'gamesPlayed', parseNum(e.target.value))}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="number"
                                                    value={s.goals ?? ''}
                                                    onChange={e => handleCellChange(i, 'goals', parseNum(e.target.value))}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="number"
                                                    value={s.assists ?? ''}
                                                    onChange={e => handleCellChange(i, 'assists', parseNum(e.target.value))}
                                                />
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    ) : (
                        <table className="stats-preview-table college-stats-table">
                            <thead>
                                <tr>
                                    <th>Season</th>
                                    <th>School</th>
                                    <th>Division</th>
                                    <th>GP</th>
                                    <th>GS</th>
                                    <th>G</th>
                                    <th>A</th>
                                    <th>Min</th>
                                </tr>
                            </thead>
                            <tbody>
                                {editableSeasons.map((s, i) => (
                                    <tr key={i}>
                                        <td>
                                            <input
                                                value={s.seasonYear || ''}
                                                onChange={e => handleCellChange(i, 'seasonYear', e.target.value)}
                                                placeholder="2024"
                                                style={{ width: '60px' }}
                                            />
                                        </td>
                                        <td>
                                            <input
                                                value={s.schoolName || scrapedData?.university || ''}
                                                onChange={e => handleCellChange(i, 'schoolName', e.target.value)}
                                                placeholder="School"
                                                style={{ width: '120px' }}
                                            />
                                        </td>
                                        <td>
                                            <select
                                                value={s.division || scrapedData?.division || ''}
                                                onChange={e => handleCellChange(i, 'division', e.target.value)}
                                                className="division-select"
                                            >
                                                <option value="">—</option>
                                                <option value="NCAA Division I">D1</option>
                                                <option value="NCAA Division II">D2</option>
                                                <option value="NCAA Division III">D3</option>
                                                <option value="NAIA">NAIA</option>
                                                <option value="NJCAA">NJCAA</option>
                                            </select>
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                value={s.gamesPlayed ?? s.appearances ?? ''}
                                                onChange={e => handleCellChange(i, 'gamesPlayed', parseNum(e.target.value))}
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                value={s.gamesStarted ?? ''}
                                                onChange={e => handleCellChange(i, 'gamesStarted', parseNum(e.target.value))}
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                value={s.goals ?? ''}
                                                onChange={e => handleCellChange(i, 'goals', parseNum(e.target.value))}
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                value={s.assists ?? ''}
                                                onChange={e => handleCellChange(i, 'assists', parseNum(e.target.value))}
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                value={s.minutesPlayed ?? ''}
                                                onChange={e => handleCellChange(i, 'minutesPlayed', parseNum(e.target.value))}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    <div className="stats-preview-summary">
                        <span>Summary: {totalGames} games, {totalGoals} goals, {totalAssists} assists</span>
                        {type === 'home' && highestTier && (
                            <span className="highest-tier">
                                | Highest: <span className={`classification-badge ${getTierClass(highestTier)}`}>
                                    {highestTier === 1 ? '1st' : highestTier === 2 ? '2nd' : highestTier === 3 ? '3rd' : `${highestTier}th`} Division
                                </span>
                            </span>
                        )}
                    </div>
                </div>

                <div className="ai-modal-actions">
                    <Button variant="ghost" onClick={onCancel}>Cancel</Button>
                    <Button variant="primary" leftIcon="Save" onClick={handleSave}>
                        Save to Database
                    </Button>
                </div>
            </div>
        </div>
    )
}
