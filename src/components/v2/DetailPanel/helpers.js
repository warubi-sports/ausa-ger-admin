/**
 * DetailPanel Helper Functions
 * Pure utility functions for formatting and calculations
 */

/**
 * Format height from cm to ft/in
 */
export function formatHeight(cm) {
  if (!cm) return null
  const inches = Math.round(cm / 2.54)
  const feet = Math.floor(inches / 12)
  const remainingInches = inches % 12
  return `${feet}'${remainingInches}"`
}

/**
 * Format date for display
 */
export function formatDate(dateStr) {
  if (!dateStr) return null
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}

/**
 * Check if athlete has any college stats
 */
export function hasCollegeStats(athlete) {
  if (!athlete) return false
  for (let year = 1; year <= 5; year++) {
    if (athlete[`college_year_${year}_games`] || athlete[`college_year_${year}_goals`]) {
      return true
    }
  }
  return false
}

/**
 * Render inline bold text safely (returns array of objects for React rendering)
 * Converts **text** to strong elements
 */
export function renderBoldText(text) {
  if (!text) return null
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    if (/^\*\*(.+)\*\*$/.test(part)) {
      return { type: 'strong', key: i, content: part.slice(2, -2) }
    }
    return { type: 'span', key: i, content: part }
  })
}

/**
 * Tab configuration
 */
export const TABS = [
  { id: 'overview', label: 'Overview', icon: 'User' },
  { id: 'academics', label: 'Academics', icon: 'GraduationCap' },
  { id: 'placement', label: 'Placement', icon: 'Target' }
]
