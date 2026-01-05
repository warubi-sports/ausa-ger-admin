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
        <div className="layout-stack animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="layout-card-warning text-center">
                <Trophy size={32} className="mx-auto text-amber-500 mb-3" />
                <h3 className="text-lg font-bold text-white mb-1">Alumni Tracking</h3>
                <p className="text-slate-400 text-sm">
                    {formData.firstName} is currently playing for <strong className="text-amber-400">{formData.commitment?.university}</strong>.
                </p>
            </div>

            {/* College Stats */}
            <div className="layout-card">
                <h3 className="layout-section-title mb-4">College Career Stats</h3>
                <div className="layout-stack">
                    {formData.collegeCareer ? (
                        <div className="layout-form-row">
                            <div className="layout-stat-block text-center">
                                <div className="layout-stat-label">Freshman Mins</div>
                                <div className="layout-stat-value">{formData.collegeCareer.minutesPlayedFreshman}</div>
                            </div>
                            <div className="layout-stat-block text-center">
                                <div className="layout-stat-label">Starts</div>
                                <div className="layout-stat-value">{formData.collegeCareer.startsFreshman}</div>
                            </div>
                            <div className="col-span-2 layout-stat-block">
                                <div className="layout-stat-label mb-2">Accolades</div>
                                <div className="layout-row flex-wrap">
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
