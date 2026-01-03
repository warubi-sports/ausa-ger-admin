/**
 * FutureCastingEngine - Athlete comparison and projection tool
 *
 * Orchestrates comparison between a prospect and alumni match.
 * All sub-components and state logic extracted to future-casting/ folder.
 */

import React from 'react';
import { Athlete } from './types';
import { Sparkles, Mail, Target } from 'lucide-react';

// Extracted components and state
import {
    useFutureCastingState,
    FaceOffCard,
    FormGuideSection,
    ProjectionSection,
    HistorySection
} from './future-casting';

interface FutureCastingEngineProps {
    athletes: Athlete[];
}

export const FutureCastingEngine: React.FC<FutureCastingEngineProps> = ({ athletes }) => {
    const state = useFutureCastingState({ athletes });

    if (!state.leftAthlete) {
        return (
            <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                    <Sparkles className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-500">Select a prospect to begin</p>
                </div>
            </div>
        );
    }

    const { leftAthlete, rightAthlete } = state;

    return (
        <div className="flex flex-col h-full bg-slate-950 overflow-hidden">
            {/* Header */}
            <Header
                leftId={state.leftId}
                rightId={state.rightId}
                athletes={athletes}
                onLeftChange={state.handleLeftChange}
                onRightChange={state.handleRightChange}
                showPitchDrawer={state.showPitchDrawer}
                onTogglePitchDrawer={() => state.setShowPitchDrawer(!state.showPitchDrawer)}
                hasRightAthlete={!!rightAthlete}
            />

            {rightAthlete ? (
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    <div className="max-w-5xl mx-auto p-4 space-y-4">
                        <FaceOffCard
                            leftAthlete={leftAthlete}
                            rightAthlete={rightAthlete}
                            similarityScore={state.similarityScore}
                        />

                        {state.formGuide && (
                            <FormGuideSection
                                formGuide={state.formGuide}
                                leftAthlete={leftAthlete}
                                rightAthlete={rightAthlete}
                            />
                        )}

                        {state.projection && (
                            <ProjectionSection
                                projection={state.projection}
                                leftAthlete={leftAthlete}
                                rightAthlete={rightAthlete}
                                chartData={state.chartData}
                                preCollegeAggs={state.preCollegeAggs}
                                collegeAggs={state.collegeAggs}
                                isGK={state.isGK}
                            />
                        )}

                        {state.histories && (
                            <HistorySection
                                showHistory={state.showHistory}
                                setShowHistory={state.setShowHistory}
                                histories={state.histories}
                                leftAthlete={leftAthlete}
                                rightAthlete={rightAthlete}
                            />
                        )}
                    </div>
                </div>
            ) : (
                <div className="flex-1 flex items-center justify-center">
                    <div className="text-center">
                        <Target className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                        <h3 className="text-xl font-bold text-slate-500 mb-2">No Match Found</h3>
                        <p className="text-slate-600 text-sm">Select an alumni to compare against</p>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- Header Component ---

interface HeaderProps {
    leftId: string;
    rightId: string;
    athletes: Athlete[];
    onLeftChange: (id: string) => void;
    onRightChange: (id: string) => void;
    showPitchDrawer: boolean;
    onTogglePitchDrawer: () => void;
    hasRightAthlete: boolean;
}

const Header: React.FC<HeaderProps> = ({
    leftId,
    rightId,
    athletes,
    onLeftChange,
    onRightChange,
    showPitchDrawer,
    onTogglePitchDrawer,
    hasRightAthlete
}) => (
    <header className="shrink-0 bg-slate-900/80 backdrop-blur-xl border-b border-slate-800 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
                <h1 className="text-sm font-bold text-white">Future-Casting Engine</h1>
                <p className="text-[10px] text-slate-500">Compare prospects against placed alumni</p>
            </div>
        </div>

        <div className="flex items-center gap-3">
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700">
                <select
                    value={leftId}
                    onChange={(e) => onLeftChange(e.target.value)}
                    className="bg-transparent text-white text-xs font-medium px-2 py-1.5 outline-none cursor-pointer"
                >
                    {athletes.filter(a => a.cohort !== 'Historic').map(a => (
                        <option key={a.id} value={a.id}>{a.fullName}</option>
                    ))}
                </select>
                <span className="text-slate-600 px-1.5 text-xs">vs</span>
                <select
                    value={rightId}
                    onChange={(e) => onRightChange(e.target.value)}
                    className="bg-transparent text-amber-400 text-xs font-medium px-2 py-1.5 outline-none cursor-pointer"
                >
                    <option value="" disabled>Select Match...</option>
                    {athletes.filter(a => a.status === 'Placed' || a.cohort === 'Historic').map(a => (
                        <option key={a.id} value={a.id}>{a.fullName}</option>
                    ))}
                </select>
            </div>

            {hasRightAthlete && (
                <button
                    onClick={onTogglePitchDrawer}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        showPitchDrawer
                            ? 'bg-teal-500 text-white shadow-[0_0_15px_rgba(20,184,166,0.3)]'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                    }`}
                >
                    <Mail size={14} /> Draft Pitch
                </button>
            )}
        </div>
    </header>
);

export default FutureCastingEngine;
