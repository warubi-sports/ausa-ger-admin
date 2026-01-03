/**
 * AthleteList v2 - Clean, Fast, Beautiful
 *
 * A refined athlete list with:
 * - Responsive design (table on desktop, cards on mobile)
 * - Smooth animations
 * - Clear visual hierarchy
 * - Status at a glance
 */

import { memo, useCallback } from 'react'
import { Icon } from '../ui'
import { StatusBadge } from './StatusBadge'
import { AthleteRow } from './AthleteRow'
import { AthleteCard } from './AthleteCard'
import { EmptyState } from './EmptyState'
import './AthleteList.css'

/**
 * Main athlete list component
 * Renders BOTH layouts (table and cards) and lets CSS media queries control visibility.
 * This avoids issues with React state not updating on window resize.
 */
export const AthleteList = memo(function AthleteList({
  athletes,
  onSelectAthlete,
  selectedId
}) {
  const handleSelect = useCallback((athlete) => {
    onSelectAthlete?.(athlete)
  }, [onSelectAthlete])

  if (athletes.length === 0) {
    return <EmptyState />
  }

  // Render BOTH layouts - CSS media queries control which one is visible
  return (
    <>
      {/* Mobile: Card layout (CSS hides on desktop) */}
      <div className="athlete-list-mobile">
        {athletes.map((athlete, index) => (
          <AthleteCard
            key={athlete.id}
            athlete={athlete}
            onClick={() => handleSelect(athlete)}
            isSelected={athlete.id === selectedId}
            style={{ '--delay': `${index * 30}ms` }}
          />
        ))}
      </div>

      {/* Desktop: Table layout (CSS hides on mobile) */}
      <div className="athlete-list-desktop">
        <table className="athlete-table">
          <thead>
            <tr>
              <th className="col-name">Athlete</th>
              <th className="col-sport">Sport</th>
              <th className="col-status">Status</th>
              <th className="col-class">Class</th>
              <th className="col-location">Location</th>
              <th className="col-scores">Scores</th>
              <th className="col-actions"></th>
            </tr>
          </thead>
          <tbody>
            {athletes.map((athlete, index) => (
              <AthleteRow
                key={athlete.id}
                athlete={athlete}
                onClick={() => handleSelect(athlete)}
                isSelected={athlete.id === selectedId}
                style={{ '--delay': `${index * 20}ms` }}
              />
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
})

export default AthleteList
