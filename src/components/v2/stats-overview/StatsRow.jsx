/**
 * StatsRow - Stats table row components
 */

import { memo, useMemo } from 'react'
import { formatLeagueTier, getTierColor } from './helpers'

/**
 * Stats Table Row
 */
export const StatsRow = memo(function StatsRow({ season, showClub = true }) {
  const tier = formatLeagueTier(season)

  return (
    <tr className={`stats-row ${getTierColor(tier)}`}>
      <td className="season-year">{season.season_year || season.year || '—'}</td>
      {showClub && (
        <td className="club-name" title={season.club_name}>
          {season.club_name?.slice(0, 20) || '—'}
          {season.club_name?.length > 20 && '...'}
        </td>
      )}
      <td className="stat-cell">{season.games_played ?? season.games ?? '—'}</td>
      <td className="stat-cell">{season.goals ?? '—'}</td>
      <td className="stat-cell">{season.assists ?? '—'}</td>
      <td className="stat-cell minutes">{season.minutes_played ?? season.minutes ?? '—'}</td>
      {tier && <td className="tier-badge">{tier}</td>}
    </tr>
  )
})

/**
 * Stats Totals Row
 */
export const StatsTotals = memo(function StatsTotals({ stats, label = 'Total' }) {
  const totals = useMemo(() => {
    return stats.reduce((acc, s) => ({
      games: acc.games + (s.games_played || s.games || 0),
      goals: acc.goals + (s.goals || 0),
      assists: acc.assists + (s.assists || 0),
      minutes: acc.minutes + (s.minutes_played || s.minutes || 0)
    }), { games: 0, goals: 0, assists: 0, minutes: 0 })
  }, [stats])

  if (totals.games === 0) return null

  return (
    <tr className="stats-totals">
      <td className="total-label" colSpan={2}>{label}</td>
      <td className="stat-cell">{totals.games}</td>
      <td className="stat-cell">{totals.goals}</td>
      <td className="stat-cell">{totals.assists}</td>
      <td className="stat-cell minutes">{totals.minutes}</td>
    </tr>
  )
})
