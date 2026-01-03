
import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { SeasonStat } from './types';

interface StatsTimelineProps {
  history: SeasonStat[];
  color?: string;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-slate-900 border border-slate-700 p-3 rounded-lg shadow-xl text-xs">
        <p className="font-bold text-white mb-1">{data.season} - {data.team}</p>
        <p className="text-slate-400">{data.league} ({data.level})</p>
        <div className="my-2 h-px bg-slate-800"></div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            <span className="text-indigo-400">Matches:</span> <span className="text-white text-right">{data.games}</span>
            <span className="text-indigo-400">Starts:</span> <span className="text-white text-right">{data.starts}</span>
            <span className="text-emerald-400">Minutes:</span> <span className="text-white text-right">{data.minutes}'</span>
            {(data.goals > 0 || data.assists > 0) && (
                <>
                    <span className="text-amber-400">G/A:</span> <span className="text-white text-right">{data.goals} / {data.assists}</span>
                </>
            )}
             {(data.cleanSheets !== undefined) && (
                <>
                    <span className="text-blue-400">Clean Sheets:</span> <span className="text-white text-right">{data.cleanSheets}</span>
                </>
            )}
        </div>
      </div>
    );
  }
  return null;
};

export const StatsTimeline: React.FC<StatsTimelineProps> = ({ history }) => {
  if (!history || history.length === 0) return null;

  // Reverse if needed to show chronological left to right
  const sortedHistory = [...history].sort((a, b) => {
      // Simple sort by season string year assuming format YY/YY or YYYY
      const getYear = (s: string) => parseInt(s.substring(0, 2));
      return getYear(a.season) - getYear(b.season);
  });

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={sortedHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
          <XAxis 
            dataKey="season" 
            tick={{ fill: '#94a3b8', fontSize: 10 }} 
            axisLine={false} 
            tickLine={false} 
          />
          <YAxis 
            yAxisId="left" 
            tick={{ fill: '#94a3b8', fontSize: 10 }} 
            axisLine={false} 
            tickLine={false} 
          />
          <YAxis 
            yAxisId="right" 
            orientation="right" 
            tick={{ fill: '#94a3b8', fontSize: 10 }} 
            axisLine={false} 
            tickLine={false} 
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }} />
          <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
          
          <Bar yAxisId="left" dataKey="games" name="Games" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={20} />
          <Bar yAxisId="right" dataKey="minutes" name="Minutes" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
