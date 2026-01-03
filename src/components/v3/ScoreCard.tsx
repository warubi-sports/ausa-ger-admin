
import React, { useState } from 'react';
import { EvaluationScores, AthleticBreakdown, AcademicBreakdown } from './types';
import { ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Info, AlertCircle, Eye, Calculator } from 'lucide-react';

interface ScoreCardProps {
  scores: EvaluationScores;
  onChange?: (field: string, value: any) => void;
  isEditing?: boolean;
}

// --- GLASS BOX TOOLTIP COMPONENT ---
const ScoreExplainer = ({ breakdown, type, score }: { breakdown?: any, type: 'Athletic' | 'Academic', score: number }) => {
    if (!breakdown) return (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-48 bg-slate-900 border border-slate-700 p-3 rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none">
            <p className="text-xs text-slate-400 text-center">No breakdown data available.</p>
        </div>
    );

    return (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-56 bg-slate-950 border border-slate-800 p-4 rounded-xl shadow-2xl opacity-0 group-hover:opacity-100 transition-all duration-200 z-50 pointer-events-none transform translate-y-2 group-hover:translate-y-0">
             {/* Arrow */}
            <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-slate-950 border-t border-l border-slate-800 rotate-45"></div>
            
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-800">
                <Calculator size={14} className="text-indigo-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">{type} Logic</span>
            </div>

            <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-400">
                    <span>Base Score</span>
                    <span className="font-mono text-slate-200">{breakdown.base.toFixed(1)}</span>
                </div>
                
                {type === 'Athletic' ? (
                    <>
                        <div className="flex justify-between text-slate-400">
                            <span>League Level</span>
                            <span className={`font-mono ${breakdown.leagueBonus >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                {breakdown.leagueBonus > 0 ? '+' : ''}{breakdown.leagueBonus.toFixed(1)}
                            </span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                            <span>Dominance</span>
                            <span className={`font-mono ${breakdown.dominanceBonus > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                                {breakdown.dominanceBonus > 0 ? '+' : ''}{breakdown.dominanceBonus.toFixed(1)}
                            </span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                            <span>Physical Bonus</span>
                            <span className={`font-mono ${breakdown.physicalBonus > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                                {breakdown.physicalBonus > 0 ? '+' : ''}{breakdown.physicalBonus.toFixed(1)}
                            </span>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="flex justify-between text-slate-400">
                            <span>SAT Bonus</span>
                            <span className={`font-mono ${breakdown.satBonus > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                                {breakdown.satBonus > 0 ? '+' : ''}{breakdown.satBonus.toFixed(1)}
                            </span>
                        </div>
                         <div className="flex justify-between text-slate-400">
                            <span>TOEFL Penalty</span>
                            <span className={`font-mono ${breakdown.toeflPenalty < 0 ? 'text-red-400' : 'text-slate-500'}`}>
                                {breakdown.toeflPenalty}
                            </span>
                        </div>
                    </>
                )}

                <div className="pt-2 mt-2 border-t border-slate-800 flex justify-between font-bold">
                    <span className="text-white">Final Score</span>
                    <span className="text-indigo-400 text-sm">{score}</span>
                </div>
            </div>
        </div>
    );
};

// --- EYE TEST SLIDER ---
const EyeTestControl = ({ value, onChange, isEditing }: { value: number | null, onChange?: (val: number) => void, isEditing?: boolean }) => {
    const score = value || 0;
    
    // Determine Color
    let color = 'text-slate-500';
    let ringColor = '#64748b';
    if (score >= 9) { color = 'text-purple-400'; ringColor = '#c084fc'; }
    else if (score >= 8) { color = 'text-emerald-400'; ringColor = '#34d399'; }
    else if (score >= 6) { color = 'text-indigo-400'; ringColor = '#818cf8'; }
    else if (score > 0) { color = 'text-yellow-400'; ringColor = '#fbbf24'; }

    return (
        <div className="col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between relative group">
             <div className="flex justify-between items-start mb-2">
                 <div className="flex items-center gap-2">
                     <div className="bg-slate-800 p-1.5 rounded-lg text-slate-400">
                        <Eye size={18} />
                     </div>
                     <div>
                         <div className="text-xs font-bold text-white uppercase tracking-wider">Eye Test</div>
                         <div className="text-[10px] text-slate-500">Human Scout Grade</div>
                     </div>
                 </div>
                 <div className={`text-3xl font-black ${color}`}>
                     {score > 0 ? score.toFixed(1) : '-'}
                 </div>
             </div>

             <div className="relative h-6 w-full flex items-center">
                 {/* Track */}
                 <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                     <div className="h-full transition-all duration-300" style={{ width: `${(score / 10) * 100}%`, backgroundColor: ringColor }}></div>
                 </div>
                 
                 {/* Interactive Slider Input (Invisible overlay) */}
                 <input 
                    type="range" 
                    min="0" 
                    max="10" 
                    step="0.1" 
                    value={score} 
                    onChange={(e) => onChange && onChange(parseFloat(e.target.value))}
                    disabled={!isEditing}
                    className={`absolute inset-0 w-full h-full opacity-0 cursor-pointer ${!isEditing ? 'pointer-events-none' : ''}`}
                 />
                 
                 {/* Thumb Visual (Moves with score) */}
                 <div 
                    className="absolute h-4 w-4 rounded-full bg-white shadow-lg border-2 border-slate-900 transition-all duration-100 pointer-events-none"
                    style={{ left: `calc(${(score / 10) * 100}% - 8px)` }}
                 ></div>
             </div>
             
             {!score && (
                 <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-[1px] flex items-center justify-center rounded-xl">
                     <div className="text-xs text-slate-400 font-medium">Not Rated</div>
                 </div>
             )}
        </div>
    )
}

// --- ALGORITHMIC RING ---
const AlgoRing = ({ value, label, type, breakdown }: { value: number; label: string; type: 'Athletic' | 'Academic', breakdown?: any }) => {
    const data = [{ name: 'Score', value: value }, { name: 'Rest', value: 10 - value }];
    const color = type === 'Athletic' ? '#10b981' : '#3b82f6'; // Emerald vs Blue

    return (
        <div className="relative bg-slate-900 border border-slate-800 rounded-xl p-2 flex flex-col items-center justify-center group cursor-help transition-colors hover:border-slate-700">
            <div className="h-14 w-14 relative">
                <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie data={data} innerRadius={18} outerRadius={24} startAngle={90} endAngle={-270} dataKey="value" stroke="none">
                        <Cell fill={color} />
                        <Cell fill="#1e293b" />
                    </Pie>
                </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-sm font-bold text-white">{value}</span>
                </div>
            </div>
            <div className="mt-1 text-[9px] uppercase font-bold text-slate-500">{label}</div>
            
            {/* HOVER EXPLAINER */}
            <ScoreExplainer breakdown={breakdown} type={type} score={value} />
        </div>
    );
};

export const ScoreCard: React.FC<ScoreCardProps> = ({ scores, onChange, isEditing = false }) => {
  return (
    <div className="grid grid-cols-4 gap-3 w-full">
      {/* 1. THE EYE TEST (Takes 2 Cols) */}
      <EyeTestControl 
        value={scores.eyeTest} 
        isEditing={true} // Always allow editing the eye test for quick feedback
        onChange={(val) => onChange && onChange('eyeTest', val)}
      />

      {/* 2. AUTOMATED SCORES (Takes 1 Col each) */}
      <AlgoRing 
        value={scores.athletic} 
        label="Algorithm" 
        type="Athletic" 
        breakdown={scores.athleticBreakdown}
      />
      <AlgoRing 
        value={scores.academic} 
        label="Academic" 
        type="Academic" 
        breakdown={scores.academicBreakdown}
      />
    </div>
  );
};
