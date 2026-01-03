
import React, { useMemo, useState } from 'react';
import { Athlete, University, Coach } from './types';
import { UNIVERSITIES } from './data/universities';
import { calculateUniversityFit } from './scoringEngine';
import { School, MapPin, DollarSign, GraduationCap, ChevronDown, Send, Check } from 'lucide-react';

interface PlacementTargetsProps {
    athlete: Athlete;
    onDraftEmail: (coach: Coach, university: University) => void;
}

export const PlacementTargets: React.FC<PlacementTargetsProps> = ({ athlete, onDraftEmail }) => {
    const [filterDivision, setFilterDivision] = useState<string>('All');

    const matchedUniversities = useMemo(() => {
        return UNIVERSITIES.map(uni => {
            const { score, badges } = calculateUniversityFit(athlete, uni);
            return { ...uni, fitScore: score, fitBadges: badges };
        })
        .filter(uni => filterDivision === 'All' || uni.division === filterDivision)
        .sort((a, b) => (b.fitScore || 0) - (a.fitScore || 0));
    }, [athlete, filterDivision]);

    return (
        <div className="space-y-6 h-full flex flex-col">
            {/* Header / Filter */}
            <div className="flex justify-between items-center bg-slate-900 p-4 rounded-xl border border-slate-800">
                <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <School size={16} className="text-indigo-400"/> Placement Targets
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                        Schools ranked by Academic & Financial fit for {athlete.firstName}.
                    </p>
                </div>
                <select 
                    value={filterDivision}
                    onChange={(e) => setFilterDivision(e.target.value)}
                    className="bg-slate-950 border border-slate-700 text-slate-300 text-xs rounded-lg px-3 py-2 outline-none focus:border-indigo-500"
                >
                    <option value="All">All Divisions</option>
                    <option value="NCAA D1">NCAA D1</option>
                    <option value="NCAA D2">NCAA D2</option>
                    <option value="NCAA D3">NCAA D3</option>
                    <option value="NAIA">NAIA</option>
                    <option value="NJCAA">NJCAA</option>
                </select>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
                {matchedUniversities.map(uni => (
                    <UniversityCard 
                        key={uni.id} 
                        university={uni} 
                        athlete={athlete}
                        onDraftEmail={onDraftEmail} 
                    />
                ))}
            </div>
        </div>
    );
};

const UniversityCard = ({ university, athlete, onDraftEmail }: { university: University, athlete: Athlete, onDraftEmail: (c: Coach, u: University) => void }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    
    // Color code score
    const score = university.fitScore || 0;
    const scoreColor = score >= 80 ? 'text-emerald-400' : score >= 50 ? 'text-yellow-400' : 'text-slate-500';
    const borderColor = score >= 80 ? 'border-emerald-500/30' : 'border-slate-800';

    return (
        <div className={`bg-slate-900 border ${borderColor} rounded-xl overflow-hidden transition-all duration-200 hover:border-slate-700`}>
            <div className="p-4 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
                <div className="flex justify-between items-start">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                            <h4 className="text-white font-bold text-sm">{university.name}</h4>
                            <span className="text-[10px] px-1.5 py-0.5 bg-slate-800 rounded text-slate-400 border border-slate-700 font-mono">
                                {university.division}
                            </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-500 mb-3">
                            <span className="flex items-center gap-1"><MapPin size={10}/> {university.city}, {university.state}</span>
                            <span>•</span>
                            <span>{university.conference}</span>
                        </div>
                        
                        {/* Badges */}
                        <div className="flex flex-wrap gap-2">
                            {university.fitBadges?.map((badge, idx) => (
                                <span 
                                    key={idx} 
                                    className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wide border ${
                                        badge.color === 'green' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                        badge.color === 'yellow' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
                                        'bg-red-500/10 text-red-400 border-red-500/20'
                                    }`}
                                >
                                    {badge.label}
                                </span>
                            ))}
                        </div>
                    </div>
                    
                    <div className="text-center pl-4 border-l border-slate-800">
                        <div className={`text-xl font-black ${scoreColor}`}>{score}</div>
                        <div className="text-[8px] uppercase text-slate-600 font-bold">Fit Score</div>
                    </div>
                </div>
                
                {/* Metrics */}
                <div className="grid grid-cols-2 gap-4 mt-4 pt-3 border-t border-slate-800/50">
                    <div>
                        <div className="text-[10px] text-slate-500 uppercase flex items-center gap-1"><DollarSign size={10}/> Annual Cost</div>
                        <div className="text-sm font-mono text-slate-300">
                            ${university.cost.outOfState.toLocaleString()}
                            <span className={`ml-2 text-[10px] ${university.cost.outOfState > athlete.budget.max ? 'text-red-400' : 'text-emerald-400'}`}>
                                ({university.cost.outOfState > athlete.budget.max ? '+' : ''}${(university.cost.outOfState - athlete.budget.max)/1000}k)
                            </span>
                        </div>
                    </div>
                    <div>
                        <div className="text-[10px] text-slate-500 uppercase flex items-center gap-1"><GraduationCap size={10}/> Avg GPA</div>
                        <div className="text-sm font-mono text-slate-300">{university.academics.avgGpa.toFixed(2)}</div>
                    </div>
                </div>
            </div>

            {/* Coach Rolodex (Expandable) */}
            {isExpanded && (
                <div className="bg-slate-950/50 border-t border-slate-800 p-3 animate-in slide-in-from-top-2">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 px-1">Coaching Staff</div>
                    <div className="space-y-1">
                        {university.coaches.map((coach, idx) => (
                            <div key={idx} className="flex items-center justify-between p-2 rounded hover:bg-slate-800/50 group transition-colors">
                                <div>
                                    <div className="text-sm text-slate-200 font-medium">{coach.name}</div>
                                    <div className="text-xs text-slate-500">{coach.role}</div>
                                </div>
                                <button 
                                    onClick={() => onDraftEmail(coach, university)}
                                    className="bg-indigo-600 hover:bg-indigo-500 text-white p-1.5 rounded text-xs font-bold flex items-center gap-1.5 transition-all opacity-0 group-hover:opacity-100"
                                >
                                    <Send size={12}/> Draft Email
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            
            {!isExpanded && (
                <div className="bg-slate-900 py-1 text-center border-t border-slate-800 hover:bg-slate-800 transition-colors cursor-pointer" onClick={() => setIsExpanded(true)}>
                    <ChevronDown size={14} className="mx-auto text-slate-600"/>
                </div>
            )}
        </div>
    );
};
