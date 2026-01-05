/**
 * ComparisonView - Future-Casting Engine
 *
 * Compare prospects with placed alumni to project outcomes.
 * Orchestrates the comparison workflow with extracted components.
 */

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Athlete, SeasonStat } from './types';
import { Sparkles, Mail, History, ChevronDown, ChevronUp, Bot, Loader2 } from 'lucide-react';
import { findBestHistoricMatch, calculateProjection, calculateSimilarity, calculateSimilarityBreakdown, getLeagueMultiplier } from './scoringEngine';
import { SeasonRow, HeaderRow, calculateSeasonImpact } from './SeasonRow';
import { generateComparisonSummary, generateLegacyPitch } from './geminiService';
import html2canvas from 'html2canvas';
import {
    FormRow,
    PitchDrawer,
    FormGuide,
    ProjectionCard,
    MatchInsightCard,
    ToneType,
    CopyStateType,
    FormGuideData,
} from './comparison-view';
import { FaceOffCard } from './future-casting';

interface ComparisonViewProps {
    athletes: Athlete[];
    initialSelection?: { prospectId: string; matchId: string } | null;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({ athletes, initialSelection }) => {
    const [leftId, setLeftId] = useState<string>(
        initialSelection?.prospectId || (athletes.length > 0 ? athletes[0].id : '')
    );
    const [rightId, setRightId] = useState<string>(initialSelection?.matchId || '');
    const [manualOverride, setManualOverride] = useState(!!initialSelection?.matchId);

    // Handle external navigation from "View Comp" button
    useEffect(() => {
        if (initialSelection?.prospectId && initialSelection?.matchId) {
            setLeftId(initialSelection.prospectId);
            setRightId(initialSelection.matchId);
            setManualOverride(true);
        }
    }, [initialSelection?.prospectId, initialSelection?.matchId]);

    // UI State
    const [showHistory, setShowHistory] = useState(false);

    // Pitch State
    const [showPitchDrawer, setShowPitchDrawer] = useState(false);
    const [activeTone, setActiveTone] = useState<ToneType>('Legacy');
    const [pitchText, setPitchText] = useState('');
    const [copyState, setCopyState] = useState<CopyStateType>('idle');

    // AI State
    const [aiSummary, setAiSummary] = useState<string | null>(null);
    const [isGeneratingAI, setIsGeneratingAI] = useState(false);
    const [aiError, setAiError] = useState<string | null>(null);

    const leftAthlete = athletes.find((a) => a.id === leftId);
    const rightAthlete = athletes.find((a) => a.id === rightId);

    // 1. AUTO-MATCH ENGINE
    useEffect(() => {
        if (leftAthlete && !manualOverride) {
            const bestMatch = findBestHistoricMatch(leftAthlete, athletes);
            if (bestMatch) {
                setRightId(bestMatch.id);
            }
        }
    }, [leftId, manualOverride, athletes]);

    // 1b. AI COMPARISON SUMMARY GENERATOR
    const generateAISummary = useCallback(async () => {
        if (!leftAthlete || !rightAthlete) return;

        setIsGeneratingAI(true);
        setAiError(null);

        try {
            const summary = await generateComparisonSummary(leftAthlete, rightAthlete);
            setAiSummary(summary);
        } catch (error) {
            console.error('AI Summary Error:', error);
            setAiError('Failed to generate AI summary');
            setAiSummary(null);
        } finally {
            setIsGeneratingAI(false);
        }
    }, [leftAthlete, rightAthlete]);

    // Trigger AI summary when athletes change
    useEffect(() => {
        if (leftAthlete && rightAthlete) {
            setAiSummary(null); // Clear previous summary
            generateAISummary();
        }
    }, [leftId, rightId]);

    // 2. SIMILARITY SCORE
    const similarityScore = useMemo(() => {
        if (!leftAthlete || !rightAthlete) return 0;
        return calculateSimilarity(leftAthlete, rightAthlete);
    }, [leftAthlete, rightAthlete]);

    // 2b. MATCH BREAKDOWN (explains WHY they match)
    const matchBreakdown = useMemo(() => {
        if (!leftAthlete || !rightAthlete) return null;
        return calculateSimilarityBreakdown(leftAthlete, rightAthlete);
    }, [leftAthlete, rightAthlete]);

    // 3. PROJECTION DATA
    const projection = useMemo(() => {
        if (!leftAthlete || !rightAthlete) return null;
        return calculateProjection(leftAthlete, rightAthlete);
    }, [leftAthlete, rightAthlete]);

    // 4. HISTORY FILTER (Pre-College + College for both sides)
    const histories = useMemo(() => {
        if (!leftAthlete || !rightAthlete) return null;
        return {
            left: leftAthlete.history.filter((h) => h.type !== 'college'),
            leftCollege: leftAthlete.history.filter((h) => h.type === 'college'),
            right: rightAthlete.history.filter((h) => h.type !== 'college'),
            rightCollege: rightAthlete.history.filter((h) => h.type === 'college'),
        };
    }, [leftAthlete, rightAthlete]);

    // 5. 3-YEAR FORM GUIDE ENGINE
    const formGuide = useMemo((): FormGuideData | null => {
        if (!leftAthlete || !rightAthlete) return null;

        const getWindow = (history: SeasonStat[], isAlumni: boolean) => {
            const sorted = [...history].sort((a, b) => {
                const getYear = (s: string) => parseInt(s.replace(/^\D+/g, '')) || 0;
                return getYear(a.season) - getYear(b.season);
            });

            if (isAlumni) {
                const collegeIdx = sorted.findIndex((h) => h.type === 'college');
                if (collegeIdx === -1) return sorted.slice(-3);
                return sorted.slice(Math.max(0, collegeIdx - 3), collegeIdx);
            }
            return sorted.slice(-3);
        };

        const leftWindow = getWindow(leftAthlete.history, false);
        const rightWindow = getWindow(rightAthlete.history, true);

        const getAvgMult = (window: SeasonStat[]) => {
            if (!window.length) return 0;
            const sum = window.reduce((acc, s) => acc + getLeagueMultiplier(s.league), 0);
            return sum / window.length;
        };

        const leftMult = getAvgMult(leftWindow);
        const rightMult = getAvgMult(rightWindow);

        const getTrend = (window: SeasonStat[], pos: string): 'up' | 'down' | 'flat' => {
            if (window.length < 2) return 'flat';
            const first = calculateSeasonImpact(window[0], pos.includes('GK'));
            const last = calculateSeasonImpact(window[window.length - 1], pos.includes('GK'));
            if (last - first > 0.5) return 'up';
            if (first - last > 0.5) return 'down';
            return 'flat';
        };

        return {
            left: leftWindow,
            right: rightWindow,
            leftTrend: getTrend(leftWindow, leftAthlete.position.primary),
            rightTrend: getTrend(rightWindow, rightAthlete.position.primary),
            leftMult,
            rightMult,
            sosDiff: leftMult - rightMult,
        };
    }, [leftAthlete, rightAthlete]);

    // 6. STAT AGGREGATION
    const calcAggregates = (hist: SeasonStat[]) => {
        const games = hist.reduce((a, b) => a + b.games, 0);
        const starts = hist.reduce((a, b) => a + b.starts, 0);
        const minutes = hist.reduce((a, b) => a + b.minutes, 0);
        const goals = hist.reduce((a, b) => a + b.goals, 0);
        const assists = hist.reduce((a, b) => a + b.assists, 0);
        const cleanSheets = hist.reduce((a, b) => a + (b.cleanSheets || 0), 0);
        const conceded = hist.reduce((a, b) => a + (b.goalsConceded || 0), 0);
        const gaPer90 = minutes > 0 ? ((goals + assists) / (minutes / 90)).toFixed(2) : '0.00';
        const csPer90 = minutes > 0 ? (cleanSheets / (minutes / 90)).toFixed(2) : '0.00';
        return { games, starts, minutes, goals, assists, cleanSheets, conceded, gaPer90, csPer90 };
    };

    const preCollegeAggs = useMemo(() => {
        if (!histories) return null;
        return {
            left: calcAggregates(histories.left),
            right: calcAggregates(histories.right),
        };
    }, [histories]);

    const collegeAggs = useMemo(() => {
        if (!histories) return { left: null, right: null };
        return {
            left: histories.leftCollege?.length > 0 ? calcAggregates(histories.leftCollege) : null,
            right: histories.rightCollege?.length > 0 ? calcAggregates(histories.rightCollege) : null,
        };
    }, [histories]);

    // 7. CHART DATA GENERATOR
    const chartData = useMemo(() => {
        if (!histories || !projection || !rightAthlete?.collegeCareer) return [];
        const data: { name: string; alumni: number; prospect: number | null }[] = [];

        rightAthlete.collegeCareer.progression.forEach((p, i) => {
            data.push({
                name: p.year,
                alumni: p.minutes,
                prospect: i === 0 ? projection.minutes : null,
            });
        });
        return data;
    }, [histories, projection, rightAthlete]);

    // 8. PITCH GENERATOR (AI-Powered for Legacy tone)
    const [isGeneratingPitch, setIsGeneratingPitch] = useState(false);

    useEffect(() => {
        if (!leftAthlete || !rightAthlete || !showPitchDrawer) return;

        const match = similarityScore;
        const pos = leftAthlete.position.primary;
        const sosDiff = formGuide ? formGuide.sosDiff : 0;

        const generatePitch = async () => {
            if (activeTone === 'Legacy') {
                // Use AI-powered legacy pitch generation
                setIsGeneratingPitch(true);
                setPitchText('Generating AI pitch...');
                try {
                    const aiPitch = await generateLegacyPitch(leftAthlete, rightAthlete);
                    if (aiPitch) {
                        setPitchText(aiPitch);
                    } else {
                        // Fallback to template if AI fails
                        setPitchText(`Subject: The next ${rightAthlete.lastName}? (${leftAthlete.cohort} ${pos})

Hi Coach,

I have a ${leftAthlete.cohort} ${pos}, ${leftAthlete.fullName}, who is tracking at a ${match}% statistical match to ${rightAthlete.fullName} (Placed at ${rightAthlete.commitment?.university}).

Based on the data, he projects as a "${projection?.trajectory}" level recruit for your program.

Best,
[Your Name]`);
                    }
                } catch (error) {
                    console.error('AI Pitch Error:', error);
                    setPitchText('Error generating AI pitch. Please try again.');
                } finally {
                    setIsGeneratingPitch(false);
                }
            } else if (activeTone === 'Upgrade') {
                setPitchText(`Subject: Upgrade on the ${rightAthlete.lastName} profile?

Coach - take a look at ${leftAthlete.fullName}.

We ran the numbers: He is a ${match}% match to ${rightAthlete.fullName}, but he is proving it at a ${sosDiff > 0.5 ? 'significantly higher' : 'similar'} level (${sosDiff > 0 ? '+' : ''}${sosDiff.toFixed(1)}x Strength of Schedule).

He is "College Ready" right now.

Projected Impact: ${projection?.minutes}' Freshman Minutes.

Profile: ${leftAthlete.links.profile || 'Link'}
`);
            } else {
                // SMS tone - quick format
                setPitchText(`${leftAthlete.cohort} ${pos} Alert: ${leftAthlete.lastName}
${match}% Match to ${rightAthlete.fullName} (${rightAthlete.commitment?.university})
Strength of Schedule: ${sosDiff > 0 ? '+' : ''}${sosDiff.toFixed(1)}x vs Alumni
Projected: ${projection?.trajectory}
Profile: ${leftAthlete.links.profile || 'Link'}`);
            }
        };

        generatePitch();
    }, [activeTone, showPitchDrawer, leftAthlete, rightAthlete, similarityScore, projection, formGuide]);

    const handleCopyText = () => {
        navigator.clipboard.writeText(pitchText);
        setCopyState('text');
        setTimeout(() => setCopyState('idle'), 2000);
    };

    const handleCopyImage = async () => {
        const element = document.getElementById('comparison-capture-area');
        if (!element) return;
        try {
            const canvas = await html2canvas(element, {
                backgroundColor: '#0f172a',
                scale: 2,
            });
            canvas.toBlob((blob) => {
                if (blob) {
                    const item = new ClipboardItem({ 'image/png': blob });
                    navigator.clipboard.write([item]);
                    setCopyState('image');
                    setTimeout(() => setCopyState('idle'), 2000);
                }
            });
        } catch (err) {
            console.error('Failed to copy image', err);
        }
    };

    if (!leftAthlete) {
        return <div className="p-10 text-center text-slate-500">Select a prospect to begin.</div>;
    }

    const isGK = ['GK', 'Goalkeeper'].some((p) => leftAthlete.position.primary.includes(p));

    return (
        <div className="flex flex-col h-full bg-slate-950 overflow-y-auto custom-scrollbar relative">
            {/* HEADER */}
            <div className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 px-6 py-3 shadow-lg flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <Sparkles className="text-indigo-500" size={18} />
                    <h2 className="text-lg font-bold text-white">Future-Casting Engine</h2>
                </div>

                <div className="flex items-center gap-4">
                    <div className="flex items-center bg-slate-900 rounded-lg p-1 border border-slate-800">
                        <select
                            value={leftId}
                            onChange={(e) => setLeftId(e.target.value)}
                            className="bg-transparent text-white text-xs font-bold px-2 py-1 outline-none w-32 truncate"
                        >
                            {athletes.map((a) => (
                                <option key={a.id} value={a.id}>
                                    {a.fullName}
                                </option>
                            ))}
                        </select>
                        <span className="text-slate-600 px-1">vs</span>
                        <select
                            value={rightId}
                            onChange={(e) => {
                                setRightId(e.target.value);
                                setManualOverride(true);
                            }}
                            className="bg-transparent text-amber-400 text-xs font-bold px-2 py-1 outline-none w-48 truncate"
                        >
                            <option value="" disabled>
                                Select Match...
                            </option>
                            {athletes
                                .filter((a) => a.status === 'Placed' || a.cohort === 'Historic')
                                .map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.fullName}
                                    </option>
                                ))}
                        </select>
                    </div>

                    {rightAthlete && (
                        <button
                            onClick={() => setShowPitchDrawer(!showPitchDrawer)}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                showPitchDrawer
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
                            }`}
                        >
                            {showPitchDrawer ? 'Close Pitch' : 'Draft Pitch'} <Mail size={14} />
                        </button>
                    )}
                </div>
            </div>

            {rightAthlete && (
                <div className="flex flex-1 overflow-hidden relative">
                    {/* MAIN CONTENT AREA */}
                    <div
                        id="comparison-capture-area"
                        className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6 bg-slate-950"
                    >
                        {/* FACE-OFF CARD */}
                        <FaceOffCard
                            leftAthlete={leftAthlete}
                            rightAthlete={rightAthlete}
                            similarityScore={similarityScore}
                        />

                        {/* MATCH INSIGHT - Why They Match */}
                        {matchBreakdown && (
                            <MatchInsightCard
                                prospect={leftAthlete}
                                alumni={rightAthlete}
                                breakdown={matchBreakdown}
                                similarityScore={similarityScore}
                            />
                        )}

                        {/* AI COMPARISON SUMMARY */}
                        <div className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/30 rounded-xl p-4">
                            <div className="flex items-center gap-2 mb-3">
                                <Bot className="text-indigo-400" size={18} />
                                <span className="font-bold text-white text-sm">AI Placement Insight</span>
                                {isGeneratingAI && (
                                    <Loader2 className="text-indigo-400 animate-spin ml-auto" size={16} />
                                )}
                            </div>
                            {isGeneratingAI ? (
                                <div className="text-slate-400 text-sm italic">
                                    Analyzing athlete profiles...
                                </div>
                            ) : aiError ? (
                                <div className="text-red-400 text-sm">
                                    {aiError}
                                    <button
                                        onClick={generateAISummary}
                                        className="ml-2 text-indigo-400 hover:text-indigo-300 underline"
                                    >
                                        Retry
                                    </button>
                                </div>
                            ) : aiSummary ? (
                                <p className="text-slate-300 text-sm leading-relaxed">
                                    {aiSummary.replace(/<\/?strong>/g, '')}
                                </p>
                            ) : (
                                <div className="text-slate-500 text-sm italic">
                                    No AI summary available
                                </div>
                            )}
                        </div>

                        {/* FORM GUIDE */}
                        {formGuide && (
                            <FormGuide
                                formGuide={formGuide}
                                leftPosition={leftAthlete.position.primary}
                                rightPosition={rightAthlete.position.primary}
                            />
                        )}

                        {/* PROJECTION CARD */}
                        {projection && preCollegeAggs && (
                            <ProjectionCard
                                projection={projection}
                                chartData={chartData}
                                leftStats={collegeAggs?.left || preCollegeAggs.left}
                                rightStats={collegeAggs?.right || preCollegeAggs.right}
                                leftFirstName={leftAthlete.firstName}
                                conferenceLevel={rightAthlete.collegeCareer?.conferenceLevel}
                                isGK={isGK}
                            />
                        )}

                        {/* FULL SEASON HISTORY (Collapsible) */}
                        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                            <button
                                onClick={() => setShowHistory(!showHistory)}
                                className="w-full flex items-center justify-between p-4 bg-slate-900 hover:bg-slate-800 transition-colors"
                            >
                                <div className="flex items-center gap-2">
                                    <History className="text-slate-500" size={18} />
                                    <span className="font-bold text-slate-300 text-sm">Full Season History</span>
                                </div>
                                {showHistory ? (
                                    <ChevronUp size={16} className="text-slate-500" />
                                ) : (
                                    <ChevronDown size={16} className="text-slate-500" />
                                )}
                            </button>

                            {showHistory && histories && (
                                <div className="p-4 border-t border-slate-800 bg-slate-950/50 animate-in slide-in-from-top-2">
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-slate-800 rounded-xl border border-slate-800 overflow-hidden">
                                        {/* LEFT LIST */}
                                        <div className="bg-slate-900">
                                            <div className="p-3 bg-slate-950/50 border-b border-slate-800 flex justify-between items-center">
                                                <span className="font-bold text-white text-sm">{leftAthlete.firstName}</span>
                                            </div>
                                            <div className="divide-y divide-slate-800/50">
                                                <HeaderRow isGK={isGK} />
                                                {histories.leftCollege.length > 0 && (
                                                    <>
                                                        <div className="px-3 py-1.5 bg-amber-500/10 border-b border-amber-500/20">
                                                            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                                                                College Career
                                                            </span>
                                                        </div>
                                                        {histories.leftCollege.map((h, i) => (
                                                            <SeasonRow
                                                                key={`left-college-${i}`}
                                                                stat={h}
                                                                position={leftAthlete.position.primary}
                                                            />
                                                        ))}
                                                    </>
                                                )}
                                                {histories.left.length > 0 && (
                                                    <>
                                                        {histories.leftCollege.length > 0 && (
                                                            <div className="px-3 py-1.5 bg-slate-800/50 border-b border-slate-700">
                                                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                                                    Pre-College
                                                                </span>
                                                            </div>
                                                        )}
                                                        {histories.left.map((h, i) => (
                                                            <SeasonRow
                                                                key={`left-precollege-${i}`}
                                                                stat={h}
                                                                position={leftAthlete.position.primary}
                                                            />
                                                        ))}
                                                    </>
                                                )}
                                                {histories.left.length === 0 && histories.leftCollege.length === 0 && (
                                                    <div className="px-3 py-4 text-center text-slate-500 text-xs italic">
                                                        No season data available
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* RIGHT LIST */}
                                        <div className="bg-slate-900">
                                            <div className="p-3 bg-slate-950/50 border-b border-slate-800 flex justify-between items-center">
                                                <span className="font-bold text-white text-sm">{rightAthlete.firstName}</span>
                                            </div>
                                            <div className="divide-y divide-slate-800/50">
                                                <HeaderRow isGK={isGK} />
                                                {histories.rightCollege.length > 0 && (
                                                    <>
                                                        <div className="px-3 py-1.5 bg-amber-500/10 border-b border-amber-500/20">
                                                            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                                                                College Career
                                                            </span>
                                                        </div>
                                                        {histories.rightCollege.map((h, i) => (
                                                            <SeasonRow
                                                                key={`college-${i}`}
                                                                stat={h}
                                                                position={rightAthlete.position.primary}
                                                            />
                                                        ))}
                                                    </>
                                                )}
                                                {histories.right.length > 0 && (
                                                    <>
                                                        <div className="px-3 py-1.5 bg-slate-800/50 border-b border-slate-700">
                                                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                                                Pre-College
                                                            </span>
                                                        </div>
                                                        {histories.right.map((h, i) => (
                                                            <SeasonRow
                                                                key={`precollege-${i}`}
                                                                stat={h}
                                                                position={rightAthlete.position.primary}
                                                            />
                                                        ))}
                                                    </>
                                                )}
                                                {histories.right.length === 0 && histories.rightCollege.length === 0 && (
                                                    <div className="px-3 py-4 text-center text-slate-500 text-xs italic">
                                                        No season data available
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* PITCH DRAWER */}
                    <PitchDrawer
                        isOpen={showPitchDrawer}
                        onClose={() => setShowPitchDrawer(false)}
                        pitchText={pitchText}
                        activeTone={activeTone}
                        onToneChange={setActiveTone}
                        copyState={copyState}
                        onCopyText={handleCopyText}
                        onCopyImage={handleCopyImage}
                    />
                </div>
            )}
        </div>
    );
};
