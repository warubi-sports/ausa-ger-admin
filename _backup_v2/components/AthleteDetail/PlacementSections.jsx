/**
 * PlacementSections - Career, media, placement, and metadata sections
 *
 * Lower-priority sections for the profile tab.
 */
import { EditableCell } from '../EditableCell'
import { SelectField, FIELD_OPTIONS } from '../SelectField'
import { CareerTimeline } from '../CareerTimeline'
import { StatsImport } from '../StatsImport'
import { Card, Icon } from '../ui'
import { UrlField, SectionHeader } from './DetailHelpers'

// Field row helper
function Field({ label, value, onSave }) {
    return (
        <div className="detail-row">
            <label>{label}</label>
            <EditableCell value={value} onSave={onSave} />
        </div>
    )
}

// Select row helper
function Select({ label, field, value, onUpdate }) {
    return (
        <div className="detail-row">
            <label>{label}</label>
            <SelectField
                value={value}
                options={FIELD_OPTIONS[field] || []}
                onSave={(v) => onUpdate(field, v)}
            />
        </div>
    )
}

/**
 * Media & Links Section
 */
export function MediaSection({ data, onUpdate }) {
    return (
        <Card className="detail-card" hover>
            <SectionHeader icon="Video">Media & Links</SectionHeader>
            <div className="detail-row">
                <label>Highlight Video</label>
                <UrlField
                    value={data.highlight_video_url}
                    onSave={(v) => onUpdate('highlight_video_url', v)}
                    placeholder="YouTube/Vimeo URL"
                />
            </div>
            <div className="detail-row">
                <label>Profile URL</label>
                <UrlField
                    value={data.profile_url}
                    onSave={(v) => onUpdate('profile_url', v)}
                    placeholder="AUSA profile URL"
                />
            </div>
            <div className="detail-row">
                <label>Transfermarkt</label>
                <UrlField
                    value={data.transfermarkt_url}
                    onSave={(v) => onUpdate('transfermarkt_url', v)}
                    placeholder="Transfermarkt URL"
                />
            </div>
            <div className="detail-row">
                <label>Stats URL</label>
                <UrlField
                    value={data.stats_url}
                    onSave={(v) => onUpdate('stats_url', v)}
                    placeholder="Stats page URL"
                />
            </div>
            <div className="detail-row">
                <label>Instagram</label>
                <UrlField
                    value={data.instagram_url}
                    onSave={(v) => onUpdate('instagram_url', v)}
                    placeholder="Instagram URL"
                />
            </div>
        </Card>
    )
}

/**
 * Career Timeline Section
 */
export function CareerSection({ data }) {
    return (
        <Card className="detail-card" hover>
            <SectionHeader icon="TrendingUp">Career Timeline</SectionHeader>
            <CareerTimeline
                athlete={data}
                onEdit={(field) => console.log('Edit field:', field)}
            />
        </Card>
    )
}

/**
 * Stats Import Section
 */
export function StatsSection({ data, onDataUpdate }) {
    return (
        <Card className="detail-card" hover>
            <StatsImport athlete={data} onUpdate={onDataUpdate} />
        </Card>
    )
}

/**
 * Placement Section
 */
export function PlacementSection({ data, onUpdate }) {
    return (
        <Card className="detail-card" hover>
            <SectionHeader icon="Building">Placement</SectionHeader>
            <Field
                label="University"
                value={data.university_committed}
                onSave={(v) => onUpdate('university_committed', v)}
            />
            <Select label="Division" field="university_division" value={data.university_division} onUpdate={onUpdate} />
            <Select label="Year" field="commitment_year" value={data.commitment_year} onUpdate={onUpdate} />
        </Card>
    )
}

/**
 * Budget Section
 */
export function BudgetSection({ data, onUpdate }) {
    return (
        <Card className="detail-card" hover>
            <SectionHeader icon="DollarSign">Budget</SectionHeader>
            <Field label="Min ($)" value={data.budget_min} onSave={(v) => onUpdate('budget_min', v)} />
            <Field label="Max ($)" value={data.budget_max} onSave={(v) => onUpdate('budget_max', v)} />
            <Field label="Notes" value={data.budget_notes} onSave={(v) => onUpdate('budget_notes', v)} />
        </Card>
    )
}

/**
 * Record Timestamps Section (read-only)
 */
export function RecordSection({ data }) {
    return (
        <Card className="detail-card">
            <SectionHeader icon="Clock">Record</SectionHeader>
            <div className="detail-row readonly">
                <label>Created</label>
                <span className="readonly-value">
                    {data.created_at ? new Date(data.created_at).toLocaleDateString() : '—'}
                </span>
            </div>
            <div className="detail-row readonly">
                <label>Updated</label>
                <span className="readonly-value">
                    {data.updated_at ? new Date(data.updated_at).toLocaleDateString() : '—'}
                </span>
            </div>
        </Card>
    )
}
