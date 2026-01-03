/**
 * ProjectionSection - Projected trajectory with chart and stats comparison
 *
 * Shows projection chart and aggregated stats comparison table.
 */

import React from 'react';
import { TrendingUp } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Athlete } from '../../types';
import { AggregateStats } from '../useFutureCastingState';
import { StatRow } from '../FutureCastingStats';

interface ProjectionSectionProps {
    projection: {
        probability: number;
        trajectory: string;
        minutes: number;
    };
    leftAthlete: Athlete;
    rightAthlete: Athlete;
    chartData: Array<{ name: string; alumni: number; prospect: number | null }>;
    preCollegeAggs: { left: AggregateStats; right: AggregateStats } | null;
    collegeAggs: AggregateStats | null;
    isGK: boolean;
}

export const ProjectionSection: React.FC<ProjectionSectionProps> = ({
    projection,
    leftAthlete,
    rightAthlete,
    chartData,
    preCollegeAggs,
    collegeAggs,
    isGK
}) => (
    <div className="grid grid-cols-3 gap-4">
        {/* Chart Section */}
        <div className="col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 relative overflow-hidden">
            {/* Glow effect */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-teal-500/5 rounded-full blur-3xl" />

            <div className="relative flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-teal-500/20 flex items-center justify-center">
                        <TrendingUp className="w-3 h-3 text-teal-400" />
                    </div>
                    <div>
                        <h3 className="text-xs font-bold text-white">Projected Trajectory</h3>
                        <p className="text-[10px] text-slate-500 mt-0.5 max-w-sm">
                            Based on a {projection.probability}% statistical match, {leftAthlete.firstName} projects as a{' '}
                            <span className="text-teal-400 font-semibold">{projection.trajectory}</span> at the{' '}
                            {rightAthlete.collegeCareer?.conferenceLevel || 'collegiate'} level.
                        </p>
                    </div>
                </div>
                <div className="text-right">
                    <div className="text-2xl font-black text-teal-400 tracking-tight">{projection.minutes}'</div>
                    <div className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Proj. Freshman Mins</div>
                </div>
            </div>

            <div className="h-36 w-full bg-slate-950/50 rounded-lg border border-slate-800 p-2">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                        <defs>
                            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.4} />
                                <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                        <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} width={30} />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: '#0f172a',
                                border: '1px solid #334155',
                                borderRadius: '6px',
                                fontSize: '10px'
                            }}
                        />
                        <Area
                            type="monotone"
                            dataKey="alumni"
                            stroke="#f59e0b"
                            strokeWidth={2}
                            fill="url(#chartGradient)"
                            name="Alumni Path"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>

        {/* Stats Comparison Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="grid grid-cols-3 bg-slate-950 p-2 border-b border-slate-800">
                <span className="text-[9px] font-bold text-teal-400 uppercase tracking-widest text-center">You</span>
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest text-center">Metric</span>
                <span className="text-[9px] font-bold text-amber-400 uppercase tracking-widest text-center">Match</span>
            </div>
            <div className="p-3 space-y-0">
                {preCollegeAggs && (
                    <>
                        <StatRow label="Total Minutes" left={preCollegeAggs.left.minutes} right={collegeAggs?.minutes || preCollegeAggs.right.minutes} />
                        <StatRow label="Games Started" left={preCollegeAggs.left.starts} right={collegeAggs?.starts || preCollegeAggs.right.starts} />
                        {isGK ? (
                            <>
                                <StatRow label="Clean Sheets" left={preCollegeAggs.left.cleanSheets} right={collegeAggs?.cleanSheets || preCollegeAggs.right.cleanSheets} highlight />
                                <StatRow label="Goals Conceded" left={preCollegeAggs.left.conceded} right={collegeAggs?.conceded || preCollegeAggs.right.conceded} inverse />
                            </>
                        ) : (
                            <>
                                <StatRow label="Total Goals" left={preCollegeAggs.left.goals} right={collegeAggs?.goals || preCollegeAggs.right.goals} highlight />
                                <StatRow label="Total Assists" left={preCollegeAggs.left.assists} right={collegeAggs?.assists || preCollegeAggs.right.assists} highlight />
                            </>
                        )}
                    </>
                )}
            </div>
        </div>
    </div>
);
