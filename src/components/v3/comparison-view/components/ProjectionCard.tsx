/**
 * ProjectionCard - Athlete trajectory projection with chart
 *
 * Shows projected freshman minutes based on alumni comparison.
 */

import React from 'react';
import { TrendingUp } from 'lucide-react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    Tooltip,
    CartesianGrid,
} from 'recharts';
import { StatComparisonTable } from './StatComponents';

interface ProjectionData {
    probability: number;
    trajectory: string;
    minutes: number;
}

interface ChartDataPoint {
    name: string;
    alumni: number;
    prospect: number | null;
}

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

interface ProjectionCardProps {
    projection: ProjectionData;
    chartData: ChartDataPoint[];
    leftStats: AggregatedStats;
    rightStats: AggregatedStats;
    leftFirstName: string;
    conferenceLevel?: string;
    isGK: boolean;
}

export const ProjectionCard: React.FC<ProjectionCardProps> = ({
    projection,
    chartData,
    leftStats,
    rightStats,
    leftFirstName,
    conferenceLevel,
    isGK,
}) => {
    return (
        <div className="grid grid-cols-3 gap-6">
            {/* CHART & CONTEXT */}
            <div className="col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
                <div className="flex justify-between items-start mb-6">
                    <div>
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <TrendingUp className="text-emerald-400" size={20} /> Projected Trajectory
                        </h3>
                        <p className="text-slate-400 text-sm mt-1">
                            Based on a {projection.probability}% statistical match, {leftFirstName} projects
                            as a <strong>{projection.trajectory}</strong> at the {conferenceLevel} level.
                        </p>
                    </div>
                    <div className="text-right">
                        <div className="text-3xl font-mono font-bold text-emerald-400">
                            {projection.minutes}'
                        </div>
                        <div className="text-[10px] uppercase font-bold text-slate-500">
                            Proj. Freshman Mins
                        </div>
                    </div>
                </div>

                <div className="h-48 w-full bg-slate-950/30 rounded-xl border border-slate-800/50 p-2">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id="colorAlumni" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                            <XAxis
                                dataKey="name"
                                tick={{ fill: '#64748b', fontSize: 10 }}
                                axisLine={false}
                                tickLine={false}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#0f172a',
                                    border: '1px solid #334155',
                                    fontSize: '12px',
                                    color: '#fff',
                                }}
                            />
                            <Area
                                type="monotone"
                                dataKey="alumni"
                                stroke="#f59e0b"
                                fillOpacity={1}
                                fill="url(#colorAlumni)"
                                strokeWidth={2}
                                name="Alumni Path"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* HEAD-TO-HEAD STATS */}
            <div className="col-span-1 flex flex-col gap-4">
                <StatComparisonTable leftStats={leftStats} rightStats={rightStats} isGK={isGK} />
            </div>
        </div>
    );
};
