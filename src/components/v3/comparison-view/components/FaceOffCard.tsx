/**
 * FaceOffCard - Unified athlete face-off comparison
 *
 * Displays two athletes side-by-side with match score and key metrics.
 */

import React from 'react';
import { Crown } from 'lucide-react';
import { Athlete } from '../../types';
import { CenteredTapeRow } from './StatComponents';

interface FaceOffCardProps {
    leftAthlete: Athlete;
    rightAthlete: Athlete;
    similarityScore: number;
}

export const FaceOffCard: React.FC<FaceOffCardProps> = ({
    leftAthlete,
    rightAthlete,
    similarityScore,
}) => {
    return (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-xl">
            {/* Background decoration */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-full bg-gradient-to-b from-slate-800 via-slate-700 to-slate-800 opacity-50"></div>

            <div className="grid grid-cols-[1fr_auto_1fr] gap-8 relative z-10">
                {/* LEFT PLAYER (Prospect) */}
                <div className="text-right flex flex-col items-end justify-center">
                    <img
                        src={leftAthlete.photoUrl}
                        className="w-20 h-20 rounded-2xl object-cover border-2 border-slate-700 shadow-lg mb-3"
                        alt={leftAthlete.fullName}
                    />
                    <h3 className="text-2xl font-bold text-white leading-tight">
                        {leftAthlete.firstName}
                        <br />
                        <span className="text-slate-500">{leftAthlete.lastName}</span>
                    </h3>
                    <div className="text-indigo-400 text-xs font-bold mt-1 uppercase tracking-wide">
                        {leftAthlete.cohort} Prospect
                    </div>
                </div>

                {/* CENTER STATS (Tale of the Tape) */}
                <div className="w-80 flex flex-col justify-center">
                    {/* Match Score */}
                    <div className="text-center mb-6">
                        <div className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400 tracking-tighter">
                            {similarityScore}%
                        </div>
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1 bg-slate-950/50 inline-block px-3 py-1 rounded-full border border-slate-800">
                            Match Score
                        </div>
                    </div>

                    {/* Clean Metrics List */}
                    <div className="bg-slate-950/50 rounded-xl border border-slate-800/50 backdrop-blur-sm overflow-hidden">
                        <CenteredTapeRow label="Height" valA={leftAthlete.heightCm} valB={rightAthlete.heightCm} unit="cm" />
                        <CenteredTapeRow label="Weight" valA={leftAthlete.weightKg} valB={rightAthlete.weightKg} unit="kg" />
                        <CenteredTapeRow label="Sprint 30m" valA={leftAthlete.sprint30m} valB={rightAthlete.sprint30m} unit="s" inverse />
                        <CenteredTapeRow label="GPA" valA={leftAthlete.academic.gpa.toFixed(1)} valB={rightAthlete.academic.gpa.toFixed(1)} />
                    </div>
                </div>

                {/* RIGHT PLAYER (Alumni) */}
                <div className="text-left flex flex-col items-start justify-center">
                    <div className="relative">
                        <img
                            src={rightAthlete.photoUrl}
                            className="w-20 h-20 rounded-2xl object-cover border-2 border-amber-500/50 shadow-lg mb-3"
                            alt={rightAthlete.fullName}
                        />
                        <div className="absolute -top-2 -right-2 bg-amber-500 text-slate-900 p-1 rounded-full border-2 border-slate-900">
                            <Crown size={12} fill="currentColor" />
                        </div>
                    </div>
                    <h3 className="text-2xl font-bold text-white leading-tight">
                        {rightAthlete.firstName}
                        <br />
                        <span className="text-slate-500">{rightAthlete.lastName}</span>
                    </h3>
                    <div className="text-amber-500 text-xs font-bold mt-1 uppercase tracking-wide">
                        {rightAthlete.commitment?.university}
                    </div>
                </div>
            </div>
        </div>
    );
};
