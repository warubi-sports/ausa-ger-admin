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
        <div className="col-span-2 bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)] rounded-lg overflow-hidden">
            {/* Header */}
            <div className="px-4 py-2.5 bg-[var(--fm-bg-tertiary)] border-b border-[var(--fm-border)] flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[var(--fm-pink)]" />
                    <span className="text-xs font-bold text-white uppercase tracking-wider">Projected Trajectory</span>
                </div>
                <div className="text-right">
                    <span className="text-lg font-black text-[var(--fm-cyan)]">{projection.minutes}'</span>
                    <span className="text-[9px] font-bold text-slate-500 ml-1">Proj. Mins</span>
                </div>
            </div>

            <div className="p-4">
                <p className="text-[10px] text-slate-400 mb-3 max-w-md">
                    Based on a {projection.probability}% statistical match, {leftAthlete.firstName} projects as a{' '}
                    <span className="text-[var(--fm-cyan)] font-semibold">{projection.trajectory}</span> at the{' '}
                    {rightAthlete.collegeCareer?.conferenceLevel || 'collegiate'} level.
                </p>

                <div className="h-32 w-full bg-[var(--fm-bg-primary)] rounded-lg border border-[var(--fm-border)] p-2">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#e91e63" stopOpacity={0.3} />
                                    <stop offset="100%" stopColor="#e91e63" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1c1c38" vertical={false} />
                            <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} width={25} />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#141428',
                                    border: '1px solid #2a2a4a',
                                    borderRadius: '4px',
                                    fontSize: '10px'
                                }}
                            />
                            <Area
                                type="monotone"
                                dataKey="alumni"
                                stroke="#e91e63"
                                strokeWidth={2}
                                fill="url(#chartGradient)"
                                name="Alumni Path"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>

        {/* Stats Comparison Table */}
        <div className="bg-[var(--fm-bg-secondary)] border border-[var(--fm-border)] rounded-lg overflow-hidden">
            <div className="grid grid-cols-3 bg-[var(--fm-bg-tertiary)] p-2 border-b border-[var(--fm-border)]">
                <span className="text-[9px] font-bold text-[var(--fm-cyan)] uppercase tracking-widest text-center">You</span>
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
