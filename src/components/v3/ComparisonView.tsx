
import React, { useState, useMemo, useEffect } from 'react';
import { Athlete, SeasonStat } from './types';
import { ResponsiveContainer, AreaChart, Area, XAxis, Tooltip, CartesianGrid } from 'recharts';
import { Trophy, ArrowRight, TrendingUp, History, User, Crown, Shield, MessageSquare, Mail, Copy, Image as ImageIcon, X, Check, ChevronDown, ChevronUp, ArrowUpRight, ArrowDownRight, Minus, Sparkles, Scale } from 'lucide-react';
import { findBestHistoricMatch, calculateProjection, calculateSimilarity, getLeagueMultiplier } from './scoringEngine';
import { SeasonRow, HeaderRow, getCategoryInfo, calculateSeasonImpact, getTierLabel } from './SeasonRow';
import html2canvas from 'html2canvas';

interface ComparisonViewProps {
    athletes: Athlete[];
}

// --- SUB-COMPONENT: 3-YEAR FORM ROW (WEIGHTED & INTUITIVE) ---
const FormRow = ({ stat, comparisonStat, position }: { stat: SeasonStat, comparisonStat?: SeasonStat, position: string }) => {
    const isGK = position.includes('GK');
    const rating = calculateSeasonImpact(stat, isGK);
    const multiplier = getLeagueMultiplier(stat.league);
    const label = getTierLabel(stat.league);
    
    // Quality Color Logic
    let barColor = 'bg-slate-600';
    let badgeStyle = 'border-slate-700 bg-slate-800 text-slate-500';

    if (label === 'ELITE') {
        barColor = 'bg-gradient-to-r from-purple-500 to-amber-500'; // Elite/Gold
        badgeStyle = 'border-purple-500/30 bg-purple-500/10 text-purple-400 shadow-[0_0_10px_rgba(168,85,247,0.2)]';
    } else if (label === 'HIGH') {
        barColor = 'bg-indigo-500';
        badgeStyle = 'border-indigo-500/30 bg-indigo-500/10 text-indigo-400';
    } else if (label === 'MID') {
        barColor = 'bg-blue-500';
        badgeStyle = 'border-blue-500/30 bg-blue-500/10 text-blue-400';
    }

    // Level Gap Logic (Relative to the comparison stat if provided)
    let gapElement = null;
    if (comparisonStat) {
            const compMult = getLeagueMultiplier(comparisonStat.league);
            const diff = multiplier - compMult;
            
            // Significant difference threshold
            if (Math.abs(diff) >= 0.5) {
                const isHigher = diff > 0;
                const levels = Math.round(Math.abs(diff) / 0.5); // Roughly 0.5 per "Level"
                if (levels > 0) {
                    gapElement = (
                        <div className={`ml-auto flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider ${isHigher ? 'text-emerald-400' : 'text-slate-500'}`}>
                            {isHigher ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                            {isHigher ? 'Higher Level' : 'Lower Level'}
                            <span className="opacity-50">({diff > 0 ? '+' : ''}{diff.toFixed(1)}x)</span>
                        </div>
                    );
                }
            } else if (Math.abs(diff) < 0.2) {
                // Equal
                gapElement = (
                <div className="ml-auto text-[9px] font-bold text-slate-600 flex items-center gap-1">
                    <Minus size={10} /> Same Level
                </div>
                )
            }
    }

    return (
        <div className="flex items-center gap-2 py-2 group">
            <div className="w-10 text-[10px] font-mono text-slate-500 group-hover:text-white transition-colors">{stat.season}</div>
            
            {/* Semantic Label */}
            <div 
                className={`px-1.5 py-0.5 rounded-[3px] text-[8px] font-bold w-12 text-center truncate border ${badgeStyle} cursor-help transition-all group-hover:scale-105`}
                title={`${stat.league} (Multiplier: ${multiplier}x)`}
            >
                {label}
            </div>
            
            {/* Visual Minutes Bar with Weighted Color */}
            <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden mx-1 relative">
                <div className={`h-full ${barColor}`} style={{ width: `${Math.min(100, (stat.minutes / 2000) * 100)}%` }}></div>
            </div>

            {/* Level Gap Indicator (Only show if comparisonStat exists, typically for Left side) */}
            {gapElement && (
                <div className="w-28 flex justify-end">
                    {gapElement}
                </div>
            )}
            
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold bg-slate-800 text-slate-400 group-hover:text-white transition-colors`}>
                {rating}
            </div>
        </div>
    )
};

const TrendArrow = ({ trend }: { trend: 'up' | 'down' | 'flat' }) => {
    if (trend === 'up') return <div className="flex items-center gap-1 text-emerald-400 text-[10px] font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider"><ArrowUpRight size={12}/> Trending Up</div>;
    if (trend === 'down') return <div className="flex items-center gap-1 text-red-400 text-[10px] font-bold bg-red-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider"><ArrowDownRight size={12}/> Cooling Off</div>;
    return <div className="flex items-center gap-1 text-slate-400 text-[10px] font-bold bg-slate-800 px-2 py-0.5 rounded-full uppercase tracking-wider"><Minus size={12}/> Consistent</div>;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({ athletes }) => {
    const [leftId, setLeftId] = useState<string>(athletes.length > 0 ? athletes[0].id : '');
    const [rightId, setRightId] = useState<string>('');
    const [manualOverride, setManualOverride] = useState(false);
    
    // UI State
    const [showHistory, setShowHistory] = useState(false);

    // Pitch State
    const [showPitchDrawer, setShowPitchDrawer] = useState(false);
    const [activeTone, setActiveTone] = useState<'Legacy' | 'Upgrade' | 'SMS'>('Legacy');
    const [pitchText, setPitchText] = useState('');
    const [copyState, setCopyState] = useState<'idle' | 'text' | 'image'>('idle');

    const leftAthlete = athletes.find(a => a.id === leftId);
    const rightAthlete = athletes.find(a => a.id === rightId);

    // 1. AUTO-MATCH ENGINE
    useEffect(() => {
        if (leftAthlete && !manualOverride) {
            const bestMatch = findBestHistoricMatch(leftAthlete, athletes);
            if (bestMatch) {
                setRightId(bestMatch.id);
            }
        }
    }, [leftId, manualOverride, athletes]);

    // 2. SIMILARITY SCORE
    const similarityScore = useMemo(() => {
        if (!leftAthlete || !rightAthlete) return 0;
        return calculateSimilarity(leftAthlete, rightAthlete);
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
            left: leftAthlete.history.filter(h => h.type !== 'college'),
            leftCollege: leftAthlete.history.filter(h => h.type === 'college'),
            right: rightAthlete.history.filter(h => h.type !== 'college'),
            rightCollege: rightAthlete.history.filter(h => h.type === 'college')
        };
    }, [leftAthlete, rightAthlete]);

    // 5. 3-YEAR FORM GUIDE ENGINE (WITH WEIGHTED QUALITY)
    const formGuide = useMemo(() => {
        if (!leftAthlete || !rightAthlete) return null;

        const getWindow = (history: SeasonStat[], isAlumni: boolean) => {
            // Sort Chronologically first (Oldest -> Newest)
            const sorted = [...history].sort((a, b) => {
                const getYear = (s: string) => parseInt(s.replace(/^\D+/g, '')) || 0; 
                return getYear(a.season) - getYear(b.season);
            });

            if (isAlumni) {
                // Find the moment they went to college
                const collegeIdx = sorted.findIndex(h => h.type === 'college');
                if (collegeIdx === -1) return sorted.slice(-3); 
                return sorted.slice(Math.max(0, collegeIdx - 3), collegeIdx);
            } else {
                return sorted.slice(-3);
            }
        };

        const leftWindow = getWindow(leftAthlete.history, false);
        const rightWindow = getWindow(rightAthlete.history, true);

        // Calculate Average Multiplier for Strength of Schedule
        const getAvgMult = (window: SeasonStat[]) => {
            if (!window.length) return 0;
            const sum = window.reduce((acc, s) => acc + getLeagueMultiplier(s.league), 0);
            return sum / window.length;
        };
        
        const leftMult = getAvgMult(leftWindow);
        const rightMult = getAvgMult(rightWindow);

        const getTrend = (window: SeasonStat[], pos: string) => {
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
            sosDiff: leftMult - rightMult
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
            right: calcAggregates(histories.right)
        };
    }, [histories]);

    // Aggregate college stats for both sides
    const collegeAggs = useMemo(() => {
        if (!histories) return { left: null, right: null };
        return {
            left: histories.leftCollege?.length > 0 ? calcAggregates(histories.leftCollege) : null,
            right: histories.rightCollege?.length > 0 ? calcAggregates(histories.rightCollege) : null
        };
    }, [histories]);

    // --- PITCH GENERATOR LOGIC ---
    useEffect(() => {
        if (!leftAthlete || !rightAthlete || !showPitchDrawer) return;
        
        const match = similarityScore;
        const pos = leftAthlete.position.primary;
        const diffHeight = leftAthlete.heightCm - rightAthlete.heightCm;
        const betterHeight = diffHeight > 0;
        const betterGPA = leftAthlete.academic.gpa > rightAthlete.academic.gpa;
        const sosDiff = formGuide ? formGuide.sosDiff : 0;
        
        let text = "";

        if (activeTone === 'Legacy') {
            text = `Subject: The next ${rightAthlete.lastName}? (${leftAthlete.cohort} ${pos})

Hi Coach,

I have a ${leftAthlete.cohort} ${pos}, ${leftAthlete.fullName}, who is tracking at a ${match}% statistical match to ${rightAthlete.fullName} (Placed at ${rightAthlete.commitment?.university}).

Actually, ${leftAthlete.firstName} matches ${rightAthlete.firstName}'s profile closely but ${betterHeight ? `is ${diffHeight}cm taller` : betterGPA ? `has a higher GPA (${leftAthlete.academic.gpa})` : 'tests better physically'}. 

Based on the data, he projects as a "${projection?.trajectory}" level recruit for your program.

Attached is the direct side-by-side comparison.

Best,
[Your Name]`;
        } else if (activeTone === 'Upgrade') {
            text = `Subject: Upgrade on the ${rightAthlete.lastName} profile?

Coach - take a look at ${leftAthlete.fullName}. 

We ran the numbers: He is a ${match}% match to ${rightAthlete.fullName}, but he is proving it at a ${sosDiff > 0.5 ? 'significantly higher' : 'similar'} level (${sosDiff > 0 ? '+' : ''}${sosDiff.toFixed(1)}x Strength of Schedule).

He is "College Ready" right now.

Projected Impact: ${projection?.minutes}' Freshman Minutes.

Profile: ${leftAthlete.links.profile || 'Link'}
`;
        } else {
             text = `🚀 ${leftAthlete.cohort} ${pos} Alert: ${leftAthlete.lastName}
📊 ${match}% Match to ${rightAthlete.fullName} (${rightAthlete.commitment?.university})
🔥 Strength of Schedule: ${sosDiff > 0 ? '+' : ''}${sosDiff.toFixed(1)}x vs Alumni
📈 Projected: ${projection?.trajectory}
🔗 ${leftAthlete.links.profile || 'Link'}`;
        }
        setPitchText(text);

    }, [activeTone, showPitchDrawer, leftAthlete, rightAthlete, similarityScore, projection, preCollegeAggs, formGuide]);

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
                scale: 2 // High res
            });
            canvas.toBlob(blob => {
                if(blob) {
                    const item = new ClipboardItem({ "image/png": blob });
                    navigator.clipboard.write([item]);
                    setCopyState('image');
                    setTimeout(() => setCopyState('idle'), 2000);
                }
            });
        } catch (err) {
            console.error("Failed to copy image", err);
        }
    }

    if (!leftAthlete) return <div className="p-10 text-center text-slate-500">Select a prospect to begin.</div>;

    // --- CLEANER TAPE ROW (CENTERED) WITH DELTA ---
    const CenteredTapeRow = ({ label, valA, valB, unit = '', inverse = false }: any) => {
        const numA = parseFloat(valA) || 0;
        const numB = parseFloat(valB) || 0;
        if (numA === 0 || numB === 0) return null;

        const diff = numA - numB;
        const isBetter = inverse ? diff < 0 : diff > 0;
        const isTie = diff === 0;
        
        const diffStr = diff > 0 ? `+${diff.toFixed(inverse ? 2 : 0)}` : diff.toFixed(inverse ? 2 : 0);
        const colorClass = isBetter ? 'text-emerald-400' : isTie ? 'text-slate-500' : 'text-red-400';

        return (
            <div className="flex items-center justify-between py-2.5 border-b border-slate-800/50 last:border-0 hover:bg-slate-800/20 px-4">
                 {/* PROSPECT SIDE (With Delta) */}
                 <div className="flex items-center gap-2 w-28 justify-end">
                    {!isTie && (
                        <span className={`text-[9px] font-bold ${colorClass} bg-slate-900/50 px-1.5 py-0.5 rounded border border-white/5`}>
                            {diffStr}
                        </span>
                    )}
                    <span className={`font-mono font-bold text-sm ${isBetter ? 'text-white' : 'text-slate-400'}`}>
                        {valA}{unit}
                    </span>
                 </div>

                 {/* LABEL */}
                 <div className="text-[9px] uppercase font-bold text-slate-500 w-24 text-center tracking-wider">
                    {label}
                 </div>

                 {/* ALUMNI SIDE (Benchmark) */}
                 <div className="flex items-center w-28 justify-start">
                    <span className="font-mono font-bold text-sm text-slate-500">
                        {valB}{unit}
                    </span>
                 </div>
            </div>
        );
    };

    // --- HELPER: STAT COMPARISON TABLE ---
    const StatComparisonTable = ({ leftStats, rightStats, isGK }: { leftStats: any, rightStats: any, isGK: boolean }) => {
        const Row = ({ label, keyName, inverse = false, highlight = false }: { label: string, keyName: string, inverse?: boolean, highlight?: boolean }) => {
            const valA = Number(leftStats[keyName]);
            const valB = Number(rightStats[keyName]);
            
            const diff = valA - valB;
            const winner = diff === 0 ? 'tie' : (inverse ? (diff < 0 ? 'left' : 'right') : (diff > 0 ? 'left' : 'right'));
            
            const diffDisplay = diff > 0 ? `+${diff}` : diff;
            const badgeColor = winner === 'left' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-red-400 bg-red-500/10 border-red-500/20';

            return (
                <div className={`grid grid-cols-3 py-2.5 border-b border-slate-800/50 last:border-0 items-center ${highlight ? 'bg-slate-800/30' : ''}`}>
                    {/* LEFT PLAYER */}
                    <div className="text-right px-4 font-mono font-bold flex items-center justify-end gap-2 text-white">
                         {winner === 'left' && (
                             <span className={`text-[9px] px-1.5 rounded border ${badgeColor}`}>
                                 {diffDisplay}
                             </span>
                         )}
                         {valA}
                    </div>
                    
                    {/* LABEL */}
                    <div className="text-center text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                        {label}
                    </div>
                    
                    {/* RIGHT PLAYER */}
                    <div className="text-left px-4 font-mono font-bold text-slate-500 flex items-center gap-2">
                        {valB}
                    </div>
                </div>
            );
        };

        return (
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-inner h-full">
                <div className="grid grid-cols-3 bg-slate-950/50 p-2 border-b border-slate-800 text-[10px] text-slate-500 uppercase font-bold tracking-widest text-center">
                    <div>You</div>
                    <div>Metric</div>
                    <div>Match</div>
                </div>
                <div className="divide-y divide-slate-800/30">
                    <Row label="Total Minutes" keyName="minutes" />
                    <Row label="Games Started" keyName="starts" />
                    {isGK ? (
                        <>
                            <Row label="Clean Sheets" keyName="cleanSheets" highlight/>
                            <Row label="Goals Conceded" keyName="conceded" inverse/>
                            <Row label="CS Per 90" keyName="csPer90" />
                        </>
                    ) : (
                        <>
                            <Row label="Total Goals" keyName="goals" highlight/>
                            <Row label="Total Assists" keyName="assists" highlight/>
                            <Row label="G/A Per 90" keyName="gaPer90" />
                        </>
                    )}
                </div>
            </div>
        );
    };

    // --- CHART DATA GENERATOR ---
    const chartData = useMemo(() => {
        if (!histories || !projection || !rightAthlete.collegeCareer) return [];
        // Combine Pre-College + College Timeline
        const data = [];
        
        // Add Alumni College Years
        rightAthlete.collegeCareer.progression.forEach((p, i) => {
            data.push({
                name: p.year,
                alumni: p.minutes,
                prospect: i === 0 ? projection.minutes : null // Only project year 1
            });
        });
        return data;
    }, [histories, projection, rightAthlete]);

    const isGK = ['GK', 'Goalkeeper'].some(p => leftAthlete.position.primary.includes(p));

    return (
        <div className="flex flex-col h-full bg-slate-950 overflow-y-auto custom-scrollbar relative">
            
            {/* 1. COMPACT HEADER */}
            <div className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 px-6 py-3 shadow-lg flex justify-between items-center">
                 <div className="flex items-center gap-2">
                     <Sparkles className="text-indigo-500" size={18} />
                     <h2 className="text-lg font-bold text-white">Future-Casting Engine</h2>
                 </div>
                 
                 <div className="flex items-center gap-4">
                     {/* Selectors Compact */}
                     <div className="flex items-center bg-slate-900 rounded-lg p-1 border border-slate-800">
                        <select 
                            value={leftId} 
                            onChange={(e) => setLeftId(e.target.value)}
                            className="bg-transparent text-white text-xs font-bold px-2 py-1 outline-none w-32 truncate"
                        >
                            {athletes.map(a => <option key={a.id} value={a.id}>{a.fullName}</option>)}
                        </select>
                        <span className="text-slate-600 px-1">vs</span>
                         <select 
                            value={rightId} 
                            onChange={(e) => { setRightId(e.target.value); setManualOverride(true); }}
                            className="bg-transparent text-amber-400 text-xs font-bold px-2 py-1 outline-none w-48 truncate"
                        >
                            <option value="" disabled>Select Match...</option>
                            {athletes.filter(a => a.status === 'Placed' || a.cohort === 'Historic').map(a => (
                                <option key={a.id} value={a.id}>{a.fullName}</option>
                            ))}
                        </select>
                     </div>

                     {rightAthlete && (
                        <button 
                            onClick={() => setShowPitchDrawer(!showPitchDrawer)}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${showPitchDrawer ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'}`}
                        >
                            {showPitchDrawer ? 'Close Pitch' : 'Draft Pitch'} <Mail size={14}/>
                        </button>
                    )}
                 </div>
            </div>

            {rightAthlete && (
                <div className="flex flex-1 overflow-hidden relative">
                    
                    {/* MAIN CONTENT AREA */}
                    <div id="comparison-capture-area" className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6 bg-slate-950">
                        
                        {/* 2. UNIFIED FACE-OFF CARD (Cleaner Layout) */}
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-xl">
                            {/* Background decoration */}
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-full bg-gradient-to-b from-slate-800 via-slate-700 to-slate-800 opacity-50"></div>
                            
                            <div className="grid grid-cols-[1fr_auto_1fr] gap-8 relative z-10">
                                {/* LEFT PLAYER */}
                                <div className="text-right flex flex-col items-end justify-center">
                                    <img src={leftAthlete.photoUrl} className="w-20 h-20 rounded-2xl object-cover border-2 border-slate-700 shadow-lg mb-3" />
                                    <h3 className="text-2xl font-bold text-white leading-tight">{leftAthlete.firstName}<br/><span className="text-slate-500">{leftAthlete.lastName}</span></h3>
                                    <div className="text-indigo-400 text-xs font-bold mt-1 uppercase tracking-wide">{leftAthlete.cohort} Prospect</div>
                                </div>

                                {/* CENTER STATS (Tale of the Tape) */}
                                <div className="w-80 flex flex-col justify-center">
                                     {/* Match Score */}
                                     <div className="text-center mb-6">
                                        <div className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400 tracking-tighter">
                                            {similarityScore}%
                                        </div>
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1 bg-slate-950/50 inline-block px-3 py-1 rounded-full border border-slate-800">Match Score</div>
                                     </div>

                                     {/* Clean Metrics List */}
                                     <div className="bg-slate-950/50 rounded-xl border border-slate-800/50 backdrop-blur-sm overflow-hidden">
                                        <CenteredTapeRow label="Height" valA={leftAthlete.heightCm} valB={rightAthlete.heightCm} unit="cm" />
                                        <CenteredTapeRow label="Weight" valA={leftAthlete.weightKg} valB={rightAthlete.weightKg} unit="kg" />
                                        <CenteredTapeRow label="Sprint 30m" valA={leftAthlete.sprint30m} valB={rightAthlete.sprint30m} unit="s" inverse={true} />
                                        <CenteredTapeRow label="GPA" valA={leftAthlete.academic.gpa.toFixed(1)} valB={rightAthlete.academic.gpa.toFixed(1)} />
                                     </div>
                                </div>

                                {/* RIGHT PLAYER */}
                                <div className="text-left flex flex-col items-start justify-center">
                                    <div className="relative">
                                        <img src={rightAthlete.photoUrl} className="w-20 h-20 rounded-2xl object-cover border-2 border-amber-500/50 shadow-lg mb-3" />
                                        <div className="absolute -top-2 -right-2 bg-amber-500 text-slate-900 p-1 rounded-full border-2 border-slate-900">
                                            <Crown size={12} fill="currentColor"/>
                                        </div>
                                    </div>
                                    <h3 className="text-2xl font-bold text-white leading-tight">{rightAthlete.firstName}<br/><span className="text-slate-500">{rightAthlete.lastName}</span></h3>
                                    <div className="text-amber-500 text-xs font-bold mt-1 uppercase tracking-wide">{rightAthlete.commitment?.university}</div>
                                </div>
                            </div>
                        </div>

                        {/* 3. THE 3-YEAR FORM GUIDE (NEW: WEIGHTED QUALITY) */}
                        {formGuide && (
                            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-4">
                                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                        <Shield size={14} className="text-slate-400"/> 
                                        3-Year Form Guide (The Window)
                                    </h4>
                                    
                                    {/* Overall Strength of Schedule Badge */}
                                    {Math.abs(formGuide.sosDiff) >= 0.2 && (
                                         <div className={`px-2 py-1 rounded-full border text-[10px] font-bold flex items-center gap-1.5 ${
                                             formGuide.sosDiff > 0 ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' : 'bg-slate-800 border-slate-700 text-slate-400'
                                         }`}>
                                             <Scale size={12} />
                                             <span className="uppercase">{formGuide.sosDiff > 0 ? 'Schedule: Tougher' : 'Schedule: Easier'}</span>
                                             <span>({formGuide.sosDiff > 0 ? '+' : ''}{formGuide.sosDiff.toFixed(1)}x)</span>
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
                                            <TrendArrow trend={formGuide.leftTrend as any} />
                                        </div>
                                        <div className="space-y-1">
                                            {formGuide.left.length > 0 ? (
                                                formGuide.left.map((s, i) => (
                                                    <FormRow 
                                                        key={i} 
                                                        stat={s} 
                                                        position={leftAthlete.position.primary} 
                                                        comparisonStat={formGuide.right[i]} // Compare vs Alumni for the same relative year
                                                    />
                                                ))
                                            ) : <div className="text-xs text-slate-500 italic py-2 text-center">No history logged</div>}
                                        </div>
                                    </div>

                                    {/* Right Side (Alumni) */}
                                    <div>
                                        <div className="flex justify-between items-center mb-2 px-1">
                                            <span className="text-[10px] text-amber-500/70 font-bold uppercase">Before College</span>
                                            <TrendArrow trend={formGuide.rightTrend as any} />
                                        </div>
                                        <div className="space-y-1">
                                            {formGuide.right.length > 0 ? (
                                                formGuide.right.map((s, i) => (
                                                    <FormRow 
                                                        key={i} 
                                                        stat={s} 
                                                        position={rightAthlete.position.primary}
                                                        // No comparisonStat for Alumni (they are the benchmark)
                                                    />
                                                ))
                                            ) : <div className="text-xs text-slate-500 italic py-2 text-center">No history logged</div>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 4. PROJECTION (The Hero Content) */}
                        {projection && (
                             <div className="grid grid-cols-3 gap-6">
                                 {/* CHART & CONTEXT */}
                                 <div className="col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
                                     <div className="flex justify-between items-start mb-6">
                                         <div>
                                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                                <TrendingUp className="text-emerald-400" size={20} /> Projected Trajectory
                                            </h3>
                                            <p className="text-slate-400 text-sm mt-1">
                                                Based on a {projection.probability}% statistical match, {leftAthlete.firstName} projects as a <strong>{projection.trajectory}</strong> at the {rightAthlete.collegeCareer?.conferenceLevel} level.
                                            </p>
                                         </div>
                                         <div className="text-right">
                                             <div className="text-3xl font-mono font-bold text-emerald-400">{projection.minutes}'</div>
                                             <div className="text-[10px] uppercase font-bold text-slate-500">Proj. Freshman Mins</div>
                                         </div>
                                     </div>

                                     <div className="h-48 w-full bg-slate-950/30 rounded-xl border border-slate-800/50 p-2">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={chartData}>
                                                <defs>
                                                    <linearGradient id="colorAlumni" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                                                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                                                <XAxis dataKey="name" tick={{fill:'#64748b', fontSize:10}} axisLine={false} tickLine={false} />
                                                <Tooltip contentStyle={{backgroundColor: '#0f172a', border: '1px solid #334155', fontSize:'12px', color:'#fff'}} />
                                                <Area type="monotone" dataKey="alumni" stroke="#f59e0b" fillOpacity={1} fill="url(#colorAlumni)" strokeWidth={2} name="Alumni Path" />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                     </div>
                                 </div>

                                 {/* HEAD-TO-HEAD STATS */}
                                 <div className="col-span-1 flex flex-col gap-4">
                                     <StatComparisonTable
                                        leftStats={collegeAggs?.left || preCollegeAggs?.left}
                                        rightStats={collegeAggs?.right || preCollegeAggs?.right}
                                        isGK={isGK}
                                    />
                                 </div>
                             </div>
                        )}

                        {/* 5. THE DEEP DIVE (Collapsed by default for cleanliness) */}
                        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                            <button 
                                onClick={() => setShowHistory(!showHistory)}
                                className="w-full flex items-center justify-between p-4 bg-slate-900 hover:bg-slate-800 transition-colors"
                            >
                                <div className="flex items-center gap-2">
                                    <History className="text-slate-500" size={18} />
                                    <span className="font-bold text-slate-300 text-sm">Full Season History</span>
                                </div>
                                {showHistory ? <ChevronUp size={16} className="text-slate-500"/> : <ChevronDown size={16} className="text-slate-500"/>}
                            </button>

                            {showHistory && (
                                <div className="p-4 border-t border-slate-800 bg-slate-950/50 animate-in slide-in-from-top-2">
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-slate-800 rounded-xl border border-slate-800 overflow-hidden">
                                        {/* LEFT LIST */}
                                        <div className="bg-slate-900">
                                            <div className="p-3 bg-slate-950/50 border-b border-slate-800 flex justify-between items-center">
                                                <span className="font-bold text-white text-sm">{leftAthlete.firstName}</span>
                                            </div>
                                            <div className="divide-y divide-slate-800/50">
                                                <HeaderRow isGK={isGK} />
                                                {/* Show college stats first (if placed athlete) */}
                                                {histories?.leftCollege && histories.leftCollege.length > 0 && (
                                                    <>
                                                        <div className="px-3 py-1.5 bg-amber-500/10 border-b border-amber-500/20">
                                                            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">College Career</span>
                                                        </div>
                                                        {histories.leftCollege.map((h, i) => <SeasonRow key={`left-college-${i}`} stat={h} position={leftAthlete.position.primary}/>)}
                                                    </>
                                                )}
                                                {/* Then show pre-college stats */}
                                                {histories?.left && histories.left.length > 0 && (
                                                    <>
                                                        {histories.leftCollege && histories.leftCollege.length > 0 && (
                                                            <div className="px-3 py-1.5 bg-slate-800/50 border-b border-slate-700">
                                                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Pre-College</span>
                                                            </div>
                                                        )}
                                                        {histories.left.map((h, i) => <SeasonRow key={`left-precollege-${i}`} stat={h} position={leftAthlete.position.primary}/>)}
                                                    </>
                                                )}
                                                {(!histories?.left || histories.left.length === 0) && (!histories?.leftCollege || histories.leftCollege.length === 0) && (
                                                    <div className="px-3 py-4 text-center text-slate-500 text-xs italic">No season data available</div>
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
                                                {/* Show college stats first (with badge) */}
                                                {histories?.rightCollege && histories.rightCollege.length > 0 && (
                                                    <>
                                                        <div className="px-3 py-1.5 bg-amber-500/10 border-b border-amber-500/20">
                                                            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">College Career</span>
                                                        </div>
                                                        {histories.rightCollege.map((h, i) => <SeasonRow key={`college-${i}`} stat={h} position={rightAthlete.position.primary}/>)}
                                                    </>
                                                )}
                                                {/* Then show pre-college stats */}
                                                {histories?.right && histories.right.length > 0 && (
                                                    <>
                                                        <div className="px-3 py-1.5 bg-slate-800/50 border-b border-slate-700">
                                                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Pre-College</span>
                                                        </div>
                                                        {histories.right.map((h, i) => <SeasonRow key={`precollege-${i}`} stat={h} position={rightAthlete.position.primary}/>)}
                                                    </>
                                                )}
                                                {(!histories?.right || histories.right.length === 0) && (!histories?.rightCollege || histories.rightCollege.length === 0) && (
                                                    <div className="px-3 py-4 text-center text-slate-500 text-xs italic">No season data available</div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                    </div>
                    
                    {/* SLIDE-IN PITCH DRAWER (unchanged functionality, just positioned over) */}
                    {showPitchDrawer && (
                        <div className="w-[400px] bg-slate-900 border-l border-slate-800 flex flex-col animate-in slide-in-from-right duration-300 absolute inset-y-0 right-0 z-50 shadow-2xl">
                            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                                <h3 className="font-bold text-white flex items-center gap-2">
                                    <MessageSquare size={16} className="text-indigo-400"/> Pitch Generator
                                </h3>
                                <button onClick={() => setShowPitchDrawer(false)} className="text-slate-400 hover:text-white">
                                    <X size={18}/>
                                </button>
                            </div>
                            
                            <div className="p-4 flex-1 overflow-y-auto">
                                <div className="flex gap-2 mb-4 bg-slate-950 p-1 rounded-lg border border-slate-800">
                                    {['Legacy', 'Upgrade', 'SMS'].map((tone) => (
                                        <button
                                            key={tone}
                                            onClick={() => setActiveTone(tone as any)}
                                            className={`flex-1 py-1.5 text-xs font-bold rounded transition-colors ${activeTone === tone ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:text-white'}`}
                                        >
                                            {tone}
                                        </button>
                                    ))}
                                </div>
                                
                                <div className="relative group">
                                    <textarea 
                                        className="w-full h-[400px] bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm font-mono text-slate-300 leading-relaxed focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
                                        value={pitchText}
                                        readOnly
                                    />
                                    <div className="absolute top-2 right-2">
                                        <button 
                                            onClick={handleCopyText}
                                            className={`p-2 rounded-lg text-white shadow-lg transition-all ${copyState === 'text' ? 'bg-emerald-500' : 'bg-slate-800 hover:bg-indigo-600'}`}
                                            title="Copy Text"
                                        >
                                            {copyState === 'text' ? <Check size={16}/> : <Copy size={16}/>}
                                        </button>
                                    </div>
                                </div>

                                <div className="mt-4 p-4 bg-slate-950 rounded-xl border border-slate-800">
                                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Visual Assets</h4>
                                    <button 
                                        onClick={handleCopyImage}
                                        className={`w-full py-3 rounded-lg border border-dashed flex items-center justify-center gap-2 transition-all ${copyState === 'image' ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-indigo-500 hover:text-indigo-400'}`}
                                    >
                                        {copyState === 'image' ? <Check size={16}/> : <ImageIcon size={16}/>}
                                        {copyState === 'image' ? 'Graph Copied to Clipboard!' : 'Copy Comparison Card as Image'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            )}
        </div>
    );
};
