/**
 * Stats Preview Modal
 * Displays scraped stats for review before saving to database.
 * Allows inline editing of individual cells.
 */
import { useState, useEffect } from 'react'
import { Button, IconButton, Icon } from './ui'

export function StatsPreviewModal({ isOpen, type, scrapedData, url, onSave, onCancel }) {
    const [editableSeasons, setEditableSeasons] = useState([])

    // Initialize editable data when modal opens
    useEffect(() => {
        if (scrapedData?.seasons) {
            setEditableSeasons(scrapedData.seasons.map(s => ({ ...s })))
        }
    }, [scrapedData])

    if (!isOpen || !scrapedData) return null

    const handleCellChange = (index, field, value) => {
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
                                    <th>GP</th>
                                    <th>Goals</th>
                                    <th>Assists</th>
                                </tr>
                            </thead>
                            <tbody>
                                {editableSeasons.map((s, i) => (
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
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <table className="stats-preview-table">
                            <thead>
                                <tr>
                                    <th>Year</th>
                                    <th>GP</th>
                                    <th>GS</th>
                                    <th>Goals</th>
                                    <th>Assists</th>
                                    <th>Min</th>
                                </tr>
                            </thead>
                            <tbody>
                                {editableSeasons.map((s, i) => (
                                    <tr key={i}>
                                        <td>Year {i + 1}</td>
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
                        Summary: {totalGames} games, {totalGoals} goals, {totalAssists} assists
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
