/**
 * FormGuide - 3-Year form comparison with weighted quality
 *
 * Shows recent form for prospect vs alumni's pre-college window.
 * Includes strength of schedule comparison.
 */

import React from 'react';
import { Shield, Scale } from 'lucide-react';
import { SeasonStat } from '../../types';
import { FormRow, TrendArrow } from './FormRow';

interface FormGuideData {
    left: SeasonStat[];
    right: SeasonStat[];
    leftTrend: 'up' | 'down' | 'flat';
    rightTrend: 'up' | 'down' | 'flat';
    leftMult: number;
    rightMult: number;
    sosDiff: number;
}

interface FormGuideProps {
    formGuide: FormGuideData;
    leftPosition: string;
    rightPosition: string;
}

export const FormGuide: React.FC<FormGuideProps> = ({
    formGuide,
    leftPosition,
    rightPosition,
}) => {
    return (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                    <Shield size={14} className="text-slate-400" />
                    3-Year Form Guide (The Window)
                </h4>

                {/* Overall Strength of Schedule Badge */}
                {Math.abs(formGuide.sosDiff) >= 0.2 && (
                    <div
                        className={`px-2 py-1 rounded-full border text-[10px] font-bold flex items-center gap-1.5 ${
                            formGuide.sosDiff > 0
                                ? 'bg-purple-500/10 border-purple-500/30 text-purple-400'
                                : 'bg-slate-800 border-slate-700 text-slate-400'
                        }`}
                    >
                        <Scale size={12} />
                        <span className="uppercase">
                            {formGuide.sosDiff > 0 ? 'Schedule: Tougher' : 'Schedule: Easier'}
                        </span>
                        <span>
                            ({formGuide.sosDiff > 0 ? '+' : ''}
                            {formGuide.sosDiff.toFixed(1)}x)
                        </span>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-2 gap-8 relative">
                {/* Vertical Divider */}
                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-800/50"></div>

                {/* Left Side (Prospect) */}
                <div>
                    <div className="flex justify-between items-center mb-2 px-1">
                        <span className="text-[10px] text-slate-500 font-bold uppercase">Recent Form</span>
                        <TrendArrow trend={formGuide.leftTrend} />
                    </div>
                    <div className="space-y-1">
                        {formGuide.left.length > 0 ? (
                            formGuide.left.map((s, i) => (
                                <FormRow
                                    key={i}
                                    stat={s}
                                    position={leftPosition}
                                    comparisonStat={formGuide.right[i]}
                                />
                            ))
                        ) : (
                            <div className="text-xs text-slate-500 italic py-2 text-center">
                                No history logged
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Side (Alumni) */}
                <div>
                    <div className="flex justify-between items-center mb-2 px-1">
                        <span className="text-[10px] text-amber-500/70 font-bold uppercase">Before College</span>
                        <TrendArrow trend={formGuide.rightTrend} />
                    </div>
                    <div className="space-y-1">
                        {formGuide.right.length > 0 ? (
                            formGuide.right.map((s, i) => (
                                <FormRow key={i} stat={s} position={rightPosition} />
                            ))
                        ) : (
                            <div className="text-xs text-slate-500 italic py-2 text-center">
                                No history logged
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export type { FormGuideData };
