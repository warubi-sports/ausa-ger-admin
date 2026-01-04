/**
 * AlumniTab - Alumni tracking for placed athletes
 *
 * Shows college career stats and placement details.
 */

import React from 'react';
import { Trophy } from 'lucide-react';
import { Athlete } from '../../types';

export interface AlumniTabProps {
    formData: Athlete;
}

export const AlumniTab: React.FC<AlumniTabProps> = ({ formData }) => {
    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="bg-gradient-to-r from-amber-500/10 to-amber-600/5 border border-amber-500/20 p-6 rounded-xl text-center">
                <Trophy size={32} className="mx-auto text-amber-500 mb-3" />
                <h3 className="text-lg font-bold text-white mb-1">Alumni Tracking</h3>
                <p className="text-slate-400 text-sm">
                    {formData.firstName} is currently playing for <strong className="text-amber-400">{formData.commitment?.university}</strong>.
                </p>
            </div>

            {/* College Stats */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">College Career Stats</h3>
                <div className="space-y-4">
                    {formData.collegeCareer ? (
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-slate-800 p-3 rounded text-center">
                                <div className="text-xs text-slate-500">Freshman Mins</div>
                                <div className="text-xl font-bold text-white">{formData.collegeCareer.minutesPlayedFreshman}</div>
                            </div>
                            <div className="bg-slate-800 p-3 rounded text-center">
                                <div className="text-xs text-slate-500">Starts</div>
                                <div className="text-xl font-bold text-white">{formData.collegeCareer.startsFreshman}</div>
                            </div>
                            <div className="col-span-2 bg-slate-800 p-3 rounded">
                                <div className="text-xs text-slate-500 mb-1">Accolades</div>
                                <div className="flex flex-wrap gap-2">
                                    {formData.collegeCareer.accolades.map(acc => (
                                        <span key={acc} className="text-xs bg-amber-500/20 text-amber-400 px-2 py-1 rounded border border-amber-500/30">{acc}</span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center text-slate-500 italic py-4">
                            No college career data logged yet.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
