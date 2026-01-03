
import React from 'react';
import { SeasonStat } from './types';
import { Shield, GraduationCap, Trophy } from 'lucide-react';
import { InfoTooltip } from './InfoTooltip';
import { getLeagueMultiplier } from './scoringEngine';

// --- HELPER: CATEGORY & CONTEXT ---
export const getCategoryInfo = (stat: SeasonStat) => {
    const league = stat.league.toLowerCase();
    const level = stat.level.toLowerCase();
    const team = stat.team.toLowerCase();

    if (stat.type === 'college') {
        return { label: 'COLLEGE', bg: 'bg-amber-500', text: 'text-white', border: 'border-amber-600' };
    }

    if (league.includes('u19') || league.includes('u17') || league.includes('u16') || league.includes('u15') || league.includes('junioren') || league.includes('academy') || team.includes('u19') || level === 'youth') {
        // Try to extract age group
        let age = 'YOUTH';
        if (league.includes('u19') || team.includes('u19')) age = 'U19';
        else if (league.includes('u17') || team.includes('u17')) age = 'U17';
        
        return { label: age, bg: 'bg-blue-600', text: 'text-white', border: 'border-blue-700' };
    }

    // Default to Adult/Men's
    return { label: 'MEN', bg: 'bg-indigo-600', text: 'text-white', border: 'border-indigo-700' };
};

export const getTierLabel = (league: string): string => {
    const mult = getLeagueMultiplier(league);
    if (mult >= 2.5) return 'ELITE';
    if (mult >= 1.5) return 'HIGH';
    if (mult >= 0.8) return 'MID';
    return 'LOCAL';
};

export const calculateSeasonImpact = (stat: SeasonStat, isGK: boolean): number => {
    let score = 5.0;
    const totalMinutes = stat.games * 90;
    const playRatio = totalMinutes > 0 ? stat.minutes / totalMinutes : 0;
    score += playRatio * 3;

    const per90 = stat.minutes > 0 ? (isGK ? (stat.cleanSheets || 0) : (stat.goals + stat.assists)) / (stat.minutes / 90) : 0;
    
    if (isGK) {
        if (per90 >= 0.5) score += 2;
        else if (per90 >= 0.3) score += 1;
    } else {
        if (per90 >= 1.0) score += 2;
        else if (per90 >= 0.5) score += 1;
    }
    return Math.min(9.9, Math.max(2.0, parseFloat(score.toFixed(1))));
};

// --- COMPONENT: MATRIX STAT CELL ---
export const MatrixCell = ({ value, label, highlightThreshold = 10 }: { value: number | undefined; label?: string; highlightThreshold?: number }) => {
    const val = value || 0;
    const isZero = val === 0;
    const isHigh = val >= highlightThreshold;
    
    return (
        <div className="flex flex-col items-center w-8">
            <span className={`font-mono font-bold text-xs ${isZero ? 'text-slate-700 font-normal' : isHigh ? 'text-emerald-400' : 'text-slate-200'}`}>
                {val}
            </span>
        </div>
    );
};

// --- COMPONENT: HEADER ROW ---
export const HeaderRow = ({ isGK }: { isGK: boolean }) => (
    <div className="flex items-center gap-2 px-3 py-2 text-[9px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-800/50 bg-slate-900/50">
        <div className="w-[70px]">Season</div>
        <div className="flex-1">Club / League</div>
        <div className="w-[70px]">Minutes</div>
        <div className="w-[100px] flex justify-end gap-1">
            <div className="w-8 text-center group flex justify-center cursor-help">
                App <InfoTooltip text="Total Appearances" side="left"/>
            </div>
            <div className="w-8 text-center group flex justify-center cursor-help">
                {isGK ? 'CS' : 'Gls'}
                <InfoTooltip text={isGK ? "Clean Sheets" : "Total Goals"} side="left"/>
            </div>
            <div className="w-8 text-center group flex justify-center cursor-help">
                {isGK ? 'Conc' : 'Ast'}
                <InfoTooltip text={isGK ? "Goals Conceded" : "Assists"} side="left"/>
            </div>
        </div>
        <div className="w-[30px] text-right flex justify-end items-center gap-1 group cursor-help">
            Rtg
            <InfoTooltip text="Impact Rating (0-10) based on minutes & production." side="left"/>
        </div>
    </div>
);

interface SeasonRowProps {
    stat: SeasonStat;
    position: string;
    isGhost?: boolean; // For projections
}

