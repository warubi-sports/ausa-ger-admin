/**
 * Placement Tab Component
 * Pipeline and preferences
 */

import { memo } from 'react'
import { Icon } from '../../../ui'
import { StatusBadge } from '../../index'
import { formatDate } from '../helpers'
import { InfoRow, Section, EditableNotes } from '../shared'

/**
 * Placement Tab - Pipeline and preferences
 */
export const PlacementTab = memo(function PlacementTab({ athlete, scores, onEdit }) {
  const {
    process_status, earliest_placement, budget_min, budget_max,
    geographic_preferences, school_size_preference, setting_preference,
    division_preference, scholarship_need, notes, placed_college, placed_date
  } = athlete

  return (
    <div className="tab-content placement-tab">
      {/* Pipeline Status */}
      <Section title="Pipeline" icon="GitBranch">
        <div className="pipeline-status">
          <StatusBadge status={process_status} size="lg" />
          {earliest_placement && (
            <span className="placement-date">
              Target: {formatDate(earliest_placement)}
            </span>
          )}
        </div>
        {placed_college && (
          <div className="placed-info">
            <Icon name="CheckCircle" size="md" className="success-icon" />
            <div>
              <div className="placed-college">{placed_college}</div>
              {placed_date && (
                <div className="placed-date">Placed {formatDate(placed_date)}</div>
              )}
            </div>
          </div>
        )}
      </Section>

      {/* Budget */}
      <Section title="Budget" icon="DollarSign">
        <InfoRow label="Min ($)" value={budget_min} highlight field="budget_min" onEdit={onEdit} type="number" />
        <InfoRow label="Max ($)" value={budget_max} field="budget_max" onEdit={onEdit} type="number" />
        <InfoRow label="Scholarship Need" value={scholarship_need} field="scholarship_need" onEdit={onEdit} />
      </Section>

      {/* Preferences */}
      <Section title="Preferences" icon="Settings">
        <InfoRow label="Division" value={division_preference} icon="Target" field="division_preference" onEdit={onEdit} />
        <InfoRow label="Location" value={geographic_preferences} icon="MapPin" field="geographic_preferences" onEdit={onEdit} />
        <InfoRow label="Size" value={school_size_preference} icon="Building" field="school_size_preference" onEdit={onEdit} />
        <InfoRow label="Setting" value={setting_preference} field="setting_preference" onEdit={onEdit} />
      </Section>

      {/* Notes */}
      <Section title="Notes" icon="StickyNote">
        <EditableNotes value={notes} onEdit={onEdit} />
      </Section>
    </div>
  )
})
