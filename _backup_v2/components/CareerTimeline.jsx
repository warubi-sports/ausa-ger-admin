import { useState } from 'react'

// Visual career timeline showing home seasons + college seasons
export function CareerTimeline({ athlete, onEdit }) {
    const [expanded, setExpanded] = useState({ home: true, college: true })

    // Build home seasons array from athlete data
    const homeSeasons = []
    for (let i = 1; i <= 4; i++) {
        const club = athlete[`home_season_${i}_club_name`]
        if (club) {
            homeSeasons.push({
                year: i,
                club,
                level: athlete[`home_season_${i}_level_category`] || '',
                tier: athlete[`home_season_${i}_tier_division`] || '',
                games: athlete[`home_season_${i}_games_played`] || '',
                goals: athlete[`home_season_${i}_goals`] || '',
                assists: athlete[`home_season_${i}_assists`] || '',
                minutes: athlete[`home_season_${i}_minutes_played`] || ''
            })
        }
    }

    // Build college seasons array  
    const collegeSeasons = []
    const yearLabels = ['Freshman', 'Sophomore', 'Junior', 'Senior', '5th Year']
    for (let i = 1; i <= 5; i++) {
        const club = athlete[`college_year_${i}_club`]
        const url = athlete[`college_year_${i}_url`]
        if (club || url) {
            collegeSeasons.push({
                year: i,
                label: yearLabels[i - 1],
                club: club || '',
                division: athlete[`college_year_${i}_division`] || '',
                url: url || '',
                games: athlete[`college_year_${i}_games`] || '',
                goals: athlete[`college_year_${i}_goals`] || '',
                assists: athlete[`college_year_${i}_assists`] || '',
                minutes: athlete[`college_year_${i}_minutes`] || ''
            })
        }
    }

    // Transfermarkt URL (from home_statistics_url)
    const transfermarktUrl = athlete.home_statistics_url

    return (
        <div className="career-timeline">
            {/* Home Country Section */}
            <div className="timeline-section">
                <div
                    className="timeline-header"
                    onClick={() => setExpanded(e => ({ ...e, home: !e.home }))}
                >
                    <span className="timeline-icon">🏠</span>
                    <span className="timeline-title">Home Country</span>
                    <span className="timeline-count">{homeSeasons.length} seasons</span>
                    <span className="timeline-toggle">{expanded.home ? '▼' : '▶'}</span>
                </div>

                {expanded.home && (
                    <div className="timeline-content">
                        {transfermarktUrl && (
                            <a
                                href={transfermarktUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="stats-link transfermarkt"
                            >
                                📊 Transfermarkt Profile
                            </a>
                        )}

                        {homeSeasons.length > 0 ? (
                            <div className="season-cards">
                                {homeSeasons.map(s => (
                                    <div key={s.year} className="season-card home">
                                        <div className="season-year">Season {s.year}</div>
                                        <div className="season-club">{s.club}</div>
                                        <div className="season-level">{s.level} {s.tier && `• ${s.tier}`}</div>
                                        <div className="season-stats">
                                            {s.games && <span>{s.games} GP</span>}
                                            {s.goals && <span>{s.goals} G</span>}
                                            {s.assists && <span>{s.assists} A</span>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="empty-message">
                                No home seasons recorded.
                                <button className="add-link" onClick={() => onEdit?.('home_season_1_club_name')}>
                                    + Add season
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* US College Section */}
            <div className="timeline-section">
                <div
                    className="timeline-header college"
                    onClick={() => setExpanded(e => ({ ...e, college: !e.college }))}
                >
                    <span className="timeline-icon">🇺🇸</span>
                    <span className="timeline-title">US College</span>
                    <span className="timeline-count">{collegeSeasons.length} years</span>
                    <span className="timeline-toggle">{expanded.college ? '▼' : '▶'}</span>
                </div>

                {expanded.college && (
                    <div className="timeline-content">
                        {collegeSeasons.length > 0 ? (
                            <div className="season-cards">
                                {collegeSeasons.map(s => (
                                    <div key={s.year} className="season-card college">
                                        <div className="season-year">{s.label}</div>
                                        <div className="season-club">{s.club}</div>
                                        <div className="season-level">{s.division}</div>
                                        <div className="season-stats">
                                            {s.games && <span>{s.games} GP</span>}
                                            {s.goals && <span>{s.goals} G</span>}
                                            {s.assists && <span>{s.assists} A</span>}
                                        </div>
                                        {s.url && (
                                            <a
                                                href={s.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="season-link"
                                            >
                                                🔗 Stats
                                            </a>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="empty-message">
                                No college seasons recorded.
                                <button className="add-link" onClick={() => onEdit?.('college_year_1_club')}>
                                    + Add year
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Career Summary */}
            {(homeSeasons.length > 0 || collegeSeasons.length > 0) && (
                <div className="career-summary">
                    <strong>Career Totals:</strong>
                    {' '}
                    {homeSeasons.length + collegeSeasons.length} seasons tracked
                    {homeSeasons.length > 0 && ` • ${homeSeasons.reduce((sum, s) => sum + (parseInt(s.goals) || 0), 0)} home goals`}
                    {collegeSeasons.length > 0 && ` • ${collegeSeasons.reduce((sum, s) => sum + (parseInt(s.goals) || 0), 0)} college goals`}
                </div>
            )}
        </div>
    )
}
