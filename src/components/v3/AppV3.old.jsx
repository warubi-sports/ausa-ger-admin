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

import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { useAuth } from '../../lib/auth'
import { useAthleteData, useFilterOptions } from '../../lib/useAthleteData'
import { Login } from '../Login'
import { Icon, Button } from '../ui'
import { PulseButton } from '../Pulse'
import { AthleteTable } from './AthleteTable'
import { AthletePanel } from './AthletePanel'
import { BatchSummaryGenerator } from './BatchSummaryGenerator'
import './AppV3.css'

// Cycle tabs for filtering
const CYCLES = [
  { id: 'fall-2026', label: 'Fall 2026', icon: 'Leaf' },
  { id: '2025', label: '2025', icon: 'Calendar' },
  { id: 'unassigned', label: 'Unassigned', icon: 'HelpCircle' },
  { id: 'all', label: 'All', icon: 'Users' }
]

// Column configuration
const COLUMNS = [
  { id: 'name', label: 'Name', required: true },
  { id: 'position', label: 'Position' },
  { id: 'status', label: 'Status' },
  { id: 'athletic', label: 'Athletic' },
  { id: 'academic', label: 'Academic' },
  { id: 'readiness', label: 'Ready' },
  { id: 'class', label: 'Class' },
  { id: 'sport', label: 'Sport' },
  { id: 'budget', label: 'Budget' },
  { id: 'eligibility', label: 'Eligible' },
  { id: 'video', label: 'Video' },
  { id: 'stats', label: 'Stats' }
]

// Default visible columns
const DEFAULT_COLUMNS = ['name', 'position', 'status', 'athletic', 'academic', 'readiness', 'class', 'sport', 'budget', 'eligibility', 'video', 'stats']

// Load saved preferences from localStorage
const loadPreferences = () => {
  try {
    const saved = localStorage.getItem('v3-preferences')
    return saved ? JSON.parse(saved) : null
  } catch { return null }
}

// Save preferences to localStorage
const savePreferences = (prefs) => {
  try {
    localStorage.setItem('v3-preferences', JSON.stringify(prefs))
  } catch { /* ignore */ }
}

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

  // Selected row index for keyboard navigation
  const [selectedIndex, setSelectedIndex] = useState(-1)

  // Column visibility (load from localStorage)
  const [visibleColumns, setVisibleColumns] = useState(() => {
    const prefs = loadPreferences()
    return prefs?.columns || DEFAULT_COLUMNS
  })

  // Column picker dropdown
  const [showColumnPicker, setShowColumnPicker] = useState(false)
  const columnPickerRef = useRef(null)

  // Batch generator modal
  const [showBatchGenerator, setShowBatchGenerator] = useState(false)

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
    setSelectedIndex(-1) // Reset keyboard selection
  }, [])

  // Toggle column visibility
  const toggleColumn = useCallback((columnId) => {
    setVisibleColumns(prev => {
      const next = prev.includes(columnId)
        ? prev.filter(id => id !== columnId)
        : [...prev, columnId]
      savePreferences({ columns: next })
      return next
    })
  }, [])

  // Export athletes to CSV
  const handleExportCSV = useCallback(() => {
    if (!athletes || athletes.length === 0) return

    const headers = ['Name', 'Position', 'Status', 'Sport', 'Recruiting Class', 'Budget Min', 'Budget Max', 'D1', 'D2', 'D3', 'NAIA', 'Video URL', 'Profile URL', 'Athlete ID']
    const rows = athletes.map(a => [
      `${a.first_name} ${a.last_name}`,
      a.position_primary || '',
      a.process_status || '',
      a.sport || '',
      a.recruiting_class || '',
      a.budget_min || '',
      a.budget_max || '',
      a.eligible_ncaa_d1 ? 'Yes' : '',
      a.eligible_ncaa_d2 ? 'Yes' : '',
      a.eligible_ncaa_d3 ? 'Yes' : '',
      a.eligible_naia ? 'Yes' : '',
      a.highlight_video_url || '',
      a.ausa_profile_url || '',
      a.athlete_id || ''
    ])

    const csv = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `athletes-${filters.cycle}-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }, [athletes, filters.cycle])

  // Close column picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (columnPickerRef.current && !columnPickerRef.current.contains(e.target)) {
        setShowColumnPicker(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't capture when typing in inputs
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
        return
      }

      const athleteCount = athletes?.length || 0
      if (athleteCount === 0) return

      switch (e.key) {
        case 'j': // Move down
        case 'ArrowDown':
          e.preventDefault()
          setSelectedIndex(prev => {
            const next = Math.min(prev + 1, athleteCount - 1)
            if (athletes[next]) setSelectedAthleteId(athletes[next].athlete_id)
            return next
          })
          break

        case 'k': // Move up
        case 'ArrowUp':
          e.preventDefault()
          setSelectedIndex(prev => {
            const next = Math.max(prev - 1, 0)
            if (athletes[next]) setSelectedAthleteId(athletes[next].athlete_id)
            return next
          })
          break

        case 'Enter': // Open panel
          e.preventDefault()
          if (selectedIndex >= 0 && athletes[selectedIndex]) {
            setSelectedAthleteId(athletes[selectedIndex].athlete_id)
          }
          break

        case 'Escape': // Close panel
          e.preventDefault()
          setSelectedAthleteId(null)
          break

        case '/': // Focus search
          e.preventDefault()
          document.querySelector('.v3-search input')?.focus()
          break
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [athletes, selectedIndex])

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

          {/* Column picker */}
          <div className="v3-column-picker-wrapper" ref={columnPickerRef}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowColumnPicker(!showColumnPicker)}
              title="Toggle columns"
            >
              <Icon name="Columns" size="sm" />
            </Button>
            {showColumnPicker && (
              <div className="v3-column-picker">
                <div className="v3-column-picker-header">
                  <span>Columns</span>
                  <button onClick={() => setVisibleColumns(DEFAULT_COLUMNS)}>Reset</button>
                </div>
                {COLUMNS.map(col => (
                  <label key={col.id} className="v3-column-option">
                    <input
                      type="checkbox"
                      checked={visibleColumns.includes(col.id)}
                      disabled={col.required}
                      onChange={() => toggleColumn(col.id)}
                    />
                    <span>{col.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Batch AI Generator */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowBatchGenerator(true)}
            title="Batch generate AI summaries"
            className="v3-batch-btn"
          >
            <Icon name="Sparkles" size="sm" />
          </Button>

          {/* Export */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleExportCSV}
            disabled={!athletes?.length}
            title={`Export ${athletes?.length || 0} athletes to CSV`}
          >
            <Icon name="Download" size="sm" />
          </Button>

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
          visibleColumns={visibleColumns}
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

      {/* Batch Generator Modal */}
      {showBatchGenerator && (
        <>
          <div className="batch-overlay" onClick={() => setShowBatchGenerator(false)} />
          <BatchSummaryGenerator
            onComplete={(result) => {
              console.log('Batch complete:', result)
              refresh() // Refresh athlete data to show new summaries
            }}
            onClose={() => setShowBatchGenerator(false)}
          />
        </>
      )}
    </div>
  )
}
