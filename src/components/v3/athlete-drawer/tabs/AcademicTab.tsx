/**
 * AcademicTab - Admissions, eligibility, and financial viability
 *
 * Uses drawer__* CSS classes for consistent spacing.
 * Displays GPA/SAT/TOEFL scores, NCAA eligibility status, and budget/buying power.
 */

import React from 'react';
import { GraduationCap, BookOpen, School, Calculator } from 'lucide-react';
import { Athlete } from '../../types';
import { InfoTooltip } from '../../InfoTooltip';
import { AcademicCard } from '../components';

export interface AcademicTabProps {
    formData: Athlete;
    athlete: Athlete;
    isPlaced: boolean;
    initialFocus: string | null;
    eligibility: {
        d1: boolean;
        d2: boolean;
        naia: boolean;
        meritAid: number;
    };
    quickEditField: string | null;
    setQuickEditField: (field: string | null) => void;
    onInputChange: (field: string, value: any, nestedField?: string) => void;
    onQuickSave: () => void;
}

export const AcademicTab: React.FC<AcademicTabProps> = ({
    formData,
    athlete,
    isPlaced,
    initialFocus,
    eligibility,
    quickEditField,
    setQuickEditField,
    onInputChange,
    onQuickSave,
}) => {
    // Safe access to nested objects (prevent crashes if undefined)
    const academic = formData?.academic || { gpa: 0, sat: 0, toefl: 0, major: '' };
    const budget = formData?.budget || { min: 0, max: 0 };
    const athleteBudget = athlete?.budget || { min: 0, max: 0 };
    const commitment = athlete?.commitment || { scholarshipAmount: 0, university: '', division: '' };

    return (
        <div className="drawer__tab-content">
            {/* Admissions & Financials Section */}
            <section>
                <div className="drawer__section-between">
                    <h3 className="drawer__section-title">
                        <GraduationCap size={14}/> Admissions & Financials
                    </h3>
                    <span className="drawer__section-hint">Click any score to edit</span>
                </div>

                <div className="drawer__grid drawer__grid--4">
                    {/* GPA, SAT, TOEFL Cards (3 columns) */}
                    <AcademicCard
                        label="GPA"
                        value={academic.gpa}
                        field="gpa"
                        max={4.0}
                        tooltip="Core GPA determines eligibility. >2.3 Required for D1."
                        quickEditField={quickEditField}
                        setQuickEditField={setQuickEditField}
                        onChange={onInputChange}
                        onQuickSave={onQuickSave}
                        autoFocus={initialFocus === 'gpa'}
                    />
                    <AcademicCard
                        label="SAT"
                        value={academic.sat || 0}
                        field="sat"
                        max={1600}
                        tooltip="Combined Math + Reading. >900 Recommended."
                        quickEditField={quickEditField}
                        setQuickEditField={setQuickEditField}
                        onChange={onInputChange}
                        onQuickSave={onQuickSave}
                        autoFocus={initialFocus === 'sat'}
                    />
                    <AcademicCard
                        label="TOEFL"
                        value={academic.toefl || 0}
                        field="toefl"
                        max={120}
                        tooltip="English proficiency. >80 usually required for admission."
                        quickEditField={quickEditField}
                        setQuickEditField={setQuickEditField}
                        onChange={onInputChange}
                        onQuickSave={onQuickSave}
                        autoFocus={initialFocus === 'toefl'}
                    />

                    {/* Degree Focus Card */}
                    <div className="drawer__degree-card">
                        <div>
                            <div className="drawer__degree-label">
                                <BookOpen size={14} className="text-[var(--fm-pink)]"/> Degree Focus
                            </div>
                            {quickEditField === 'major' ? (
                                <input
                                    autoFocus
                                    type="text"
                                    className="drawer__degree-input"
                                    value={academic.major || ''}
                                    onChange={(e) => onInputChange('academic', e.target.value, 'major')}
                                    onBlur={onQuickSave}
                                    onKeyDown={(e) => e.key === 'Enter' && onQuickSave()}
                                />
                            ) : (
                                <div
                                    className="drawer__degree-value"
                                    onClick={() => setQuickEditField('major')}
                                >
                                    {academic.major || 'Undecided'}
                                </div>
                            )}
                        </div>
                        <div className="drawer__degree-footer">
                            <div className="drawer__degree-meta">
                                <span>NCAA ID:</span>
                                <span style={{ fontFamily: 'monospace' }}>Not Listed</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Eligibility Status Section */}
            <section className="drawer__card">
                <div className="drawer__card-header">
                    <h3 className="drawer__section-title">
                        <School size={14}/> Eligibility Status (Estimated)
                    </h3>
                </div>
                <div className="drawer__card-body">
                    <div className="drawer__eligibility-grid">
                        <div className={`drawer__eligibility-card ${eligibility.d1 ? 'drawer__eligibility-card--active' : 'drawer__eligibility-card--inactive'}`}>
                            <span className={`drawer__eligibility-title ${eligibility.d1 ? 'drawer__eligibility-title--active' : ''}`}>
                                NCAA D1
                            </span>
                            <span className="drawer__eligibility-subtitle">
                                {eligibility.d1 ? 'Qualifier' : 'At Risk'}
                            </span>
                        </div>
                        <div className={`drawer__eligibility-card ${eligibility.d2 ? 'drawer__eligibility-card--active' : 'drawer__eligibility-card--inactive'}`}>
                            <span className={`drawer__eligibility-title ${eligibility.d2 ? 'drawer__eligibility-title--active' : ''}`}>
                                NCAA D2
                            </span>
                            <span className="drawer__eligibility-subtitle">
                                {eligibility.d2 ? 'Qualifier' : 'At Risk'}
                            </span>
                        </div>
                        <div className={`drawer__eligibility-card ${eligibility.naia ? 'drawer__eligibility-card--active' : 'drawer__eligibility-card--inactive'}`}>
                            <span className={`drawer__eligibility-title ${eligibility.naia ? 'drawer__eligibility-title--active' : ''}`}>
                                NAIA
                            </span>
                            <span className="drawer__eligibility-subtitle">
                                {eligibility.naia ? 'Qualifier' : 'At Risk'}
                            </span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Financial Viability Section */}
            <section>
                <h3 className="drawer__section-title" style={{ marginBottom: 'var(--space-lg)' }}>
                    <Calculator size={14}/> Financial Viability
                </h3>
                {isPlaced ? (
                    <PlacedFinancialCard athlete={athlete} />
                ) : (
                    <ActiveFinancialCard
                        formData={formData}
                        eligibility={eligibility}
                        quickEditField={quickEditField}
                        setQuickEditField={setQuickEditField}
                        onInputChange={onInputChange}
                        onQuickSave={onQuickSave}
                    />
                )}
            </section>
        </div>
    );
};

