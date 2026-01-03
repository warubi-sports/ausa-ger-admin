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
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-slate-800 flex items-center justify-center">
                    <Calendar className="w-3 h-3 text-slate-400" />
                </div>
                <div>
                    <h3 className="text-xs font-bold text-white">3-Year Form Guide (The Window)</h3>
                    <p className="text-[10px] text-slate-500">Pre-college performance comparison</p>
                </div>
            </div>

            {Math.abs(formGuide.sosDiff) >= 0.2 && (
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold border ${
                    formGuide.sosDiff > 0
                        ? 'bg-teal-500/10 border-teal-500/30 text-teal-400'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                }`}>
                    <Scale size={12} />
                    Schedule: {formGuide.sosDiff > 0 ? 'Tougher' : 'Easier'} ({formGuide.sosDiff > 0 ? '+' : ''}{formGuide.sosDiff.toFixed(1)}x)
                </div>
            )}
        </div>

        <div className="grid grid-cols-2 gap-4">
            {/* Prospect Side */}
            <div>
                <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Recent Form</span>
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
            <div className="border-l border-slate-800 pl-4">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-bold text-amber-500/70 uppercase tracking-widest">Before College</span>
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
