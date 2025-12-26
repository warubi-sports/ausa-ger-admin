/**
 * ProfileSections - All profile form sections
 *
 * Renders the profile tab content with organized Card sections.
 * Receives data and handlers from useAthleteProfile hook.
 */
import { EditableCell } from '../EditableCell'
import { StatusBadge } from '../StatusBadge'
import { SelectField, FIELD_OPTIONS } from '../SelectField'
import { CareerTimeline } from '../CareerTimeline'
import { AIEvaluation } from '../AIEvaluation'
import { StatsImport } from '../StatsImport'
import { EvalParserButton } from '../EvalParserButton'
import { Card, CardSection, Icon } from '../ui'
import { ScoreInput, UrlField, SectionHeader } from './DetailHelpers'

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
 * Pipeline Status Section
 */
export function PipelineSection({ data, onUpdate }) {
    return (
        <Card className="detail-card" hover>
            <SectionHeader icon="TrendingUp">Pipeline Status</SectionHeader>
            <div className="detail-row">
                <label>Status</label>
                <StatusBadge
                    status={data.process_status}
                    onChange={(v) => onUpdate('process_status', v)}
                />
            </div>
            <Select label="Launch Stage" field="launch_stage" value={data.launch_stage} onUpdate={onUpdate} />
            <Select label="Transfer Status" field="transfer_status" value={data.transfer_status} onUpdate={onUpdate} />
            <Field label="Season" value={data.placement_season} onSave={(v) => onUpdate('placement_season', v)} />
            <Field label="Academic Year" value={data.academic_year} onSave={(v) => onUpdate('academic_year', v)} />
        </Card>
    )
}

/**
 * Personal Information Section
 */
export function PersonalSection({ data, onUpdate }) {
    return (
        <Card className="detail-card" hover>
            <SectionHeader icon="User">Personal Information</SectionHeader>
            <Field label="First Name" value={data.first_name} onSave={(v) => onUpdate('first_name', v)} />
            <Field label="Last Name" value={data.last_name} onSave={(v) => onUpdate('last_name', v)} />
            <Select label="Gender" field="gender" value={data.gender} onUpdate={onUpdate} />
            <Field label="Date of Birth" value={data.date_of_birth} onSave={(v) => onUpdate('date_of_birth', v)} />
        </Card>
    )
}

/**
 * Contact Section
 */
export function ContactSection({ data, onUpdate }) {
    return (
        <Card className="detail-card" hover>
            <SectionHeader icon="Mail">Contact</SectionHeader>
            <Field label="Email" value={data.email} onSave={(v) => onUpdate('email', v)} />
            <Field label="Phone" value={data.phone} onSave={(v) => onUpdate('phone', v)} />
        </Card>
    )
}

/**
 * Location Section
 */
export function LocationSection({ data, onUpdate }) {
    return (
        <Card className="detail-card" hover>
            <SectionHeader icon="MapPin">Location</SectionHeader>
            <Field label="Citizenship" value={data.citizenship} onSave={(v) => onUpdate('citizenship', v)} />
            <Field label="Country" value={data.country_residence} onSave={(v) => onUpdate('country_residence', v)} />
            <Field label="City" value={data.address_city} onSave={(v) => onUpdate('address_city', v)} />
            <Field label="State" value={data.address_state} onSave={(v) => onUpdate('address_state', v)} />
            <Field label="Street" value={data.address_street} onSave={(v) => onUpdate('address_street', v)} />
        </Card>
    )
}

/**
 * Sport & Position Section
 */
export function SportSection({ data, onUpdate }) {
    return (
        <Card className="detail-card" hover>
            <SectionHeader icon="Target">Sport & Position</SectionHeader>
            <Select label="Sport" field="sport" value={data.sport} onUpdate={onUpdate} />
            <Field label="Primary Position" value={data.position_primary} onSave={(v) => onUpdate('position_primary', v)} />
            <Field label="Secondary" value={data.position_secondary} onSave={(v) => onUpdate('position_secondary', v)} />
            <Field label="Tertiary" value={data.position_tertiary} onSave={(v) => onUpdate('position_tertiary', v)} />
            <Select label="Strong Foot" field="strong_foot" value={data.strong_foot} onUpdate={onUpdate} />
        </Card>
    )
}

/**
 * Physical Section
 */
export function PhysicalSection({ data, onUpdate }) {
    return (
        <Card className="detail-card" hover>
            <SectionHeader icon="Activity">Physical</SectionHeader>
            <Field label="Height (cm)" value={data.height_cm} onSave={(v) => onUpdate('height_cm', v)} />
            <Field label="Weight (kg)" value={data.weight_kg} onSave={(v) => onUpdate('weight_kg', v)} />
        </Card>
    )
}

/**
 * Evaluation Scores Section
 */
export function ScoresSection({ data, onUpdate }) {
    return (
        <Card className="detail-card" hover>
            <SectionHeader icon="Star">Evaluation Scores</SectionHeader>
            <div className="detail-row">
                <label>Athletic</label>
                <ScoreInput value={data.athletic_score} onSave={(v) => onUpdate('athletic_score', v)} />
            </div>
            <div className="detail-row">
                <label>Academic</label>
                <ScoreInput value={data.academic_score} onSave={(v) => onUpdate('academic_score', v)} />
            </div>
            <div className="detail-row">
                <label>Physical</label>
                <ScoreInput value={data.physical_score} onSave={(v) => onUpdate('physical_score', v)} />
            </div>
            <div className="detail-row">
                <label>Responsive</label>
                <ScoreInput value={data.responsive_score} onSave={(v) => onUpdate('responsive_score', v)} />
            </div>
            <Field label="Eval Notes" value={data.eval_notes} onSave={(v) => onUpdate('eval_notes', v)} />
            <EvalParserButton athlete={data} onUpdate={onUpdate} />
        </Card>
    )
}

/**
 * Division Predictions Section
 */
export function DivisionsSection({ data, onUpdate }) {
    return (
        <Card className="detail-card" hover>
            <SectionHeader icon="Trophy">Division Predictions</SectionHeader>
            <Select label="NCAA D1" field="pred_ncaa_d1" value={data.pred_ncaa_d1} onUpdate={onUpdate} />
            <Select label="NCAA D2" field="pred_ncaa_d2" value={data.pred_ncaa_d2} onUpdate={onUpdate} />
            <Select label="NCAA D3" field="pred_ncaa_d3" value={data.pred_ncaa_d3} onUpdate={onUpdate} />
            <Select label="NAIA" field="pred_naia" value={data.pred_naia} onUpdate={onUpdate} />
            <Select label="NJCAA" field="pred_njcaa" value={data.pred_njcaa} onUpdate={onUpdate} />
        </Card>
    )
}