// --- COMPONENT: SEASON ROW (DATA STRIP) ---
export const SeasonRow: React.FC<SeasonRowProps> = ({ stat, position, isGhost = false }) => {
    const isGK = ['GK', 'Goalkeeper'].some(p => position.includes(p));
    const category = getCategoryInfo(stat);
    const impactScore = calculateSeasonImpact(stat, isGK);
    const tierLabel = getTierLabel(stat.league);
    
    // Calculations
    const totalMinutes = stat.games * 90;
    const percentagePlayed = totalMinutes > 0 ? Math.min(100, Math.round((stat.minutes / totalMinutes) * 100)) : 0;
    
    const impactColor = impactScore >= 8.0 ? 'bg-emerald-500 text-slate-900' : impactScore >= 6.0 ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-slate-400';
    
    const ghostClass = isGhost ? 'opacity-70 border-dashed border-amber-500/50 bg-amber-900/10' : 'hover:bg-slate-800/40 border-b border-slate-800/30';
    const textClass = isGhost ? 'text-amber-200' : 'text-slate-200';

    // Tier Colors
    let tierColor = 'text-slate-400 border-slate-700 bg-slate-800';
    if (tierLabel === 'ELITE') tierColor = 'text-purple-400 border-purple-500/30 bg-purple-500/10 shadow-[0_0_10px_rgba(168,85,247,0.1)]';
    else if (tierLabel === 'HIGH') tierColor = 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10';
    else if (tierLabel === 'MID') tierColor = 'text-blue-400 border-blue-500/30 bg-blue-500/10';

    return (
        <div className={`group flex items-center gap-2 px-3 py-2 rounded transition-colors last:border-0 ${ghostClass}`}>
            
            {/* 1. ANCHOR: SEASON + PILL */}
            <div className="w-[70px] shrink-0 flex flex-col justify-center">
                <div className={`text-xs font-bold font-mono leading-none mb-1 ${isGhost ? 'text-amber-400' : 'text-white'}`}>{stat.season}</div>
                {isGhost ? (
                    <div className="text-[8px] font-bold px-1.5 py-[1px] rounded-[2px] w-fit bg-amber-500 text-slate-900 animate-pulse">
                        PROJ
                    </div>
                ) : (
                    <div className={`text-[8px] font-bold px-1.5 py-[1px] rounded-[2px] w-fit shadow-sm ${category.bg} ${category.text} border ${category.border}`}>
                        {category.label}
                    </div>
                )}
            </div>

            {/* 2. IDENTITY: CLUB & LEAGUE */}
            <div className="flex-1 min-w-0 flex items-center gap-2">
                <div className={`w-6 h-6 rounded flex items-center justify-center shrink-0 border ${isGhost ? 'bg-amber-900/20 border-amber-500/30 text-amber-500' : 'bg-slate-800 border-slate-700 text-slate-600'}`}>
                    {stat.type === 'college' ? <GraduationCap size={12} /> : <Shield size={12} />}
                </div>
                <div className="flex flex-col min-w-0">
                    <div className={`text-xs font-bold truncate transition-colors ${textClass}`} title={stat.team}>
                        {stat.team}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-slate-500 truncate">
                        <span title={stat.league}>{stat.league}</span>
                        {tierLabel && !isGhost && (
                            <span className={`text-[8px] font-bold border px-1 rounded ${tierColor}`}>
                                {tierLabel}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* 3. AVAILABILITY (IRON MAN) */}
            <div className="w-[70px] shrink-0 flex flex-col justify-center">
                <div className="flex items-end gap-1 mb-0.5">
                    <span className={`text-[10px] font-mono font-medium ${isGhost ? 'text-amber-400' : 'text-slate-300'}`}>{stat.minutes.toLocaleString()}'</span>
                </div>
                <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div 
                        className={`h-full ${isGhost ? 'bg-amber-500' : percentagePlayed > 80 ? 'bg-emerald-500' : percentagePlayed > 50 ? 'bg-yellow-500' : 'bg-red-500/50'}`} 
                        style={{ width: `${percentagePlayed}%` }}
                    />
                </div>
            </div>

            {/* 4. MATRIX (BOX SCORE) */}
            <div className={`w-[100px] shrink-0 flex justify-end gap-1 border-l pl-2 ${isGhost ? 'border-amber-500/20' : 'border-slate-800/50'}`}>
                <MatrixCell value={stat.games} />
                <MatrixCell value={isGK ? stat.cleanSheets : stat.goals} highlightThreshold={isGK ? 10 : 15} />
                <MatrixCell value={isGK ? stat.goalsConceded : stat.assists} highlightThreshold={isGK ? 0 : 10} /> 
            </div>

            {/* 5. VERDICT (RATING) */}
            <div className="w-[30px] shrink-0 flex justify-end">
                <div className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold ${isGhost ? 'bg-amber-500 text-slate-900 shadow-[0_0_10px_rgba(245,158,11,0.4)]' : impactColor}`}>
                    {impactScore}
                </div>
            </div>

        </div>
    );
};