// --- Sub-components ---

const PlacedFinancialCard: React.FC<{ athlete: Athlete }> = ({ athlete }) => {
    const budget = athlete?.budget || { min: 0, max: 0 };
    const commitment = athlete?.commitment || { scholarshipAmount: 0, university: 'Unknown', division: '' };

    return (
        <div className="drawer__financial-card">
            <div className="drawer__financial-grid">
                <div className="drawer__financial-item">
                    <div className="drawer__financial-label">Scholarship Awarded</div>
                    <div className="drawer__financial-value--green" style={{ fontSize: '1.25rem' }}>
                        ${(commitment.scholarshipAmount || 0).toLocaleString()}
                    </div>
                </div>
                <div className="drawer__financial-item" style={{ textAlign: 'right' }}>
                    <div className="drawer__financial-label">Original Budget Max</div>
                    <div className="drawer__financial-value--strikethrough">
                        ${(budget.max || 0).toLocaleString()}
                    </div>
                </div>
            </div>
            <div className="drawer__financial-note">
                Confirmed placement at {commitment.university || 'Unknown'} ({commitment.division || 'TBD'})
            </div>
        </div>
    );
};

interface ActiveFinancialCardProps {
    formData: Athlete;
    eligibility: { meritAid: number };
    quickEditField: string | null;
    setQuickEditField: (field: string | null) => void;
    onInputChange: (field: string, value: any, nestedField?: string) => void;
    onQuickSave: () => void;
}

const ActiveFinancialCard: React.FC<ActiveFinancialCardProps> = ({
    formData,
    eligibility,
    quickEditField,
    setQuickEditField,
    onInputChange,
    onQuickSave,
}) => {
    const budget = formData?.budget || { min: 0, max: 0 };
    const meritAid = eligibility?.meritAid || 0;
    const budgetMax = budget.max || 0;

    return (
        <div className="drawer__financial-card">
            <div className="drawer__financial-grid">
                <div className="drawer__financial-item">
                    <div className="drawer__financial-label">Family Max Budget</div>
                    <div
                        className="drawer__financial-value"
                        onClick={() => setQuickEditField('budget')}
                    >
                        {quickEditField === 'budget' ? (
                            <input
                                autoFocus
                                type="number"
                                className="drawer__financial-input"
                                value={budgetMax || ''}
                                onChange={(e) => onInputChange('budget', Number(e.target.value), 'max')}
                                onBlur={onQuickSave}
                                onKeyDown={(e) => e.key === 'Enter' && onQuickSave()}
                            />
                        ) : (
                            `$${budgetMax.toLocaleString()}`
                        )}
                    </div>
                </div>
                <div className="drawer__financial-item">
                    <div className="drawer__financial-label drawer__financial-label--green">
                        Est. Merit Aid <InfoTooltip text="Projected academic scholarship based on current GPA." side="bottom"/>
                    </div>
                    <div className="drawer__financial-value--green">
                        + ${meritAid.toLocaleString()}
                    </div>
                </div>
            </div>
            <div className="drawer__financial-footer">
                <span className="drawer__financial-total-label">Total Buying Power</span>
                <span className="drawer__financial-total-value">
                    ${(budgetMax + meritAid).toLocaleString()}
                </span>
            </div>
        </div>
    );
};
