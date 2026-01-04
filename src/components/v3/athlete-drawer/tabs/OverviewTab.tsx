/**
 * OverviewTab - Main athlete overview with scores and insights
 *
 * Displays ScoutHeroCard, ScoreCard, SmartLogWidget, ComparablesWidget,
 * and career consistency timeline.
 */

import React from 'react';
import { Trophy, Activity } from 'lucide-react';
import { Athlete } from '../../types';
import { ScoreCard } from '../../ScoreCard';
import { ScoutHeroCard } from '../../ScoutHeroCard';
import { StatsTimeline } from '../../StatsTimeline';
import { ComparablesWidget } from '../../ComparablesWidget';
import { SmartLogWidget } from '../../SmartLogWidget';
import { InfoTooltip } from '../../InfoTooltip';

export interface OverviewTabProps {
    formData: Athlete;
    athlete: Athlete;
    allAthletes: Athlete[];
    initialFocus: string | null;
    isPlaced: boolean;
    onInputChange: (field: string, value: any, nestedField?: string) => void;
    onSmartLogUpdate: (updated: Athlete) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
    formData,
    athlete,
    allAthletes,
    initialFocus,
    isPlaced,
    onInputChange,
    onSmartLogUpdate,
}) => {
    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {isPlaced && (
                <div className="bg-gradient-to-r from-amber-500/20 to-amber-600/10 border border-amber-500/30 rounded-xl p-4 flex items-center gap-4">
                    <div className="bg-amber-500/20 p-2 rounded-full text-amber-500"><Trophy size={20}/></div>
                    <div>
                        <div className="font-bold text-amber-400">Successfully Placed at {athlete.commitment?.university}</div>
                        <div className="text-xs text-amber-200/70">Start Date: {athlete.placement.season} • Division: {athlete.commitment?.division}</div>
                    </div>
                </div>
            )}

            {/* Highlight Video Focus Input */}
            {initialFocus === 'highlightVideo' && (
                <div className="bg-indigo-500/10 border border-indigo-500/30 p-4 rounded-xl mb-4 animate-pulse">
                    <div className="text-xs text-indigo-400 uppercase font-bold mb-2">Required: Highlight Video</div>
                    <input
                        autoFocus
                        type="text"
                        placeholder="Paste YouTube/Vimeo Link..."
                        className="w-full bg-slate-950 border border-indigo-500 text-white p-2 rounded text-sm outline-none"
                        value={formData.links.highlightVideo || ''}
                        onChange={(e) => onInputChange('links', e.target.value, 'highlightVideo')}
                    />
                </div>
            )}

            <div className="grid grid-cols-5 gap-6">
                <div className="col-span-3 space-y-4">
                    <ScoutHeroCard athlete={formData} />

                    <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
                        <div className="mb-2 flex items-center gap-2">
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Evaluation & Grading</h4>
                        </div>
                        <ScoreCard scores={formData.scores} onChange={onInputChange} isEditing={true} />
                    </div>
                </div>

                <div className="col-span-2 row-span-2 flex flex-col gap-4">
                    <div className="flex-1 min-h-[400px]">
                        <SmartLogWidget athlete={formData} onUpdate={onSmartLogUpdate} />
                    </div>
                </div>

                <div className="col-span-3">
                    <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 h-full">
                        <ComparablesWidget athlete={athlete} allAthletes={allAthletes} />
                    </div>
                </div>
            </div>

            <div>
                <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                        <Activity size={14}/> Career Consistency (4 Seasons)
                        <InfoTooltip text="Visualizes games played and minutes across the last 4 seasons to identify consistency and availability." />
                    </h4>
                </div>
                <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 h-64">
                    <StatsTimeline history={athlete.history} />
                </div>
            </div>
        </div>
    );
};
