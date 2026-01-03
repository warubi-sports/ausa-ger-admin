/**
 * AppPreview - Test page for v2 redesign
 *
 * Access at: /v2
 *
 * This lets us preview and test the new design
 * without breaking the existing app.
 */

import { useState, useMemo } from 'react'
import { useAuth } from '../../lib/auth'
import { useAthleteData, useFilterOptions } from '../../lib/useAthleteData'
import { Login } from '../Login'
import { Icon, Button } from '../ui'
import { PulseButton } from '../Pulse'
import {
  AthleteList,
  StatusBadge,
  DetailPanel,
  PageLoading,
  SkeletonList,
  ErrorState,
  TableView
} from './index'
import './AthleteList.css'
import './AppPreview.css'
import './TableView.css'

// Cycle configuration
const CYCLES = [
  { id: 'fall-2026', label: 'Fall 2026', icon: 'Leaf' },
  { id: 'spring-2026', label: 'Spring 2026', icon: 'Flower2' },
  { id: '2025', label: '2025', icon: 'Calendar' },
  { id: 'historical', label: 'Historical', icon: 'Archive' },
  { id: 'unassigned', label: 'Unassigned', icon: 'HelpCircle' },
  { id: 'all', label: 'All', icon: 'Users' }
]

export function AppPreview() {
  const { user, profile, loading: authLoading, signOut } = useAuth()

  // Filter state
  const [filters, setFilters] = useState({
    cycle: 'fall-2026',
    search: '',
    sport: '',
    status: '',
    recruitingClass: ''
  })

  // Selected athlete
  const [selectedAthlete, setSelectedAthlete] = useState(null)

  // Mobile detection
  const [isMobile] = useState(() => window.innerWidth < 768)

  // View mode: 'list' (default) or 'table'
  const [viewMode, setViewMode] = useState('list')

  // Load athlete data
  const {
    athletes,
    allAthletes,
    stats,
    totalStats,
    status,
    isLoading,
    isError,
    error,
    refresh,
    loadTime
  } = useAthleteData(filters)

  // Get filter options from data
  const filterOptions = useFilterOptions(allAthletes)

  // Auth loading
  if (authLoading) {
    return <PageLoading message="Checking authentication..." />
  }

  // Not logged in
  if (!user) {
    return <Login />
  }

  // Handle filter changes
  const updateFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  return (
    <div className="app-v2">
      {/* Header */}
      <header className="header-v2">
        <div className="header-left">
          <div className="logo">
            <Icon name="Zap" size="md" color="amber" />
            <span className="logo-text">Quick View</span>
            <span className="version-badge">v2</span>
          </div>
        </div>

        <div className="header-center">
          {/* Stats Summary */}
          {status === 'success' && (
            <div className="header-stats">
              <div className="stat">
                <span className="stat-value">{totalStats.total}</span>
                <span className="stat-label">Athletes</span>
              </div>
              <div className="stat stat-success">
                <span className="stat-value">{totalStats.readyToPromote}</span>
                <span className="stat-label">Ready</span>
              </div>
              <div className="stat stat-info">
                <span className="stat-value">{totalStats.placed}</span>
                <span className="stat-label">Placed</span>
              </div>
            </div>
          )}
        </div>

        <div className="header-right">
          <div className="user-info-v2">
            <span className="user-email">{user.email}</span>
            <span className={`role-badge-v2 role-${profile?.role || 'viewer'}`}>
              {profile?.role === 'admin' ? 'Admin' : 'User'}
            </span>
          </div>
          <button className="logout-btn" onClick={signOut}>
            <Icon name="LogOut" size="sm" />
          </button>
        </div>
      </header>

      {/* Cycle Tabs */}
      <nav className="cycle-tabs-v2">
        {CYCLES.map(cycle => (
          <button
            key={cycle.id}
            className={`cycle-tab ${filters.cycle === cycle.id ? 'active' : ''}`}
            onClick={() => updateFilter('cycle', cycle.id)}
          >
            <Icon name={cycle.icon} size="sm" />
            <span>{cycle.label}</span>
            {status === 'success' && filters.cycle === cycle.id && (
              <span className="tab-count">{athletes.length}</span>
            )}
          </button>
        ))}
      </nav>

      {/* Filters Bar */}
      <div className="filters-bar-v2">
        <div className="search-box">
          <Icon name="Search" size="sm" className="search-icon" />
          <input
            type="text"
            placeholder="Search athletes..."
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            className="search-input-v2"
          />
          {filters.search && (
            <button
              className="clear-search"
              onClick={() => updateFilter('search', '')}
            >
              <Icon name="X" size="sm" />
            </button>
          )}
        </div>

        <select
          className="filter-select-v2"
          value={filters.sport}
          onChange={(e) => updateFilter('sport', e.target.value)}
        >
          <option value="">All Sports</option>
          {filterOptions.sports.map(sport => (
            <option key={sport} value={sport}>{sport}</option>
          ))}
        </select>

        <select
          className="filter-select-v2"
          value={filters.status}
          onChange={(e) => updateFilter('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {filterOptions.statuses.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>

        <select
          className="filter-select-v2"
          value={filters.recruitingClass}
          onChange={(e) => updateFilter('recruitingClass', e.target.value)}
        >
          <option value="">All Classes</option>
          {filterOptions.classes.map(year => (
            <option key={year} value={year}>Class of {year}</option>
          ))}
        </select>

        {/* Result count & view toggle */}
        <div className="filter-meta">
          {status === 'success' && (
            <>
              <span className="result-count">
                {athletes.length} athlete{athletes.length !== 1 ? 's' : ''}
              </span>
              {loadTime && (
                <span className="load-time">
                  Loaded in {loadTime}ms
                </span>
              )}
            </>
          )}

          {/* View Toggle */}
          <div className="view-toggle">
            <button
              className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              title="List view"
            >
              <Icon name="LayoutList" size="sm" />
            </button>
            <button
              className={`view-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              title="Table view"
            >
              <Icon name="Table" size="sm" />
            </button>
          </div>

          <button
            className="refresh-btn"
            onClick={refresh}
            disabled={isLoading}
            title="Refresh data"
          >
            <Icon
              name="RefreshCw"
              size="sm"
              className={isLoading ? 'spin' : ''}
            />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="main-v2">
        {/* Loading State */}
        {isLoading && (
          <SkeletonList count={10} isMobile={isMobile} />
        )}

        {/* Error State */}
        {isError && (
          <ErrorState
            title="Failed to load athletes"
            message="There was a problem connecting to the database."
            error={error}
            onRetry={refresh}
          />
        )}

        {/* Success State */}
        {status === 'success' && viewMode === 'list' && (
          <AthleteList
            athletes={athletes}
            onSelectAthlete={setSelectedAthlete}
            selectedId={selectedAthlete?.id}
          />
        )}

        {status === 'success' && viewMode === 'table' && (
          <TableView
            athletes={athletes}
            onSelectAthlete={setSelectedAthlete}
            selectedId={selectedAthlete?.id}
          />
        )}
      </main>

      {/* Athlete Detail Panel */}
      {selectedAthlete && (
        <DetailPanel
          key={selectedAthlete.id || selectedAthlete.athlete_id}
          athlete={selectedAthlete}
          onClose={() => setSelectedAthlete(null)}
          allAthletes={allAthletes}
          onSelectAthlete={setSelectedAthlete}
        />
      )}

      {/* Pulse feedback button - floating FAB */}
      <PulseButton />
    </div>
  )
}

export default AppPreview
