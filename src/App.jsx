import { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { Login } from './components/Login'
import { Showcase } from './components/Showcase'
import { DataGrid } from './components/DataGrid'
import { CycleTabs } from './components/CycleTabs'
import { KeyboardHelp, useKeyboardHelp } from './components/KeyboardHelp'
import { getDefaultCycle } from './lib/cycleService'
import { usePrefetchCycles, usePrefetchAllCycles, useInvalidateAthletes, useAthlete } from './lib/athleteQueries'
import { useAthleteStats, useCycleCounts } from './lib/statsQueries'
import { parseSmartQuery, removeFilter } from './lib/smartSearch'
import { Button, Icon, ToastProvider, useToast } from './components/ui'
import { useViewport } from './lib/useViewport'
import { MobileHeader } from './components/MobileHeader'
import { MobileAthleteList } from './components/MobileAthleteList'
import { MobileBottomNav } from './components/MobileBottomNav'
import { MobileQuickFilter } from './components/MobileQuickFilter'
import { ErrorBoundary } from './components/ErrorBoundary'
import { OnboardingTooltip } from './components/OnboardingTooltip'
import { PulseButton } from './components/Pulse/PulseButton'
import './index.css'

// Lazy load heavy components to improve initial bundle size
const AppPreview = lazy(() => import('./components/v2/AppPreview').then(m => ({ default: m.AppPreview })))
const AppV3 = lazy(() => import('./components/v3/AppV3'))
const AthleteDetail = lazy(() => import('./components/AthleteDetail').then(m => ({ default: m.AthleteDetail })))
const MobileAthleteDetail = lazy(() => import('./components/AthleteDetail/MobileAthleteDetail').then(m => ({ default: m.MobileAthleteDetail })))
const QuickAddAthlete = lazy(() => import('./components/QuickAddAthlete').then(m => ({ default: m.QuickAddAthlete })))
const BulkExport = lazy(() => import('./components/BulkExport').then(m => ({ default: m.BulkExport })))
const BatchScrape = lazy(() => import('./components/BatchScrape').then(m => ({ default: m.BatchScrape })))
const RosterAI = lazy(() => import('./components/RosterAI').then(m => ({ default: m.RosterAI })))
const DataQualityDashboard = lazy(() => import('./components/DataQualityDashboard').then(m => ({ default: m.DataQualityDashboard })))
const BulkEvalParser = lazy(() => import('./components/BulkEvalParser').then(m => ({ default: m.BulkEvalParser })))
const TrashBin = lazy(() => import('./components/TrashBin').then(m => ({ default: m.TrashBin })))
const PulseBoard = lazy(() => import('./components/Pulse/PulseBoard').then(m => ({ default: m.PulseBoard })))
const PulseAdmin = lazy(() => import('./components/Pulse/PulseAdmin').then(m => ({ default: m.PulseAdmin })))

function AppContent() {
  const { user, profile, loading, signOut } = useAuth()
  const { toast } = useToast()
  const keyboardHelp = useKeyboardHelp()
  const { isMobile } = useViewport()
  const [filters, setFilters] = useState({
    search: '',
    sport: '',
    status: '',
    recruitingClass: '',
    cycle: ''  // 'fall-2026', 'spring-2026', '2025', 'historical', 'all'
  })
  const [selectedAthlete, setSelectedAthlete] = useState(null)
  const [showQuickAdd, setShowQuickAdd] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [selectedForExport, setSelectedForExport] = useState([])
  const [showBulkExport, setShowBulkExport] = useState(false)
  const [showBatchScrape, setShowBatchScrape] = useState(false)
  const [showRosterAI, setShowRosterAI] = useState(false)
  const [showDataQuality, setShowDataQuality] = useState(false)
  const [showTrashBin, setShowTrashBin] = useState(false)

  // Mobile-specific state
  const [mobileTab, setMobileTab] = useState('athletes')
  const [showMobileFilter, setShowMobileFilter] = useState(false)

  // Smart Search state
  const [smartFilters, setSmartFilters] = useState({})
  const [searchChips, setSearchChips] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const searchTimeoutRef = useRef(null)

  // TanStack Query hooks - automatic caching & deduplication
  const { data: stats } = useAthleteStats({ enabled: !!user })
  const { data: cycleCounts } = useCycleCounts({ enabled: !!user })
  const invalidateAthletes = useInvalidateAthletes()
  const prefetchAllCycles = usePrefetchAllCycles()

  // Prefetch ALL cycles immediately when user logs in
  // This ensures instant tab switching with zero loading
  useEffect(() => {
    if (user) {
      prefetchAllCycles()
    }
  }, [user, prefetchAllCycles])

  // Also prefetch adjacent cycles on tab change (fallback)
  usePrefetchCycles(filters.cycle)

  // Deep link state for shared athlete URLs
  const [deepLinkAthleteId, setDeepLinkAthleteId] = useState(null)

  // Fetch deep-linked athlete if ID is in URL
  const { data: deepLinkedAthlete } = useAthlete(deepLinkAthleteId, {
    enabled: !!deepLinkAthleteId && !!user
  })

  // Auto-detect cycle from URL or system date on mount, also handle athlete deep links
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const cycleFromUrl = params.get('cycle')
    const defaultCycle = cycleFromUrl || getDefaultCycle()
    setFilters(f => ({ ...f, cycle: defaultCycle }))

    // Check for deep-linked athlete
    const athleteIdFromUrl = params.get('athlete')
    if (athleteIdFromUrl) {
      setDeepLinkAthleteId(athleteIdFromUrl)
      // Clean URL after reading
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [])

  // Open deep-linked athlete when data loads
  useEffect(() => {
    if (deepLinkedAthlete && !selectedAthlete) {
      setSelectedAthlete(deepLinkedAthlete)
      setDeepLinkAthleteId(null)
    }
  }, [deepLinkedAthlete, selectedAthlete])

  // Sync cycle to URL when it changes
  useEffect(() => {
    if (!filters.cycle) return
    const params = new URLSearchParams(window.location.search)
    params.set('cycle', filters.cycle)
    window.history.replaceState({}, '', `?${params.toString()}`)
  }, [filters.cycle])

  // Keyboard shortcuts: / for AI, 1-5 for cycle tabs
  useEffect(() => {
    const cycleMap = { '1': 'fall-2026', '2': 'spring-2026', '3': '2025', '4': 'historical', '5': 'all' }

    const handleKeyDown = (e) => {
      // Ignore when typing in inputs
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return

      // '/' opens AI assistant
      if (e.key === '/') {
        e.preventDefault()
        setShowRosterAI(true)
        return
      }

      // 1-5 switch cycle tabs
      if (cycleMap[e.key]) {
        e.preventDefault()
        setFilters(f => ({ ...f, cycle: cycleMap[e.key] }))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Debounced smart search handler
  const handleSearchChange = useCallback((value) => {
    // Clear any pending timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    // Update the search input immediately for responsive UI
    setFilters(f => ({ ...f, search: value }))

    // If empty, clear smart filters
    if (!value.trim()) {
      setSmartFilters({})
      setSearchChips([])
      setIsSearching(false)
      return
    }

    // Debounce the AI parsing (300ms)
    searchTimeoutRef.current = setTimeout(async () => {
      setIsSearching(true)
      try {
        const result = await parseSmartQuery(value)
        if (result.isSmartQuery) {
          setSmartFilters(result.filters)
          setSearchChips(result.chips)
        } else {
          setSmartFilters({})
          setSearchChips([])
        }
      } catch (err) {
        console.error('Smart search failed:', err)
      } finally {
        setIsSearching(false)
      }
    }, 300)
  }, [])

  // Handle removing a filter chip
  const handleRemoveChip = useCallback((keyToRemove) => {
    const { filters: newFilters, chips: newChips } = removeFilter(smartFilters, keyToRemove)
    setSmartFilters(newFilters)
    setSearchChips(newChips)
  }, [smartFilters])

  const handleUpdate = ({ athlete, field, success }) => {
    if (success) {
      const name = athlete?.first_name || 'Athlete'
      toast.success(`Updated ${name}'s ${field}`)
      // Stats auto-invalidate via TanStack Query mutation
    } else {
      toast.error('Failed to save changes')
    }
  }

  // Mobile navigation handler
  const handleMobileNav = (tabId) => {
    switch (tabId) {
      case 'athletes':
        setMobileTab('athletes')
        break
      case 'filter':
        setShowMobileFilter(true)
        break
      case 'add':
        setShowQuickAdd(true)
        break
      case 'ai':
        setShowRosterAI(true)
        break
      case 'more':
        // Could show a more menu in future
        setMobileTab('more')
        break
    }
  }

  // Mobile swipe action handlers
  const handleCall = (athlete) => {
    if (athlete.phone) {
      window.location.href = `tel:${athlete.phone}`
    } else {
      toast.error('No phone number available')
    }
  }

  const handleEmail = (athlete) => {
    if (athlete.email) {
      window.location.href = `mailto:${athlete.email}`
    } else {
      toast.error('No email available')
    }
  }

  const handleStatusChange = (athlete) => {
    // Open detail view to tasks tab for status change
    setSelectedAthlete(athlete)
  }

  // Count active filters for badge
  const activeFilterCount = [filters.status, filters.sport, filters.recruitingClass].filter(Boolean).length

  const handleSignOut = async () => {
    await signOut()
  }

  // Show loading spinner while checking auth
  if (loading) {
    return (
      <div className="loading-container">
        <Icon name="Loader2" size="xl" className="spinner" color="amber" />
        <p>Loading...</p>
      </div>
    )
  }

  // Show login if not authenticated
  if (!user) {
    return <Login />
  }

  const sports = stats ? Object.keys(stats.bySport).sort() : []
  const statuses = stats ? Object.keys(stats.byStatus).sort() : []

  return (
    <div className={`app ${isMobile ? 'app-mobile' : ''}`}>
      {isMobile ? (
        <MobileHeader
          user={user}
          profile={profile}
          athleteCount={stats?.total || 0}
          selectedCount={selectedForExport.length}
          onAddAthlete={() => setShowQuickAdd(true)}
          onAskAI={() => setShowRosterAI(true)}
          onQuality={() => setShowDataQuality(true)}
          onExport={() => setShowBulkExport(true)}
          onScrape={() => setShowBatchScrape(true)}
          onLogout={handleSignOut}
        />
      ) : (
      <header className="header">
        <h1>
          <Icon name="Zap" size="lg" color="amber" />
          <span>Athlete Quick View</span>
        </h1>
        <div className="header-actions">
          {stats && (
            <span className="header-stat">
              <Icon name="Users" size="sm" />
              {stats.total} athletes
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            leftIcon="BarChart3"
            onClick={() => setShowDataQuality(true)}
            title="View data quality metrics"
          >
            Quality
          </Button>
          {profile?.role === 'admin' && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon="Trash2"
              onClick={() => setShowTrashBin(true)}
              title="View deleted athletes"
            >
              Trash
            </Button>
          )}
          {selectedForExport.length > 0 && (
            <>
              <Button
                variant="secondary"
                size="sm"
                leftIcon="FileDown"
                onClick={() => setShowBulkExport(true)}
              >
                Export ({selectedForExport.length})
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon="RefreshCw"
                onClick={() => setShowBatchScrape(true)}
                title="Scrape stats for selected athletes"
              >
                Scrape Stats
              </Button>
            </>
          )}
          <Suspense fallback={null}>
            <BulkEvalParser />
          </Suspense>
          <Button
            variant="ghost"
            size="sm"
            leftIcon="Sparkles"
            onClick={() => setShowRosterAI(true)}
            title="Press / to open"
          >
            Ask AI
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon="Plus"
            onClick={() => setShowQuickAdd(true)}
          >
            Add Athlete
          </Button>

          {/* User Menu */}
          <div className="user-menu">
            <div className="user-info">
              <span className="user-email">{user.email}</span>
              <span className={`role-badge role-${profile?.role || 'viewer'}`}>
                {profile?.role === 'admin' && <Icon name="Crown" size="xs" />}
                {profile?.role === 'admin' ? 'Admin' : profile?.role === 'team_manager' ? 'Team Manager' : 'Viewer'}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              leftIcon="LogOut"
              onClick={handleSignOut}
            >
              Logout
            </Button>
          </div>
        </div>
      </header>
      )}

      {stats && !isMobile && (
        <div className="stats-bar">
          <div className="stat-item">
            <span className="stat-value">{stats.total}</span>
            <span className="stat-label">Total Athletes</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: 'var(--accent-success)' }}>
              {stats.byStatus['Ready to Promote'] || 0}
            </span>
            <span className="stat-label">Ready to Promote</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: 'var(--accent-secondary)' }}>
              {stats.byStatus['Placed'] || 0}
            </span>
            <span className="stat-label">Placed</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: 'var(--accent-primary)' }}>
              {stats.byStatus['Building Profile'] || 0}
            </span>
            <span className="stat-label">Building Profile</span>
          </div>
        </div>
      )}

      {/* Cycle Tabs - Semester-based filtering */}
      <CycleTabs
        activeCycle={filters.cycle}
        onCycleChange={(cycle) => setFilters(f => ({ ...f, cycle }))}
        cycleCounts={cycleCounts}
      />

      <main className={`main ${isMobile ? 'main-mobile-mode' : 'main-grid-mode'}`}>
        <div style={{ position: 'relative' }}>
          <div className="filters">
            <div className="search-wrapper">
              <Icon name="Search" size="sm" className="search-icon" />
              <input
                type="text"
                className="search-input"
                placeholder={isMobile ? "Search athletes..." : "Search athletes or try: D1 soccer from Germany..."}
                value={filters.search}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
              {isSearching && (
                <Icon name="Sparkles" size="sm" className="search-ai-indicator" color="amber" />
              )}
            </div>

            {/* Smart Search Filter Chips */}
            {searchChips.length > 0 && (
              <div className="search-chips">
                {searchChips.map(chip => (
                  <span key={chip.key} className="search-chip">
                    {chip.display}
                    <button onClick={() => handleRemoveChip(chip.key)} aria-label={`Remove ${chip.label}`}>
                      <Icon name="X" size="xs" />
                    </button>
                  </span>
                ))}
                <button
                  className="clear-all-chips"
                  onClick={() => {
                    setSmartFilters({})
                    setSearchChips([])
                    setFilters(f => ({ ...f, search: '' }))
                  }}
                >
                  Clear all
                </button>
              </div>
            )}
            <select
              className="filter-select"
              value={filters.sport}
              onChange={(e) => setFilters({ ...filters, sport: e.target.value })}
            >
              <option value="">All Sports</option>
              {sports.map(sport => (
                <option key={sport} value={sport}>{sport}</option>
              ))}
            </select>
            <select
              className="filter-select"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <option value="">All Statuses</option>
              {statuses.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
            <select
              className="filter-select"
              value={filters.recruitingClass}
              onChange={(e) => setFilters({ ...filters, recruitingClass: e.target.value ? parseInt(e.target.value) : '' })}
            >
              <option value="">All Classes</option>
              <option value="2026">Class of 2026</option>
              <option value="2025">Class of 2025</option>
              <option value="2024">Class of 2024</option>
              <option value="2023">Class of 2023</option>
              <option value="2022">Class of 2022</option>
              <option value="2021">Class of 2021</option>
              <option value="2020">Class of 2020</option>
            </select>
          </div>

          {isMobile ? (
            <MobileAthleteList
              filters={{ ...filters, smartFilters }}
              onSelectAthlete={setSelectedAthlete}
            />
          ) : (
            <DataGrid
              key={refreshKey}
              filters={{ ...filters, smartFilters }}
              onUpdate={handleUpdate}
              onSelectAthlete={setSelectedAthlete}
              selectedForExport={selectedForExport}
              onSelectionChange={setSelectedForExport}
            />
          )}
        </div>
      </main>


      {/* Lazy-loaded components wrapped in ErrorBoundary + Suspense */}
      <ErrorBoundary>
      <Suspense fallback={<div className="loading-overlay"><Icon name="Loader2" size="lg" className="spinner" /></div>}>
        {selectedAthlete && (
          isMobile ? (
            <MobileAthleteDetail
              athlete={selectedAthlete}
              onClose={() => setSelectedAthlete(null)}
              onUpdate={(updated) => {
                setSelectedAthlete(updated)
              }}
              onCall={handleCall}
              onEmail={handleEmail}
            />
          ) : (
            <AthleteDetail
              athlete={selectedAthlete}
              onClose={() => setSelectedAthlete(null)}
              onUpdate={(updated) => {
                setSelectedAthlete(updated)
              }}
            />
          )
        )}

        {showQuickAdd && (
          <QuickAddAthlete
            onClose={() => setShowQuickAdd(false)}
            onSuccess={(newAthlete, openDetail) => {
              toast.success(`Added ${newAthlete.first_name} ${newAthlete.last_name}`)
              invalidateAthletes() // Refresh all caches
              setRefreshKey(k => k + 1) // Trigger DataGrid re-mount
              if (openDetail) {
                setSelectedAthlete(newAthlete)
              }
            }}
          />
        )}

        {showBulkExport && (
          <BulkExport
            athletes={selectedForExport}
            onClose={() => {
              setShowBulkExport(false)
              setSelectedForExport([])
            }}
          />
        )}

        {showBatchScrape && (
          <BatchScrape
            athletes={selectedForExport}
            onClose={() => {
              setShowBatchScrape(false)
            }}
            onComplete={() => {
              setShowBatchScrape(false)
              setSelectedForExport([])
              invalidateAthletes()
              setRefreshKey(k => k + 1)
            }}
          />
        )}

        <RosterAI
          isOpen={showRosterAI}
          onClose={() => setShowRosterAI(false)}
        />

        {showDataQuality && (
          <DataQualityDashboard
            onSelectAthlete={(athlete) => {
              setShowDataQuality(false)
              setSelectedAthlete(athlete)
            }}
            onClose={() => setShowDataQuality(false)}
          />
        )}

        <TrashBin
          isOpen={showTrashBin}
          onClose={() => setShowTrashBin(false)}
          onRestore={() => {
            invalidateAthletes()
            setRefreshKey(k => k + 1)
            toast.success('Athlete restored')
          }}
        />
      </Suspense>
      </ErrorBoundary>

      {/* Keyboard shortcuts help modal (press ? to toggle) */}
      <KeyboardHelp isOpen={keyboardHelp.isOpen} onClose={keyboardHelp.close} />

      {/* Onboarding tooltip for new users */}
      <OnboardingTooltip isMobile={isMobile} />

      {/* Mobile-only: Bottom navigation */}
      {isMobile && !selectedAthlete && (
        <MobileBottomNav
          activeTab={mobileTab}
          onNavigate={handleMobileNav}
          filterCount={activeFilterCount}
        />
      )}

      {/* Mobile-only: Quick filter bottom sheet */}
      <MobileQuickFilter
        isOpen={showMobileFilter}
        onClose={() => setShowMobileFilter(false)}
        filters={filters}
        onFilterChange={(newFilters) => setFilters(f => ({ ...f, ...newFilters }))}
        sports={sports}
      />

      {/* Pulse feedback button - always visible */}
      <PulseButton />
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/showcase" element={<Showcase />} />
            {/* V1 Legacy - moved to /v1 */}
            <Route path="/v1/*" element={<AppContent />} />
            {/* V2 Fallback - kept at /v2 */}
            <Route path="/v2" element={
              <Suspense fallback={<div className="loading-container"><Icon name="Loader2" size="xl" className="spinner" /></div>}>
                <AppPreview />
              </Suspense>
            } />
            <Route path="/pulse" element={
              <Suspense fallback={<div className="loading-container"><Icon name="Loader2" size="xl" className="spinner" /></div>}>
                <PulseBoard />
              </Suspense>
            } />
            <Route path="/pulse/admin" element={
              <Suspense fallback={<div className="loading-container"><Icon name="Loader2" size="xl" className="spinner" /></div>}>
                <PulseAdmin />
              </Suspense>
            } />
            {/* V3 - Now the default at / */}
            <Route path="/*" element={
              <Suspense fallback={<div className="loading-container"><Icon name="Loader2" size="xl" className="spinner" /></div>}>
                <AppV3 />
              </Suspense>
            } />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
