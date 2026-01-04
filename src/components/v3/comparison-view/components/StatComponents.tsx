/**
 * StatComponents - Comparison stat display components
 *
 * CenteredTapeRow: Tale-of-the-tape style metric comparison
 * StatComparisonTable: Side-by-side stat table with winner highlighting
 */

import React from 'react';

// --- CenteredTapeRow: Centered metric comparison with delta indicators ---
interface CenteredTapeRowProps {
    label: string;
    valA: string | number;
    valB: string | number;
    unit?: string;
    inverse?: boolean;
}

export const CenteredTapeRow: React.FC<CenteredTapeRowProps> = ({
    label,
    valA,
    valB,
    unit = '',
    inverse = false,
}) => {
    const numA = parseFloat(String(valA)) || 0;
    const numB = parseFloat(String(valB)) || 0;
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

// --- StatComparisonTable: Side-by-side stat comparison ---
interface AggregatedStats {
    games: number;
    starts: number;
    minutes: number;
    goals: number;
    assists: number;
    cleanSheets: number;
    conceded: number;
    gaPer90: string;
    csPer90: string;
}

interface StatComparisonTableProps {
    leftStats: AggregatedStats;
    rightStats: AggregatedStats;
    isGK: boolean;
}

interface StatRowProps {
    label: string;
    keyName: keyof AggregatedStats;
    inverse?: boolean;
    highlight?: boolean;
    leftStats: AggregatedStats;
    rightStats: AggregatedStats;
}

const StatRow: React.FC<StatRowProps> = ({
    label,
    keyName,
    inverse = false,
    highlight = false,
    leftStats,
    rightStats,
}) => {
    const valA = Number(leftStats[keyName]);
    const valB = Number(rightStats[keyName]);

    const diff = valA - valB;
    const winner = diff === 0 ? 'tie' : (inverse ? (diff < 0 ? 'left' : 'right') : (diff > 0 ? 'left' : 'right'));

    const diffDisplay = diff > 0 ? `+${diff}` : diff;
    const badgeColor = winner === 'left'
        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
        : 'text-red-400 bg-red-500/10 border-red-500/20';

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

export const StatComparisonTable: React.FC<StatComparisonTableProps> = ({
    leftStats,
    rightStats,
    isGK,
}) => {
    return (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-inner h-full">
            <div className="grid grid-cols-3 bg-slate-950/50 p-2 border-b border-slate-800 text-[10px] text-slate-500 uppercase font-bold tracking-widest text-center">
                <div>You</div>
                <div>Metric</div>
                <div>Match</div>
            </div>
            <div className="divide-y divide-slate-800/30">
                <StatRow label="Total Minutes" keyName="minutes" leftStats={leftStats} rightStats={rightStats} />
                <StatRow label="Games Started" keyName="starts" leftStats={leftStats} rightStats={rightStats} />
                {isGK ? (
                    <>
                        <StatRow label="Clean Sheets" keyName="cleanSheets" leftStats={leftStats} rightStats={rightStats} highlight />
                        <StatRow label="Goals Conceded" keyName="conceded" leftStats={leftStats} rightStats={rightStats} inverse />
                        <StatRow label="CS Per 90" keyName="csPer90" leftStats={leftStats} rightStats={rightStats} />
                    </>
                ) : (
                    <>
                        <StatRow label="Total Goals" keyName="goals" leftStats={leftStats} rightStats={rightStats} highlight />
                        <StatRow label="Total Assists" keyName="assists" leftStats={leftStats} rightStats={rightStats} highlight />
                        <StatRow label="G/A Per 90" keyName="gaPer90" leftStats={leftStats} rightStats={rightStats} />
                    </>
                )}
            </div>
        </div>
    );
};
