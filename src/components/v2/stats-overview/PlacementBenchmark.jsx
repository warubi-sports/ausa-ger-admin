/**
 * PlacementBenchmark - Shows how athlete's score compares to placed athletes
 */

import { memo, useMemo } from 'react'
import { Icon } from '../../ui'
import { getPlacementBenchmark } from '../../../lib/scoringService'

export const PlacementBenchmarkSection = memo(function PlacementBenchmarkSection({ score }) {
  const benchmark = useMemo(() => getPlacementBenchmark(score), [score])

  if (!benchmark.percentile) return null

  const { percentile, label, comparison, context, benchmarks } = benchmark

  // Calculate position on the scale (0-100%)
  // Map 1-10 score to percentage position
  const scalePosition = ((score - 1) / 9) * 100

  // Marker positions for benchmarks
  const p25Position = ((benchmarks.p25 - 1) / 9) * 100
  const medianPosition = ((benchmarks.median - 1) / 9) * 100
  const p75Position = ((benchmarks.p75 - 1) / 9) * 100

  return (
    <div className="breakdown-section benchmark-section">
      <div className="section-header-edu">
        <Icon name="TrendingUp" size="sm" />
        <span>Placement Benchmark</span>
        <span className={`benchmark-badge ${comparison}`}>
          {label}
        </span>
      </div>
      <div className="section-content-edu">
        {/* Visual Scale */}
        <div className="benchmark-scale">
          <div className="scale-track">
            {/* Benchmark markers */}
            <div
              className="scale-marker p25"
              style={{ left: `${p25Position}%` }}
              title="25th percentile"
            />
            <div
              className="scale-marker median"
              style={{ left: `${medianPosition}%` }}
              title="Median"
            />
            <div
              className="scale-marker p75"
              style={{ left: `${p75Position}%` }}
              title="75th percentile"
            />
            {/* Athlete position */}
            <div
              className={`scale-athlete ${comparison}`}
              style={{ left: `${scalePosition}%` }}
            >
              <span className="athlete-score">{score}</span>
            </div>
          </div>
          <div className="scale-labels">
            <span>1</span>
            <span className="scale-center">Median {benchmarks.median}</span>
            <span>10</span>
          </div>
        </div>

        {/* Context text */}
        <p className="benchmark-context">{context}</p>

        {/* Sample size note */}
        <p className="benchmark-note">
          Based on {benchmark.sampleSize.dataPoints} placed athletes with ratings
        </p>
      </div>
    </div>
  )
})
