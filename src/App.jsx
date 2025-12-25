import { useState, useEffect, lazy, Suspense } from 'react'
import { AuthProvider, useAuth } from './lib/auth'
import { Login } from './components/Login'
import { DataGrid } from './components/DataGrid'
import { SyncStatus } from './components/SyncStatus'
import { CycleTabs } from './components/CycleTabs'
import { getAthleteStats, getCycleCounts, getDefaultCycle } from './lib/supabase'
import { Button, Icon } from './components/ui'
import './index.css'

// Lazy load heavy components to improve initial bundle size
const AthleteDetail = lazy(() => import('./components/AthleteDetail').then(m => ({ default: m.AthleteDetail })))
const QuickAddAthlete = lazy(() => import('./components/QuickAddAthlete').then(m => ({ default: m.QuickAddAthlete })))
const BulkExport = lazy(() => import('./components/BulkExport').then(m => ({ default: m.BulkExport })))
const RosterAI = lazy(() => import('./components/RosterAI').then(m => ({ default: m.RosterAI })))

function AppContent() {
  const { user, profile, loading, signOut } = useAuth()
  const [filters, setFilters] = useState({
    search: '',
    sport: '',
    status: '',
    recruitingClass: '',
    cycle: ''  // 'fall-2026', 'spring-2026', '2025', 'historical', 'all'
  })
  const [stats, setStats] = useState(null)
  const [cycleCounts, setCycleCounts] = useState(null)
  const [toast, setToast] = useState(null)
  const [selectedAthlete, setSelectedAthlete] = useState(null)
  const [showQuickAdd, setShowQuickAdd] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [selectedForExport, setSelectedForExport] = useState([])
  const [showBulkExport, setShowBulkExport] = useState(false)
  const [showRosterAI, setShowRosterAI] = useState(false)

  // Load stats and cycle counts when user is authenticated
  useEffect(() => {
    if (user) {
      loadStats()
      loadCycleCounts()
    }
  }, [user])

  // Auto-detect cycle from URL or system date on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const cycleFromUrl = params.get('cycle')
    const defaultCycle = cycleFromUrl || getDefaultCycle()
    setFilters(f => ({ ...f, cycle: defaultCycle }))
  }, [])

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

  const loadStats = async () => {
    try {
      const data = await getAthleteStats()
      setStats(data)
    } catch (error) {
      console.error('Failed to load stats:', error)
    }
  }

  const loadCycleCounts = async () => {
    try {
      const counts = await getCycleCounts()
      setCycleCounts(counts)
    } catch (error) {
      console.error('Failed to load cycle counts:', error)
    }
  }

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const handleUpdate = ({ athlete, field, success }) => {
    if (success) {
      const name = athlete?.first_name || 'Athlete'
      showToast(`Updated ${name}'s ${field}`, 'success')
      loadStats() // Refresh stats
    } else {
      showToast('Failed to save changes', 'error')
    }
  }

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
    <div className="app">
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
          <SyncStatus
            onSyncComplete={() => {
              loadStats()
              setRefreshKey(k => k + 1)
            }}
            showToast={showToast}
          />
          {selectedForExport.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon="FileDown"
              onClick={() => setShowBulkExport(true)}
            >
              Export ({selectedForExport.length})
            </Button>
          )}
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
            <span className="user-email">
              {profile?.role === 'admin' && (
                <Icon name="Crown" size="sm" color="amber" />
              )}
              {user.email}
            </span>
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

      {stats && (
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

      <main className="main main-grid-mode">
        <div style={{ position: 'relative' }}>
          <div className="filters">
            <div className="search-wrapper">
              <Icon name="Search" size="sm" className="search-icon" />
              <input
                type="text"
                className="search-input"
                placeholder="Search athletes..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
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

          <DataGrid
            key={refreshKey}
            filters={filters}
            onUpdate={handleUpdate}
            onSelectAthlete={setSelectedAthlete}
            selectedForExport={selectedForExport}
            onSelectionChange={setSelectedForExport}
          />
        </div>
      </main>

      {toast && (
        <div className={`toast ${toast.type}`}>
          <Icon name={toast.type === 'success' ? 'Check' : 'AlertTriangle'} size="sm" />
          {toast.message}
        </div>
      )}

      {/* Lazy-loaded components wrapped in Suspense */}
      <Suspense fallback={<div className="loading-overlay"><Icon name="Loader2" size="lg" className="spinner" /></div>}>
        {selectedAthlete && (
          <AthleteDetail
            athlete={selectedAthlete}
            onClose={() => setSelectedAthlete(null)}
            onUpdate={(updated) => {
              setSelectedAthlete(updated)
              loadStats()
            }}
          />
        )}

        {showQuickAdd && (
          <QuickAddAthlete
            onClose={() => setShowQuickAdd(false)}
            onSuccess={(newAthlete, openDetail) => {
              showToast(`Added ${newAthlete.first_name} ${newAthlete.last_name}`, 'success')
              loadStats()
              setRefreshKey(k => k + 1) // Refresh lists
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

        <RosterAI
          isOpen={showRosterAI}
          onClose={() => setShowRosterAI(false)}
        />
      </Suspense>
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
