/**
 * StatsOverview Helpers - Pure utility functions for stats formatting
 */

/**
 * Format relative time (e.g., "2 days ago", "3 weeks ago")
 */
export function formatRelativeTime(dateStr) {
  if (!dateStr) return null
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now - date
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'today'
  if (diffDays === 1) return 'yesterday'
  if (diffDays < 7) return `${diffDays}d ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`
  return `${Math.floor(diffDays / 365)}y ago`
}

/**
 * Format league tier display
 */
export function formatLeagueTier(season) {
  if (season.league_tier_computed) {
    return `Tier ${season.league_tier_computed}`
  }
  if (season.league_tier) {
    return season.league_tier
  }
  if (season.league_age_group) {
    return season.league_age_group
  }
  return null
}

/**
 * Get tier color class
 */
export function getTierColor(tier) {
  if (!tier) return ''
  const tierNum = parseInt(tier.replace(/\D/g, ''))
  if (tierNum <= 3) return 'tier-pro'      // Professional level
  if (tierNum <= 5) return 'tier-semi'     // Semi-pro
  if (tierNum <= 7) return 'tier-amateur'  // Amateur
  return 'tier-youth'
}

/**
 * Get CSS class for division badge
 */
export function getDivisionClass(division) {
  if (!division) return ''
  const div = division.toLowerCase()
  if (div.includes('division i') || div.includes('d1') || div === 'ncaa division i') return 'div-d1'
  if (div.includes('division ii') || div.includes('d2') || div === 'ncaa division ii') return 'div-d2'
  if (div.includes('division iii') || div.includes('d3') || div === 'ncaa division iii') return 'div-d3'
  if (div.includes('naia')) return 'div-naia'
  if (div.includes('njcaa') || div.includes('juco')) return 'div-njcaa'
  return 'div-other'
}

/**
 * Format division for display (short form)
 */
export function formatDivision(division) {
  if (!division) return '—'
  const div = division.toLowerCase()
  if (div.includes('division i') && !div.includes('ii') && !div.includes('iii')) return 'D1'
  if (div.includes('d1') && !div.includes('d2') && !div.includes('d3')) return 'D1'
  if (div.includes('division ii') || div.includes('d2')) return 'D2'
  if (div.includes('division iii') || div.includes('d3')) return 'D3'
  if (div.includes('naia')) return 'NAIA'
  if (div.includes('njcaa')) return 'NJCAA'
  if (div.includes('juco')) return 'JUCO'
  return division.slice(0, 6)
}

/**
 * Height thresholds for display context by position
 */
export const HEIGHT_CONTEXT = {
  goalkeeper: { ideal: 187, good: 183, label: 'GK' },
  defender: { ideal: 186, good: 181, label: 'CB' },
  forward: { ideal: 186, good: 180, label: 'ST' },
  midfielder: { ideal: 178, good: 173, label: 'MF' },
  fullback: { ideal: 180, good: 175, label: 'FB' },
  winger: { ideal: 175, good: 170, label: 'WG' }
}
