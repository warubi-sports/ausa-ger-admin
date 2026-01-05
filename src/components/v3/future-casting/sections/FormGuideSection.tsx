/**
 * FormGuideSection - 3-Year form guide comparison
 *
 * Shows pre-college performance for both prospect and alumni.
 */

import React from 'react';
import { Calendar, Scale } from 'lucide-react';
import { Athlete } from '../../types';
import { FormGuideData } from '../useFutureCastingState';
import { FormGuideRow } from '../FormGuideRow';
import { TrendBadge } from '../FutureCastingComponents';

interface FormGuideSectionProps {
    formGuide: FormGuideData;
    leftAthlete: Athlete;
    rightAthlete: Athlete;
}

export const FormGuideSection: React.FC<FormGuideSectionProps> = ({
    formGuide,
    leftAthlete,
    rightAthlete
}) => (
    <div className="bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)] rounded-lg overflow-hidden">
        {/* Header */}
        <div className="px-4 py-2.5 bg-[var(--fm-bg-tertiary)] border-b border-[var(--fm-border)] flex items-center justify-between">
            <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[var(--fm-pink)]" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">3-Year Form Guide</span>
            </div>

            {Math.abs(formGuide.sosDiff) >= 0.2 && (
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded text-[9px] font-bold border ${
                    formGuide.sosDiff > 0
                        ? 'bg-[var(--fm-cyan)]/10 border-[var(--fm-cyan)]/30 text-[var(--fm-cyan)]'
                        : 'bg-[var(--fm-red)]/10 border-[var(--fm-red)]/30 text-[var(--fm-red)]'
                }`}>
                    <Scale size={11} />
                    Schedule: {formGuide.sosDiff > 0 ? 'Tougher' : 'Easier'} ({formGuide.sosDiff > 0 ? '+' : ''}{formGuide.sosDiff.toFixed(1)}x)
                </div>
            )}
        </div>

        <div className="p-4 grid grid-cols-2 gap-4">
            {/* Prospect Side */}
            <div>
                <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-bold text-[var(--fm-cyan)] uppercase tracking-widest">Recent Form</span>
                    <TrendBadge trend={formGuide.leftTrend} />
                </div>
                <div className="space-y-0.5">
                    {formGuide.left.length > 0 ? (
                        formGuide.left.map((s, i) => (
                            <FormGuideRow key={i} stat={s} position={leftAthlete.position.primary} />
                        ))
                    ) : (
                        <p className="text-[10px] text-slate-600 italic py-2 text-center">No history logged</p>
                    )}
                </div>
            </div>

            {/* Alumni Side */}
            <div className="border-l border-[var(--fm-border)] pl-4">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-bold text-amber-400 uppercase tracking-widest">Before College</span>
                    <TrendBadge trend={formGuide.rightTrend} />
                </div>
                <div className="space-y-0.5">
                    {formGuide.right.length > 0 ? (
                        formGuide.right.map((s, i) => (
                            <FormGuideRow key={i} stat={s} position={rightAthlete.position.primary} isAlumni />
                        ))
                    ) : (
                        <p className="text-[10px] text-slate-600 italic py-2 text-center">No history logged</p>
                    )}
                </div>
            </div>
        </div>
    </div>
);
