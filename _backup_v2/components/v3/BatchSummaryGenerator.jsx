/**
 * BatchSummaryGenerator - UI for batch AI summary generation
 *
 * Features:
 * - Target selection (active only vs all missing)
 * - Real-time progress bar with ETA
 * - Pause/Resume with localStorage persistence
 * - Error tracking with retry capability
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { Icon, Button } from '../ui'
import {
  getAthletesNeedingSummary,
  getSummaryStats,
  processBatch,
  retryFailed,
  saveBatchProgress,
  loadBatchProgress,
  clearBatchProgress
} from '../../lib/batchSummaryService'

export function BatchSummaryGenerator({ onComplete, onClose }) {
  // Stats about what needs processing
  const [stats, setStats] = useState({ total: 0, active: 0 })
  const [loadingStats, setLoadingStats] = useState(true)

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [progress, setProgress] = useState({
    current: 0,
    total: 0,
    startTime: null,
    lastAthlete: null
  })

  // Target mode
  const [targetMode, setTargetMode] = useState('test') // 'test' (5), 'active', 'all'

  // Error tracking
  const [failedAthletes, setFailedAthletes] = useState([])
  const [lastError, setLastError] = useState(null)

  // Abort controller for cancellation
  const abortRef = useRef(null)

  // Load stats on mount
  useEffect(() => {
    loadStats()
    // Check for incomplete batch
    const saved = loadBatchProgress()
    if (saved?.failedIds?.length > 0) {
      setFailedAthletes(saved.failedIds)
    }
  }, [])

  const loadStats = async () => {
    setLoadingStats(true)
    try {
      const result = await getSummaryStats()
      setStats(result)
    } catch (err) {
      console.error('Failed to load stats:', err)
    } finally {
      setLoadingStats(false)
    }
  }

  // Calculate ETA
  const getETA = useCallback(() => {
    if (!progress.startTime || progress.current === 0) return null
    const elapsed = Date.now() - progress.startTime
    const rate = progress.current / (elapsed / 1000) // per second
    const remaining = progress.total - progress.current
    const secondsLeft = remaining / rate
    if (secondsLeft < 60) return `${Math.round(secondsLeft)}s`
    return `${Math.round(secondsLeft / 60)}m`
  }, [progress])

  // Get target count based on mode
  const getTargetCount = () => {
    if (targetMode === 'test') return 5
    if (targetMode === 'active') return stats.active
    return stats.total
  }

  // Start processing
  const handleStart = async () => {
    setIsProcessing(true)
    setIsPaused(false)
    setLastError(null)
    setFailedAthletes([])

    // Create abort controller
    abortRef.current = new AbortController()

    try {
      // Fetch athletes to process
      const limit = targetMode === 'test' ? 5 : null
      const activeOnly = targetMode === 'active'
      const athletes = await getAthletesNeedingSummary(activeOnly, limit)

      if (athletes.length === 0) {
        setLastError('No athletes need summaries')
        setIsProcessing(false)
        return
      }

      setProgress({
        current: 0,
        total: athletes.length,
        startTime: Date.now(),
        lastAthlete: null
      })

      // Process with callbacks
      const result = await processBatch(
        athletes,
        // onProgress
        (current, total, athlete, _result) => {
          setProgress(prev => ({
            ...prev,
            current,
            lastAthlete: `${athlete.first_name} ${athlete.last_name}`
          }))
        },
        // onError
        (athlete, error) => {
          setFailedAthletes(prev => [...prev, athlete.athlete_id])
          setLastError(error.message)
        },
        // signal
        abortRef.current.signal
      )

      // Save failed IDs for retry
      if (result.failed.length > 0) {
        saveBatchProgress({ failedIds: result.failed })
      } else {
        clearBatchProgress()
      }

      // Refresh stats
      await loadStats()

      // Notify parent
      if (onComplete) {
        onComplete(result)
      }
    } catch (err) {
      setLastError(err.message)
    } finally {
      setIsProcessing(false)
      abortRef.current = null
    }
  }

  // Pause processing
  const handlePause = () => {
    if (abortRef.current) {
      abortRef.current.abort()
      setIsPaused(true)
    }
  }

  // Resume processing (just restart)
  const handleResume = () => {
    handleStart()
  }

  // Retry failed
  const handleRetryFailed = async () => {
    if (failedAthletes.length === 0) return

    setIsProcessing(true)
    setLastError(null)
    abortRef.current = new AbortController()

    try {
      setProgress({
        current: 0,
        total: failedAthletes.length,
        startTime: Date.now(),
        lastAthlete: null
      })

      const result = await retryFailed(
        failedAthletes,
        (current, total, athlete) => {
          setProgress(prev => ({
            ...prev,
            current,
            lastAthlete: `${athlete.first_name} ${athlete.last_name}`
          }))
        },
        (athlete, error) => {
          setLastError(error.message)
        }
      )

      // Update failed list
      setFailedAthletes(result.failed)
      if (result.failed.length > 0) {
        saveBatchProgress({ failedIds: result.failed })
      } else {
        clearBatchProgress()
      }

      await loadStats()
      if (onComplete) onComplete(result)
    } catch (err) {
      setLastError(err.message)
    } finally {
      setIsProcessing(false)
    }
  }

  // Progress percentage
  const progressPct = progress.total > 0
    ? Math.round((progress.current / progress.total) * 100)
    : 0

  return (
    <div className="batch-generator">
      <div className="batch-generator-header">
        <h3>
          <Icon name="Sparkles" size="md" />
          Batch AI Summary Generator
        </h3>
        <button className="batch-close" onClick={onClose}>
          <Icon name="X" size="md" />
        </button>
      </div>

      <div className="batch-generator-body">
        {/* Stats */}
        <div className="batch-stats">
          {loadingStats ? (
            <span><Icon name="Loader2" size="sm" className="spinner" /> Loading stats...</span>
          ) : (
            <>
              <span className="batch-stat">
                <strong>{stats.active}</strong> active need summaries
              </span>
              <span className="batch-stat">
                <strong>{stats.total}</strong> total need summaries
              </span>
            </>
          )}
        </div>

        {/* Target Selection */}
        <div className="batch-target">
          <label>
            <input
              type="radio"
              name="target"
              value="test"
              checked={targetMode === 'test'}
              onChange={(e) => setTargetMode(e.target.value)}
              disabled={isProcessing}
            />
            Test (5 athletes)
          </label>
          <label>
            <input
              type="radio"
              name="target"
              value="active"
              checked={targetMode === 'active'}
              onChange={(e) => setTargetMode(e.target.value)}
              disabled={isProcessing}
            />
            Active Only ({stats.active})
          </label>
          <label>
            <input
              type="radio"
              name="target"
              value="all"
              checked={targetMode === 'all'}
              onChange={(e) => setTargetMode(e.target.value)}
              disabled={isProcessing}
            />
            All Missing ({stats.total})
          </label>
        </div>

        {/* Progress Bar */}
        {(isProcessing || progress.current > 0) && (
          <div className="batch-progress">
            <div className="batch-progress-bar">
              <div
                className="batch-progress-fill"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="batch-progress-info">
              <span>{progress.current} / {progress.total} ({progressPct}%)</span>
              {getETA() && <span>ETA: {getETA()}</span>}
            </div>
            {progress.lastAthlete && (
              <div className="batch-current">
                Processing: {progress.lastAthlete}
              </div>
            )}
          </div>
        )}

        {/* Error Display */}
        {lastError && (
          <div className="batch-error">
            <Icon name="AlertCircle" size="sm" />
            {lastError}
          </div>
        )}

        {/* Failed Count */}
        {failedAthletes.length > 0 && !isProcessing && (
          <div className="batch-failed">
            <Icon name="AlertTriangle" size="sm" />
            {failedAthletes.length} failed (can retry)
          </div>
        )}

        {/* Actions */}
        <div className="batch-actions">
          {!isProcessing ? (
            <>
              <Button
                variant="primary"
                onClick={handleStart}
                disabled={(loadingStats && targetMode !== 'test') || getTargetCount() === 0}
              >
                <Icon name="Play" size="sm" />
                Start ({getTargetCount()})
              </Button>

              {failedAthletes.length > 0 && (
                <Button
                  variant="secondary"
                  onClick={handleRetryFailed}
                >
                  <Icon name="RefreshCw" size="sm" />
                  Retry Failed ({failedAthletes.length})
                </Button>
              )}
            </>
          ) : (
            <Button
              variant="secondary"
              onClick={handlePause}
            >
              <Icon name="Pause" size="sm" />
              Pause
            </Button>
          )}
        </div>

        {/* Completion Message */}
        {!isProcessing && progress.current > 0 && progress.current === progress.total && (
          <div className="batch-complete">
            <Icon name="CheckCircle" size="md" />
            Completed! Generated {progress.current} summaries.
          </div>
        )}
      </div>
    </div>
  )
}
