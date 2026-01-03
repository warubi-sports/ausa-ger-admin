/**
 * AcademicSection - Academics form section
 *
 * Handles academic data which is stored in a separate table (athlete_academics).
 */
import { EditableCell } from '../EditableCell'
import { SelectField, FIELD_OPTIONS } from '../SelectField'
import { Card, CardSection, Icon } from '../ui'
import { SectionHeader } from './DetailHelpers'

// Field row helper
function Field({ label, value, onSave }) {
    return (
        <div className="detail-row">
            <label>{label}</label>
            <EditableCell value={value} onSave={onSave} />
        </div>
    )
}

/**
 * Academics Section with test scores, GPA, and status
 */
export function AcademicSection({ academics, loading, onAcademicUpdate }) {
    return (
        <Card className="detail-card" hover>
            <SectionHeader icon="GraduationCap">Academics</SectionHeader>
            {loading ? (
                <div className="loading">
                    <Icon name="Loader2" size="lg" className="spinner" />
                </div>
            ) : (
                <>
                    <CardSection title="Test Scores">
                        <Field
                            label="SAT"
                            value={academics?.sat_score}
                            onSave={(v) => onAcademicUpdate('sat_score', v)}
                        />
                        <Field
                            label="TOEFL"
                            value={academics?.toefl_score}
                            onSave={(v) => onAcademicUpdate('toefl_score', v)}
                        />
                        <Field
                            label="Duolingo"
                            value={academics?.duolingo_score}
                            onSave={(v) => onAcademicUpdate('duolingo_score', v)}
                        />
                        <Field
                            label="IELTS"
                            value={academics?.ielts_score}
                            onSave={(v) => onAcademicUpdate('ielts_score', v)}
                        />
                    </CardSection>

                    <CardSection title="GPA">
                        <Field
                            label="GPA Overall"
                            value={academics?.gpa_overall}
                            onSave={(v) => onAcademicUpdate('gpa_overall', v)}
                        />
                        <Field
                            label="GPA (Home)"
                            value={academics?.gpa_home_country}
                            onSave={(v) => onAcademicUpdate('gpa_home_country', v)}
                        />
                        <Field
                            label="GPA (US)"
                            value={academics?.gpa_us_equivalent}
                            onSave={(v) => onAcademicUpdate('gpa_us_equivalent', v)}
                        />
                    </CardSection>

                    <CardSection title="Status">
                        <Field
                            label="Major"
                            value={academics?.intended_major}
                            onSave={(v) => onAcademicUpdate('intended_major', v)}
                        />
                        <Field
                            label="HS Grad"
                            value={academics?.high_school_grad_date}
                            onSave={(v) => onAcademicUpdate('high_school_grad_date', v)}
                        />
                        <div className="detail-row">
                            <label>Transcripts</label>
                            <SelectField
                                value={academics?.transcripts_status}
                                options={FIELD_OPTIONS.transcripts_status}
                                onSave={(v) => onAcademicUpdate('transcripts_status', v)}
                            />
                        </div>
                        <div className="detail-row">
                            <label>Eligibility</label>
                            <SelectField
                                value={academics?.eligibility_status}
                                options={FIELD_OPTIONS.eligibility_status}
                                onSave={(v) => onAcademicUpdate('eligibility_status', v)}
                            />
                        </div>
                    </CardSection>
                </>
            )}
        </Card>
    )
}
