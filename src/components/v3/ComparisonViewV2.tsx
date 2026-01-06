/**
 * ComparisonViewV2 - Future-Casting Engine (Redesigned)
 *
 * Clean CSS architecture using comp__* classes only.
 * All spacing via CSS variables - no inline Tailwind.
 */

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Athlete, SeasonStat } from './types';
import { Sparkles, Mail, History, ChevronDown, ChevronUp, Bot, Loader2, Trophy, Zap, Ruler, Weight, GraduationCap, Target, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { findBestHistoricMatch, calculateProjection, calculateSimilarity, calculateSimilarityBreakdown, getLeagueMultiplier } from './scoringEngine';
import { SeasonRow, HeaderRow, calculateSeasonImpact } from './SeasonRow';
import { generateComparisonSummary, generateLegacyPitch } from './geminiService';
import html2canvas from 'html2canvas';

interface ComparisonViewV2Props {
    athletes: Athlete[];
    initialSelection?: { prospectId: string; matchId: string } | null;
}

type ToneType = 'Legacy' | 'Upgrade' | 'SMS';

/* ============================================
   Player Card Component
   ============================================ */
const PlayerCard: React.FC<{
    athlete: Athlete;
    type: 'prospect' | 'match';
}> = ({ athlete, type }) => {
    const initials = `${athlete.firstName?.[0] || ''}${athlete.lastName?.[0] || ''}`.toUpperCase();
    const isProspect = type === 'prospect';

    return (
        <div className={`comp__player ${isProspect ? 'comp__player--prospect' : 'comp__player--match'}`}>
            <div className={`comp__player-avatar ${isProspect ? 'comp__player-avatar--prospect' : 'comp__player-avatar--match'}`}>
                {initials}
                <span className={`comp__player-badge ${isProspect ? 'comp__player-badge--prospect' : 'comp__player-badge--match'}`}>
                    {isProspect ? 'YOU' : 'MATCH'}
                </span>
            </div>
            <div className="comp__player-info">
                <h3 className="comp__player-name">{athlete.firstName} {athlete.lastName}</h3>
                <div className="comp__player-meta">
                    <span className={`comp__player-position ${isProspect ? 'comp__player-position--prospect' : 'comp__player-position--match'}`}>
                        {athlete.position?.primary || 'TBD'}
                    </span>
                    <span className="comp__player-detail">
                        {isProspect ? `${athlete.cohort} Cycle` : athlete.commitment?.university || 'Placed'}
                    </span>
                </div>
            </div>
        </div>
    );
};

/* ============================================
   Match Badge Component
   ============================================ */
const MatchBadge: React.FC<{ score: number }> = ({ score }) => {
    const getColorClass = () => {
        if (score >= 90) return 'comp__match-badge--high';
        if (score >= 75) return 'comp__match-badge--good';
        return 'comp__match-badge--fair';
    };

    return (
        <div className={`comp__match-badge ${getColorClass()}`}>
            <span className="comp__match-score">{score}%</span>
            <span className="comp__match-label">Match</span>
        </div>
    );
};

/* ============================================
   Stat Bar Component
   ============================================ */
const StatBar: React.FC<{
    icon: React.ReactNode;
    label: string;
    leftValue: number | null | undefined;
    rightValue: number | null | undefined;
    unit?: string;
    max?: number;
    inverse?: boolean;
}> = ({ icon, label, leftValue, rightValue, unit = '', max = 100, inverse = false }) => {
    const left = leftValue ?? 0;
    const right = rightValue ?? 0;
    const leftPercent = Math.min((left / max) * 100, 100);
    const rightPercent = Math.min((right / max) * 100, 100);

    const leftBetter = inverse ? left < right : left > right;
    const rightBetter = inverse ? left > right : left < right;
    const equal = left === right;

    const getValueClass = (isBetter: boolean, isEqual: boolean) => {
        if (isBetter) return 'comp__stat-value--better';
        if (isEqual) return 'comp__stat-value--equal';
        return 'comp__stat-value--worse';
    };

    return (
        <div className="comp__stat-row">
            <div className={`comp__stat-value comp__stat-value--left ${getValueClass(leftBetter, equal)}`}>
                {leftValue ?? '—'}{unit}
                {leftBetter && <span style={{ fontSize: '8px', marginLeft: '4px' }}>▲</span>}
            </div>

            <div className="comp__stat-center">
                <div className="comp__stat-label">
                    {icon}
                    <span>{label}</span>
                </div>
                <div className="comp__stat-bars">
                    <div className="comp__stat-bar comp__stat-bar--left">
                        <div
                            className={`comp__stat-bar-fill ${leftBetter ? 'comp__stat-bar-fill--green' : 'comp__stat-bar-fill--cyan'}`}
                            style={{ width: `${leftPercent}%` }}
                        />
                    </div>
                    <div className="comp__stat-divider" />
                    <div className="comp__stat-bar">
                        <div
                            className={`comp__stat-bar-fill ${rightBetter ? 'comp__stat-bar-fill--green' : 'comp__stat-bar-fill--amber'}`}
                            style={{ width: `${rightPercent}%` }}
                        />
                    </div>
                </div>
            </div>

            <div className={`comp__stat-value comp__stat-value--right ${getValueClass(rightBetter, equal)}`}>
                {rightBetter && <span style={{ fontSize: '8px', marginRight: '4px' }}>▲</span>}
                {rightValue ?? '—'}{unit}
            </div>
        </div>
    );
};

/* ============================================
   Position Row Component
   ============================================ */
const PositionRow: React.FC<{
    leftPos: string;
    rightPos: string;
}> = ({ leftPos, rightPos }) => {
    const match = leftPos === rightPos;

    return (
        <div className="comp__stat-row" style={{ background: 'var(--fm-bg-primary)', opacity: 0.8 }}>
            <div className="comp__stat-value comp__stat-value--left">
                <span className="comp__player-position comp__player-position--prospect">{leftPos || '—'}</span>
            </div>
            <div className="comp__stat-center">
                <div className="comp__stat-label">
                    <Target size={11} />
                    <span>Position</span>
                    {match && (
                        <span style={{
                            marginLeft: '4px',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontSize: '8px',
                            fontWeight: 700,
                            background: 'rgba(16, 185, 129, 0.2)',
                            color: 'var(--fm-green)'
                        }}>MATCH</span>
                    )}
                </div>
            </div>
            <div className="comp__stat-value comp__stat-value--right">
                <span className="comp__player-position comp__player-position--match">{rightPos || '—'}</span>
            </div>
        </div>
    );
};

/* ============================================
   Breakdown Row Component
   ============================================ */
const BreakdownRow: React.FC<{
    icon: React.ReactNode;
    label: string;
    score: number;
    detail?: string;
    color: 'pink' | 'cyan' | 'green' | 'amber';
}> = ({ icon, label, score, detail, color }) => (
    <div className="comp__breakdown-row">
        <div className="comp__breakdown-header">
            <span className="comp__breakdown-label" style={{ color: `var(--fm-${color === 'amber' ? 'yellow' : color})` }}>
                {icon} {label}
            </span>
            <span className="comp__breakdown-score">{score}%</span>
        </div>
        <div className="comp__breakdown-bar">
            <div
                className={`comp__breakdown-fill comp__breakdown-fill--${color}`}
                style={{ width: `${score}%` }}
            />
        </div>
        {detail && <span className="comp__breakdown-detail">{detail}</span>}
    </div>
);

/* ============================================
   Main Component
   ============================================ */
export const ComparisonViewV2: React.FC<ComparisonViewV2Props> = ({ athletes, initialSelection }) => {
    const [leftId, setLeftId] = useState<string>(
        initialSelection?.prospectId || (athletes.length > 0 ? athletes[0].id : '')
    );
    const [rightId, setRightId] = useState<string>(initialSelection?.matchId || '');
    const [manualOverride, setManualOverride] = useState(!!initialSelection?.matchId);

    useEffect(() => {
        if (initialSelection?.prospectId && initialSelection?.matchId) {
            setLeftId(initialSelection.prospectId);
            setRightId(initialSelection.matchId);
            setManualOverride(true);
        }
    }, [initialSelection?.prospectId, initialSelection?.matchId]);

    // UI State
    const [showHistory, setShowHistory] = useState(false);
    const [showPitchDrawer, setShowPitchDrawer] = useState(false);
    const [activeTone, setActiveTone] = useState<ToneType>('Legacy');
    const [pitchText, setPitchText] = useState('');
    const [copyState, setCopyState] = useState<'idle' | 'text' | 'image'>('idle');

    // AI State
    const [aiSummary, setAiSummary] = useState<string | null>(null);
    const [isGeneratingAI, setIsGeneratingAI] = useState(false);
    const [aiError, setAiError] = useState<string | null>(null);
    const [isGeneratingPitch, setIsGeneratingPitch] = useState(false);

    const leftAthlete = athletes.find((a) => a.id === leftId);
    const rightAthlete = athletes.find((a) => a.id === rightId);

    // Auto-match
    useEffect(() => {
        if (leftAthlete && !manualOverride) {
            const bestMatch = findBestHistoricMatch(leftAthlete, athletes);
            if (bestMatch) setRightId(bestMatch.id);
        }
    }, [leftId, manualOverride, athletes]);

    // AI Summary
    const generateAISummary = useCallback(async () => {
        if (!leftAthlete || !rightAthlete) return;
        setIsGeneratingAI(true);
        setAiError(null);
        try {
            const summary = await generateComparisonSummary(leftAthlete, rightAthlete);
            setAiSummary(summary);
        } catch (error) {
            setAiError('Failed to generate AI summary');
            setAiSummary(null);
        } finally {
            setIsGeneratingAI(false);
        }
    }, [leftAthlete, rightAthlete]);

    useEffect(() => {
        if (leftAthlete && rightAthlete) {
            setAiSummary(null);
            generateAISummary();
        }
    }, [leftId, rightId]);

    // Calculations
    const similarityScore = useMemo(() => {
        if (!leftAthlete || !rightAthlete) return 0;
        return calculateSimilarity(leftAthlete, rightAthlete);
    }, [leftAthlete, rightAthlete]);

    const matchBreakdown = useMemo(() => {
        if (!leftAthlete || !rightAthlete) return null;
        return calculateSimilarityBreakdown(leftAthlete, rightAthlete);
    }, [leftAthlete, rightAthlete]);

    const projection = useMemo(() => {
        if (!leftAthlete || !rightAthlete) return null;
        return calculateProjection(leftAthlete, rightAthlete);
    }, [leftAthlete, rightAthlete]);

    // History
    const histories = useMemo(() => {
        if (!leftAthlete || !rightAthlete) return null;
        return {
            left: leftAthlete.history.filter((h) => h.type !== 'college'),
            leftCollege: leftAthlete.history.filter((h) => h.type === 'college'),
            right: rightAthlete.history.filter((h) => h.type !== 'college'),
            rightCollege: rightAthlete.history.filter((h) => h.type === 'college'),
        };
    }, [leftAthlete, rightAthlete]);

    // Form Guide
    const formGuide = useMemo(() => {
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
            return window.reduce((acc, s) => acc + getLeagueMultiplier(s.league), 0) / window.length;
        };

        const getTrend = (window: SeasonStat[], pos: string): 'up' | 'down' | 'flat' => {
            if (window.length < 2) return 'flat';
            const first = calculateSeasonImpact(window[0], pos.includes('GK'));
            const last = calculateSeasonImpact(window[window.length - 1], pos.includes('GK'));
            if (last - first > 0.5) return 'up';
            if (first - last > 0.5) return 'down';
            return 'flat';
        };

        const leftMult = getAvgMult(leftWindow);
        const rightMult = getAvgMult(rightWindow);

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

    // Pitch generation
    useEffect(() => {
        if (!leftAthlete || !rightAthlete || !showPitchDrawer) return;

        const generatePitch = async () => {
            if (activeTone === 'Legacy') {
                setIsGeneratingPitch(true);
                setPitchText('Generating AI pitch...');
                try {
                    const aiPitch = await generateLegacyPitch(leftAthlete, rightAthlete);
                    setPitchText(aiPitch || `Subject: The next ${rightAthlete.lastName}?`);
                } catch {
                    setPitchText('Error generating AI pitch.');
                } finally {
                    setIsGeneratingPitch(false);
                }
            } else if (activeTone === 'Upgrade') {
                const sosDiff = formGuide?.sosDiff || 0;
                setPitchText(`Subject: Upgrade on the ${rightAthlete.lastName} profile?

Coach - take a look at ${leftAthlete.fullName}.

We ran the numbers: He is a ${similarityScore}% match to ${rightAthlete.fullName}, but he is proving it at a ${sosDiff > 0.5 ? 'significantly higher' : 'similar'} level.

Projected Impact: ${projection?.minutes}' Freshman Minutes.`);
            } else {
                setPitchText(`${leftAthlete.cohort} ${leftAthlete.position.primary} Alert: ${leftAthlete.lastName}
${similarityScore}% Match to ${rightAthlete.fullName}`);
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
            const canvas = await html2canvas(element, { backgroundColor: '#0f172a', scale: 2 });
            canvas.toBlob((blob) => {
                if (blob) {
                    navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                    setCopyState('image');
                    setTimeout(() => setCopyState('idle'), 2000);
                }
            });
        } catch (err) {
            console.error('Failed to copy image', err);
        }
    };

    if (!leftAthlete) {
        return <div className="comp__content"><p className="comp__ai-loading">Select a prospect to begin.</p></div>;
    }

    const isGK = ['GK', 'Goalkeeper'].some((p) => leftAthlete.position.primary.includes(p));

    return (
        <div className="comp">
            {/* HEADER */}
            <header className="comp__header">
                <div className="comp__header-title">
                    <Sparkles size={18} style={{ color: 'var(--fm-pink)' }} />
                    <h2>Future-Casting Engine</h2>
                </div>

                <div className="comp__header-actions">
                    <div className="comp__selector">
                        <select value={leftId} onChange={(e) => setLeftId(e.target.value)}>
                            {athletes.map((a) => (
                                <option key={a.id} value={a.id}>{a.fullName}</option>
                            ))}
                        </select>
                        <span className="comp__selector-divider">vs</span>
                        <select
                            value={rightId}
                            onChange={(e) => { setRightId(e.target.value); setManualOverride(true); }}
                        >
                            <option value="" disabled>Select Match...</option>
                            {athletes
                                .filter((a) => a.status === 'Placed' || a.cohort === 'Historic')
                                .map((a) => (
                                    <option key={a.id} value={a.id}>{a.fullName}</option>
                                ))}
                        </select>
                    </div>

                    {rightAthlete && (
                        <button
                            onClick={() => setShowPitchDrawer(!showPitchDrawer)}
                            className={`comp__btn ${showPitchDrawer ? 'comp__btn--primary' : ''}`}
                        >
                            {showPitchDrawer ? 'Close Pitch' : 'Draft Pitch'}
                            <Mail size={14} />
                        </button>
                    )}
                </div>
            </header>

            {rightAthlete && (
                <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
                    {/* MAIN CONTENT */}
                    <div id="comparison-capture-area" className="comp__content">
                        {/* FACE-OFF CARD */}
                        <div className="comp__panel">
                            <div className="comp__panel-header">
                                <h3><Zap size={14} style={{ color: 'var(--fm-pink)' }} /> Player Comparison</h3>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 8px', background: 'var(--fm-bg-primary)', borderRadius: '4px' }}>
                                    <Trophy size={11} style={{ color: 'var(--fm-pink)' }} />
                                    <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--fm-text-muted)', textTransform: 'uppercase' }}>Future-Casting</span>
                                </div>
                            </div>

                            <div className="comp__faceoff">
                                <div className="comp__faceoff-row">
                                    <PlayerCard athlete={leftAthlete} type="prospect" />
                                    <MatchBadge score={similarityScore} />
                                    <PlayerCard athlete={rightAthlete} type="match" />
                                </div>
                            </div>

                            <div className="comp__panel-body--dense">
                                <div className="comp__stats">
                                    <div className="comp__stats-header">
                                        <span>Attribute Comparison</span>
                                    </div>
                                    <div className="comp__stats-list">
                                        <StatBar icon={<Ruler size={12} />} label="Height" leftValue={leftAthlete.heightCm} rightValue={rightAthlete.heightCm} unit="cm" max={210} />
                                        <StatBar icon={<Weight size={12} />} label="Weight" leftValue={leftAthlete.weightKg} rightValue={rightAthlete.weightKg} unit="kg" max={100} />
                                        <StatBar icon={<GraduationCap size={12} />} label="GPA" leftValue={leftAthlete.academic?.gpa ? parseFloat(leftAthlete.academic.gpa.toFixed(1)) : null} rightValue={rightAthlete.academic?.gpa ? parseFloat(rightAthlete.academic.gpa.toFixed(1)) : null} max={4} />
                                        <PositionRow leftPos={leftAthlete.position?.primary || ''} rightPos={rightAthlete.position?.primary || ''} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* WHY THEY MATCH */}
                        {matchBreakdown && (
                            <div className="comp__panel">
                                <div className="comp__panel-header">
                                    <h3><Target size={14} style={{ color: 'var(--fm-cyan)' }} /> Why They Match</h3>
                                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--fm-text-secondary)' }}>{similarityScore}% similarity</span>
                                </div>
                                <div className="comp__panel-body">
                                    <div className="comp__breakdown">
                                        <BreakdownRow icon={<Zap size={14} />} label={`Athletic Profile (${matchBreakdown.athleticWeight}%)`} score={matchBreakdown.athleticScore} detail={matchBreakdown.athleticDetail} color="pink" />
                                        <BreakdownRow icon={<Trophy size={14} />} label={`League Level (${matchBreakdown.leagueWeight}%)`} score={matchBreakdown.leagueScore} detail={matchBreakdown.leagueDetail} color="cyan" />
                                        <BreakdownRow icon={<GraduationCap size={14} />} label={`Academic Fit (${matchBreakdown.academicWeight}%)`} score={matchBreakdown.academicScore} detail={matchBreakdown.academicDetail} color="green" />
                                        <BreakdownRow icon={<Ruler size={14} />} label={`Physical Match (${matchBreakdown.physicalWeight}%)`} score={matchBreakdown.physicalScore} detail={matchBreakdown.physicalDetail} color="amber" />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* AI INSIGHT */}
                        <div className="comp__panel">
                            <div className="comp__panel-header">
                                <h3><Bot size={14} style={{ color: 'var(--fm-pink)' }} /> AI Placement Insight</h3>
                                {isGeneratingAI && <Loader2 size={14} style={{ color: 'var(--fm-pink)' }} className="animate-spin" />}
                            </div>
                            <div className="comp__panel-body">
                                {isGeneratingAI ? (
                                    <p className="comp__ai-loading">Analyzing athlete profiles...</p>
                                ) : aiError ? (
                                    <p className="comp__ai-error">{aiError} <button onClick={generateAISummary} style={{ color: 'var(--fm-pink)', marginLeft: '8px' }}>Retry</button></p>
                                ) : aiSummary ? (
                                    <p className="comp__ai-content">{aiSummary.replace(/<\/?strong>/g, '')}</p>
                                ) : (
                                    <p className="comp__ai-loading">No AI summary available</p>
                                )}
                            </div>
                        </div>

                        {/* FORM GUIDE */}
                        {formGuide && (
                            <div className="comp__panel">
                                <div className="comp__panel-header">
                                    <h3><History size={14} /> 3-Year Form Guide (Pre-College)</h3>
                                </div>
                                <div className="comp__panel-body">
                                    <div className="comp__form-guide">
                                        <div className="comp__form-side">
                                            <div className="comp__form-side-header">
                                                <span className="comp__form-side-name comp__form-side-name--cyan">{leftAthlete.firstName}</span>
                                                <span className={`comp__form-trend comp__form-trend--${formGuide.leftTrend}`}>
                                                    {formGuide.leftTrend === 'up' ? <TrendingUp size={12} /> : formGuide.leftTrend === 'down' ? <TrendingDown size={12} /> : <Minus size={12} />}
                                                    {formGuide.leftTrend}
                                                </span>
                                            </div>
                                            {formGuide.left.length === 0 ? (
                                                <span className="comp__ai-loading">No history logged</span>
                                            ) : (
                                                formGuide.left.map((s, i) => (
                                                    <SeasonRow key={`left-${i}`} stat={s} position={leftAthlete.position.primary} />
                                                ))
                                            )}
                                        </div>

                                        <div className="comp__form-center">
                                            <span className="comp__form-vs">vs</span>
                                        </div>

                                        <div className="comp__form-side">
                                            <div className="comp__form-side-header">
                                                <span className="comp__form-side-name comp__form-side-name--amber">{rightAthlete.firstName}</span>
                                                <span className={`comp__form-trend comp__form-trend--${formGuide.rightTrend}`}>
                                                    {formGuide.rightTrend === 'up' ? <TrendingUp size={12} /> : formGuide.rightTrend === 'down' ? <TrendingDown size={12} /> : <Minus size={12} />}
                                                    {formGuide.rightTrend}
                                                </span>
                                            </div>
                                            {formGuide.right.length === 0 ? (
                                                <span className="comp__ai-loading">No history logged</span>
                                            ) : (
                                                formGuide.right.map((s, i) => (
                                                    <SeasonRow key={`right-${i}`} stat={s} position={rightAthlete.position.primary} />
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* FULL HISTORY */}
                        <div className="comp__panel">
                            <button onClick={() => setShowHistory(!showHistory)} className="comp__history-toggle">
                                <span><History size={16} /> Full Season History</span>
                                {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </button>

                            {showHistory && histories && (
                                <div className="comp__panel-body">
                                    <div className="comp__history-grid">
                                        <div className="comp__history-col">
                                            <div className="comp__history-col-header">
                                                <span style={{ color: 'var(--fm-cyan)' }}>{leftAthlete.firstName}</span>
                                            </div>
                                            <div>
                                                <HeaderRow isGK={isGK} />
                                                {histories.leftCollege.length > 0 && histories.leftCollege.map((h, i) => (
                                                    <SeasonRow key={`lc-${i}`} stat={h} position={leftAthlete.position.primary} />
                                                ))}
                                                {histories.left.map((h, i) => (
                                                    <SeasonRow key={`lp-${i}`} stat={h} position={leftAthlete.position.primary} />
                                                ))}
                                            </div>
                                        </div>
                                        <div className="comp__history-col">
                                            <div className="comp__history-col-header">
                                                <span style={{ color: '#fbbf24' }}>{rightAthlete.firstName}</span>
                                            </div>
                                            <div>
                                                <HeaderRow isGK={isGK} />
                                                {histories.rightCollege.length > 0 && histories.rightCollege.map((h, i) => (
                                                    <SeasonRow key={`rc-${i}`} stat={h} position={rightAthlete.position.primary} />
                                                ))}
                                                {histories.right.map((h, i) => (
                                                    <SeasonRow key={`rp-${i}`} stat={h} position={rightAthlete.position.primary} />
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* PITCH DRAWER */}
                    {showPitchDrawer && (
                        <aside className="comp__pitch">
                            <div className="comp__pitch-header">
                                <h3>Draft Pitch</h3>
                                <button onClick={() => setShowPitchDrawer(false)} style={{ background: 'none', border: 'none', color: 'var(--fm-text-muted)', cursor: 'pointer' }}>✕</button>
                            </div>
                            <div className="comp__pitch-tones">
                                {(['Legacy', 'Upgrade', 'SMS'] as ToneType[]).map((tone) => (
                                    <button
                                        key={tone}
                                        onClick={() => setActiveTone(tone)}
                                        className={`comp__pitch-tone ${activeTone === tone ? 'comp__pitch-tone--active' : ''}`}
                                    >
                                        {tone}
                                    </button>
                                ))}
                            </div>
                            <div className="comp__pitch-content">
                                <textarea
                                    className="comp__pitch-textarea"
                                    value={pitchText}
                                    onChange={(e) => setPitchText(e.target.value)}
                                    disabled={isGeneratingPitch}
                                />
                            </div>
                            <div className="comp__pitch-actions">
                                <button onClick={handleCopyText} className="comp__btn" style={{ flex: 1 }}>
                                    {copyState === 'text' ? '✓ Copied!' : 'Copy Text'}
                                </button>
                                <button onClick={handleCopyImage} className="comp__btn" style={{ flex: 1 }}>
                                    {copyState === 'image' ? '✓ Copied!' : 'Copy as Image'}
                                </button>
                            </div>
                        </aside>
                    )}
                </div>
            )}
        </div>
    );
};

export default ComparisonViewV2;
