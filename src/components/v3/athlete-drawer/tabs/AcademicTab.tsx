/**
 * AcademicTab - Admissions, eligibility, and financial viability
 *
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
    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <section>
                <div className="flex justify-between items-end mb-3">
                    <h3 className="text-sm uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-2">
                        <GraduationCap size={16}/> Admissions & Financials
                    </h3>
                    <div className="text-[10px] text-slate-500 italic">Click any score to edit</div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                    <div className="md:col-span-3 grid grid-cols-3 gap-5">
                        <AcademicCard label="GPA" value={formData.academic.gpa} field="gpa" max={4.0} tooltip="Core GPA determines eligibility. >2.3 Required for D1." quickEditField={quickEditField} setQuickEditField={setQuickEditField} onChange={onInputChange} onQuickSave={onQuickSave} autoFocus={initialFocus === 'gpa'} />
                        <AcademicCard label="SAT" value={formData.academic.sat || 0} field="sat" max={1600} tooltip="Combined Math + Reading. >900 Recommended." quickEditField={quickEditField} setQuickEditField={setQuickEditField} onChange={onInputChange} onQuickSave={onQuickSave} autoFocus={initialFocus === 'sat'} />
                        <AcademicCard label="TOEFL" value={formData.academic.toefl || 0} field="toefl" max={120} tooltip="English proficiency. >80 usually required for admission." quickEditField={quickEditField} setQuickEditField={setQuickEditField} onChange={onInputChange} onQuickSave={onQuickSave} autoFocus={initialFocus === 'toefl'} />
                    </div>
                    <div className="md:col-span-1 bg-[var(--fm-bg-secondary)] rounded-lg border border-[var(--fm-border)] p-5 flex flex-col justify-between group h-full">
                        <div>
                            <div className="text-xs text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                                <BookOpen size={14} className="text-[var(--fm-pink)]"/> Degree Focus
                            </div>
                            <div className="font-bold text-white text-sm leading-tight">
                                {quickEditField === 'major' ? (
                                    <input
                                        autoFocus
                                        type="text"
                                        className="w-full bg-[var(--fm-bg-primary)] border-b border-[var(--fm-pink)] focus:outline-none pb-1"
                                        value={formData.academic.major || ''}
                                        onChange={(e) => onInputChange('academic', e.target.value, 'major')}
                                        onBlur={onQuickSave}
                                        onKeyDown={(e) => e.key === 'Enter' && onQuickSave()}
                                    />
                                ) : (
                                    <div
                                        className="cursor-pointer hover:text-[var(--fm-pink)] transition-colors"
                                        onClick={() => setQuickEditField('major')}
                                    >
                                        {formData.academic.major || 'Undecided'}
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="mt-4 pt-3 border-t border-[var(--fm-border)] text-[10px] text-slate-500">
                            <div className="flex justify-between items-center">
                                <span>NCAA ID:</span>
                                <span className="font-mono text-slate-400">Not Listed</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)] rounded-lg p-5">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <School size={14}/> Eligibility Status (Estimated)
                </h3>
                <div className="grid grid-cols-3 gap-3">
                    <div className={`p-4 rounded-lg border flex flex-col items-center text-center transition-all ${eligibility.d1 ? 'bg-[var(--fm-green)]/10 border-[var(--fm-green)]/30' : 'bg-[var(--fm-bg-primary)] border-[var(--fm-border)] opacity-50'}`}>
                        <span className={`text-sm font-black ${eligibility.d1 ? 'text-[var(--fm-green)]' : 'text-slate-500'}`}>NCAA D1</span>
                        <span className="text-[10px] text-slate-500 mt-1">{eligibility.d1 ? 'Qualifier' : 'At Risk'}</span>
                    </div>
                    <div className={`p-4 rounded-lg border flex flex-col items-center text-center transition-all ${eligibility.d2 ? 'bg-[var(--fm-green)]/10 border-[var(--fm-green)]/30' : 'bg-[var(--fm-bg-primary)] border-[var(--fm-border)] opacity-50'}`}>
                        <span className={`text-sm font-black ${eligibility.d2 ? 'text-[var(--fm-green)]' : 'text-slate-500'}`}>NCAA D2</span>
                        <span className="text-[10px] text-slate-500 mt-1">{eligibility.d2 ? 'Qualifier' : 'At Risk'}</span>
                    </div>
                    <div className={`p-4 rounded-lg border flex flex-col items-center text-center transition-all ${eligibility.naia ? 'bg-[var(--fm-green)]/10 border-[var(--fm-green)]/30' : 'bg-[var(--fm-bg-primary)] border-[var(--fm-border)] opacity-50'}`}>
                        <span className={`text-sm font-black ${eligibility.naia ? 'text-[var(--fm-green)]' : 'text-slate-500'}`}>NAIA</span>
                        <span className="text-[10px] text-slate-500 mt-1">{eligibility.naia ? 'Qualifier' : 'At Risk'}</span>
                    </div>
                </div>
            </section>

            <section>
                <h3 className="text-sm uppercase tracking-wider text-slate-500 font-semibold mb-3 flex items-center gap-2">
                    <Calculator size={16}/> Financial Viability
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

const PlacedFinancialCard: React.FC<{ athlete: Athlete }> = ({ athlete }) => (
    <div className="bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)] rounded-lg p-5">
        <div className="flex justify-between items-center">
            <div>
                <div className="text-xs text-slate-500">Scholarship Awarded</div>
                <div className="text-xl font-mono text-[var(--fm-cyan)]">
                    ${athlete.commitment?.scholarshipAmount?.toLocaleString() || '0'}
                </div>
            </div>
            <div className="text-right">
                <div className="text-xs text-slate-500">Original Budget Max</div>
                <div className="text-base font-mono text-slate-400 strike-through decoration-slate-600">
                    ${athlete.budget.max.toLocaleString()}
                </div>
            </div>
        </div>
        <div className="mt-3 text-xs text-slate-500 italic border-t border-[var(--fm-border)] pt-2">
            Confirmed placement at {athlete.commitment?.university} ({athlete.commitment?.division})
        </div>
    </div>
);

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
}) => (
    <div className="bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)] rounded-lg p-5 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-32 h-32 bg-[var(--fm-pink)]/5 rounded-full blur-2xl pointer-events-none"></div>
        <div className="grid grid-cols-2 gap-8 mb-6 relative z-10">
            <div>
                <div className="text-xs text-slate-500 uppercase font-bold mb-1">Family Max Budget</div>
                <div
                    className="text-2xl font-mono text-white border-b border-dashed border-[var(--fm-border)] pb-1 cursor-pointer hover:border-[var(--fm-pink)] transition-colors inline-block min-w-[100px]"
                    onClick={() => setQuickEditField('budget')}
                >
                    {quickEditField === 'budget' ? (
                        <input
                            autoFocus
                            type="number"
                            className="bg-transparent w-full outline-none"
                            value={formData.budget.max || ''}
                            onChange={(e) => onInputChange('budget', Number(e.target.value), 'max')}
                            onBlur={onQuickSave}
                            onKeyDown={(e) => e.key === 'Enter' && onQuickSave()}
                        />
                    ) : (
                        `$${formData.budget.max.toLocaleString()}`
                    )}
                </div>
            </div>
            <div className="opacity-70">
                <div className="text-xs text-[var(--fm-green)] uppercase font-bold mb-1 flex items-center gap-1">
                    Est. Merit Aid <InfoTooltip text="Projected academic scholarship based on current GPA."/>
                </div>
                <div className="text-2xl font-mono text-[var(--fm-green)] border-b border-transparent pb-1">
                    + ${eligibility.meritAid.toLocaleString()}
                </div>
            </div>
        </div>
        <div className="pt-4 border-t border-[var(--fm-border)] flex justify-between items-center relative z-10">
            <div className="text-sm text-slate-400">Total Buying Power</div>
            <div className="text-3xl font-bold text-white">
                ${(formData.budget.max + eligibility.meritAid).toLocaleString()}
            </div>
        </div>
    </div>
);
