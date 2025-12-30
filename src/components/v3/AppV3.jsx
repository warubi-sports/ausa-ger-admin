/**
 * AppV3 - Fresh, simple athlete management
 *
 * Core workflow: SCAN → EVALUATE → PITCH
 *
 * Features:
 * - Dense table view with all athletes
 * - Slide-out panel for quick evaluation
 * - 3 prominent scores: Athletic, Academic, Readiness
 * - AI summary for fast decision making
 */

import { useState, useMemo, useCallback } from 'react'
import { useAuth } from '../../lib/auth'
import { useAthleteData, useFilterOptions } from '../../lib/useAthleteData'
import { Login } from '../Login'
import { Icon, Button } from '../ui'
import { PulseButton } from '../Pulse'
import { AthleteTable } from './AthleteTable'
import { AthletePanel } from './AthletePanel'
import './AppV3.css'

// Cycle tabs for filtering
const CYCLES = [
  { id: 'fall-2026', label: 'Fall 2026', icon: 'Leaf' },
  { id: '2025', label: '2025', icon: 'Calendar' },
  { id: 'unassigned', label: 'Unassigned', icon: 'HelpCircle' },
  { id: 'all', label: 'All', icon: 'Users' }
]

export function AppV3() {
  const { user, profile, loading: authLoading, signOut } = useAuth()

  // Filters
  const [filters, setFilters] = useState({
    cycle: 'fall-2026',
    search: '',
    sport: '',
    status: ''
  })

  // Selected athlete for panel
  const [selectedAthleteId, setSelectedAthleteId] = useState(null)

  // Load data using existing hook
  const {
    athletes,
    allAthletes,
    stats,
    status,
    isLoading,
    isError,
    error,
    refresh
  } = useAthleteData(filters)

  // Get filter options
  const filterOptions = useFilterOptions(allAthletes)

  // Find selected athlete from loaded data
  const selectedAthlete = useMemo(() => {
    if (!selectedAthleteId || !athletes) return null
    return athletes.find(a => a.athlete_id === selectedAthleteId) || null
  }, [selectedAthleteId, athletes])

  // Handle athlete selection
  const handleSelectAthlete = useCallback((athlete) => {
    setSelectedAthleteId(athlete?.athlete_id || null)
  }, [])

  // Close panel
  const handleClosePanel = useCallback(() => {
    setSelectedAthleteId(null)
  }, [])

  // Handle filter changes
  const updateFilter = useCallback((key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setSelectedAthleteId(null) // Close panel when changing filters
  }, [])

  // Auth loading
  if (authLoading) {
    return (
      <div className="v3-loading">
        <Icon name="Loader2" size="xl" className="spinner" />
        <span>Loading...</span>
      </div>
    )
  }

  // Not logged in
  if (!user) {
    return <Login />
  }

  return (
    <div className={`app-v3 ${selectedAthleteId ? 'panel-open' : ''}`}>
      {/* Header */}
      <header className="v3-header">
        <div className="v3-header-left">
          <div className="v3-logo">
            <Icon name="Zap" size="md" />
            <span>Quick View</span>
            <span className="v3-badge">v3</span>
          </div>
        </div>

        <div className="v3-header-center">
          {/* Cycle tabs */}
          <div className="v3-cycle-tabs">
            {CYCLES.map(cycle => (
              <button
                key={cycle.id}
                className={`v3-cycle-tab ${filters.cycle === cycle.id ? 'active' : ''}`}
                onClick={() => updateFilter('cycle', cycle.id)}
              >
                <Icon name={cycle.icon} size="sm" />
                <span>{cycle.label}</span>
                {stats?.byCycle?.[cycle.id] && (
                  <span className="v3-tab-count">{stats.byCycle[cycle.id]}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="v3-header-right">
          {/* Search */}
          <div className="v3-search">
            <Icon name="Search" size="sm" />
            <input
              type="text"
              placeholder="Search athletes..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
            />
            {filters.search && (
              <button
                className="v3-search-clear"
                onClick={() => updateFilter('search', '')}
              >
                <Icon name="X" size="sm" />
              </button>
            )}
          </div>

          {/* Filter dropdowns */}
          <select
            className="v3-filter-select"
            value={filters.sport}
            onChange={(e) => updateFilter('sport', e.target.value)}
          >
            <option value="">All Sports</option>
            {filterOptions.sports?.map(sport => (
              <option key={sport} value={sport}>{sport}</option>
            ))}
          </select>

          <select
            className="v3-filter-select"
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="">All Status</option>
            {filterOptions.statuses?.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>

          {/* Refresh */}
          <Button
            variant="ghost"
            size="sm"
            onClick={refresh}
            disabled={isLoading}
          >
            <Icon name={isLoading ? "Loader2" : "RefreshCw"} size="sm" className={isLoading ? "spinner" : ""} />
          </Button>

          {/* User menu */}
          <div className="v3-user-menu">
            <span className="v3-user-name">{profile?.email?.split('@')[0]}</span>
            <Button variant="ghost" size="sm" onClick={signOut}>
              <Icon name="LogOut" size="sm" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="v3-main">
        {/* Status bar */}
        <div className="v3-status-bar">
          <span className="v3-count">
            {isLoading ? (
              <Icon name="Loader2" size="sm" className="spinner" />
            ) : (
              <>{athletes?.length || 0} athletes</>
            )}
          </span>
          {status === 'error' && (
            <span className="v3-error">
              <Icon name="AlertCircle" size="sm" />
              {error?.message || 'Error loading data'}
            </span>
          )}
        </div>

        {/* Table */}
        <AthleteTable
          athletes={athletes || []}
          selectedId={selectedAthleteId}
          onSelect={handleSelectAthlete}
          isLoading={isLoading}
        />
      </main>

      {/* Detail panel */}
      {selectedAthlete && (
        <AthletePanel
          athlete={selectedAthlete}
          onClose={handleClosePanel}
          onRefresh={refresh}
        />
      )}

      {/* Feedback button */}
      <PulseButton position="bottom-right" context={{ view: 'v3', filters }} />
    </div>
  )
}
