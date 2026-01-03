/**
 * FaceOffCard - Side-by-side athlete comparison display
 *
 * Shows prospect vs alumni with avatars, match score ring, and key stats.
 */

import React from 'react';
import { Athlete } from '../../types';
import { AthleteAvatar, MatchScoreRing } from '../FutureCastingComponents';
import { StatItem } from '../FutureCastingStats';

interface FaceOffCardProps {
    leftAthlete: Athlete;
    rightAthlete: Athlete;
    similarityScore: number;
}

export const FaceOffCard: React.FC<FaceOffCardProps> = ({
    leftAthlete,
    rightAthlete,
    similarityScore
}) => (
    <div className="bg-gradient-to-b from-slate-900 to-slate-900/50 border border-slate-800 rounded-xl p-4 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 left-1/4 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl" />
        </div>

        <div className="relative grid grid-cols-[1fr_auto_1fr] gap-4 items-center">
            {/* LEFT: Prospect */}
            <div className="text-right">
                <div className="flex items-center justify-end gap-3">
                    <div>
                        <h2 className="text-xl font-black text-white leading-tight">{leftAthlete.firstName}</h2>
                        <h2 className="text-xl font-black text-slate-500 leading-tight">{leftAthlete.lastName}</h2>
                        <p className="text-[10px] font-bold text-teal-400 uppercase tracking-widest mt-1">{leftAthlete.cohort} Prospect</p>
                    </div>
                    <AthleteAvatar athlete={leftAthlete} />
                </div>
            </div>

            {/* CENTER: Match Score + Stats */}
            <div className="flex flex-col items-center gap-3">
                <MatchScoreRing score={similarityScore} />

                <div className="w-52 bg-slate-900/80 rounded-lg border border-slate-800 p-2.5 backdrop-blur-sm">
                    <StatItem label="Height" prospectVal={leftAthlete.heightCm} alumniVal={rightAthlete.heightCm} unit="cm" />
                    <StatItem label="Weight" prospectVal={leftAthlete.weightKg} alumniVal={rightAthlete.weightKg} unit="kg" />
                    {leftAthlete.sprint30m && rightAthlete.sprint30m && (
                        <StatItem label="Sprint 30m" prospectVal={leftAthlete.sprint30m} alumniVal={rightAthlete.sprint30m} unit="s" inverse />
                    )}
                    <StatItem label="GPA" prospectVal={leftAthlete.academic.gpa.toFixed(1)} alumniVal={rightAthlete.academic.gpa.toFixed(1)} />
                </div>
            </div>

            {/* RIGHT: Alumni */}
            <div className="text-left">
                <div className="flex items-center gap-3">
                    <AthleteAvatar athlete={rightAthlete} isAlumni />
                    <div>
                        <h2 className="text-xl font-black text-white leading-tight">{rightAthlete.firstName}</h2>
                        <h2 className="text-xl font-black text-slate-500 leading-tight">{rightAthlete.lastName}</h2>
                        <p className="text-[10px] font-bold text-amber-400 uppercase tracking-widest mt-1">
                            {rightAthlete.commitment?.university || 'Placed'}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    </div>
);
