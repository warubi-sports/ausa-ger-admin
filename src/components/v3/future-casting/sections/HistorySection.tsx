/**
 * HistorySection - Full season history with collapsible display
 *
 * Shows complete season history for both prospect and alumni.
 */

import React from 'react';
import { History, ChevronDown, ChevronUp } from 'lucide-react';
import { Athlete } from '../../types';
import { HistoriesData } from '../useFutureCastingState';

interface HistorySectionProps {
    showHistory: boolean;
    setShowHistory: (show: boolean) => void;
    histories: HistoriesData;
    leftAthlete: Athlete;
    rightAthlete: Athlete;
}

export const HistorySection: React.FC<HistorySectionProps> = ({
    showHistory,
    setShowHistory,
    histories,
    leftAthlete,
    rightAthlete
}) => (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <button
            onClick={() => setShowHistory(!showHistory)}
            className="w-full flex items-center justify-between p-3 hover:bg-slate-800/50 transition-colors"
        >
            <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-slate-500" />
                <span className="text-xs font-bold text-white">Full Season History</span>
            </div>
            {showHistory ? <ChevronUp size={14} className="text-slate-500" /> : <ChevronDown size={14} className="text-slate-500" />}
        </button>

        {showHistory && (
            <div className="p-3 border-t border-slate-800 bg-slate-950/50">
                <div className="grid grid-cols-2 gap-3">
                    {/* Left: Prospect */}
                    <div className="bg-slate-900 rounded-lg border border-slate-800 overflow-hidden">
                        <div className="p-2 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                            <span className="text-xs font-bold text-white">{leftAthlete.firstName}'s History</span>
                            {histories.left.length > 0 && (
                                <span className="text-[9px] bg-teal-500/20 text-teal-400 px-1.5 py-0.5 rounded-full font-bold">
                                    {histories.left.length} Seasons
                                </span>
                            )}
                        </div>
                        <div className="p-2 space-y-1 max-h-48 overflow-y-auto">
                            {histories.left.length === 0 ? (
                                <div className="text-[10px] text-slate-500 text-center py-4">
                                    No stats recorded yet
                                </div>
                            ) : (
                                histories.left.map((h, i) => (
                                    <div key={i} className="flex items-center justify-between text-[10px] py-1.5 border-b border-slate-800/50 last:border-0">
                                        <span className="text-slate-400 font-mono">{h.season}</span>
                                        <span className="text-slate-500 truncate max-w-24">{h.team}</span>
                                        <span className="text-white font-bold">{h.games}G / {h.goals}⚽ / {h.assists}🅰️</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Right: Alumni */}
                    <div className="bg-slate-900 rounded-lg border border-slate-800 overflow-hidden">
                        <div className="p-2 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                            <span className="text-xs font-bold text-white">{rightAthlete.firstName}'s History</span>
                            {histories.rightCollege.length > 0 && (
                                <span className="text-[9px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded-full font-bold">
                                    {histories.rightCollege.length} College Seasons
                                </span>
                            )}
                        </div>
                        <div className="p-2 space-y-1 max-h-48 overflow-y-auto">
                            {histories.rightCollege.map((h, i) => (
                                <div key={`c-${i}`} className="flex items-center justify-between text-[10px] py-1.5 border-b border-slate-800/50 bg-amber-500/5 rounded px-1.5">
                                    <span className="text-amber-400 font-mono">{h.season}</span>
                                    <span className="text-slate-500 truncate max-w-24">{h.team}</span>
                                    <span className="text-white font-bold">{h.games}G / {h.goals}⚽ / {h.assists}🅰️</span>
                                </div>
                            ))}
                            {histories.right.map((h, i) => (
                                <div key={i} className="flex items-center justify-between text-[10px] py-1.5 border-b border-slate-800/50 last:border-0">
                                    <span className="text-slate-400 font-mono">{h.season}</span>
                                    <span className="text-slate-500 truncate max-w-24">{h.team}</span>
                                    <span className="text-white font-bold">{h.games}G / {h.goals}⚽ / {h.assists}🅰️</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        )}
    </div>
);
