import { useState, useEffect } from 'react'
import { AthleteTable } from './components/AthleteTable'
import { AthleteDetail } from './components/AthleteDetail'
import { AIAssistant } from './components/AIAssistant'
import { getAthleteStats } from './lib/supabase'
import './index.css'

function App() {
  const [filters, setFilters] = useState({
    search: '',
    sport: '',
    status: ''
  })
  const [stats, setStats] = useState(null)
  const [toast, setToast] = useState(null)
  const [selectedAthlete, setSelectedAthlete] = useState(null)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const data = await getAthleteStats()
      setStats(data)
    } catch (error) {
      console.error('Failed to load stats:', error)
    }
  }

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const handleUpdate = ({ athlete, field, success }) => {
    if (success) {
      showToast(`Updated ${athlete.first_name}'s ${field}`, 'success')
      loadStats() // Refresh stats
    } else {
      showToast('Failed to save changes', 'error')
    }
  }

  const sports = stats ? Object.keys(stats.bySport).sort() : []
  const statuses = stats ? Object.keys(stats.byStatus).sort() : []

  return (
    <div className="app">
      <header className="header">
        <h1>
          <span>⚡</span>
          Athlete Quick View
        </h1>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          {stats && (
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              {stats.total} athletes
            </span>
          )}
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
              {stats.byStatus['ready to promote'] || 0}
            </span>
            <span className="stat-label">Ready to Promote</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: 'var(--accent-primary)' }}>
              {stats.byStatus['placed'] || 0}
            </span>
            <span className="stat-label">Placed</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: 'var(--accent-warning)' }}>
              {stats.byStatus['building profile'] || 0}
            </span>
            <span className="stat-label">Building Profile</span>
          </div>
        </div>
      )}

      <main className="main">
        <div>
          <div className="filters">
            <input
              type="text"
              className="search-input"
              placeholder="🔍 Search athletes..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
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
          </div>

          <AthleteTable
            filters={filters}
            onUpdate={handleUpdate}
            onSelectAthlete={setSelectedAthlete}
          />
        </div>

        <AIAssistant />
      </main>

      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? '✓' : '⚠'} {toast.message}
        </div>
      )}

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
    </div>
  )
}

export default App
