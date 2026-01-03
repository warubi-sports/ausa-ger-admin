
import React from 'react';
import { Info } from 'lucide-react';

interface InfoTooltipProps {
    text: string;
    side?: 'top' | 'bottom' | 'left' | 'right';
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({ text, side = 'top' }) => {
    return (
        <div className="group relative inline-flex items-center ml-1.5 cursor-help z-10">
            <Info size={12} className="text-slate-600 hover:text-indigo-400 transition-colors" strokeWidth={2.5} />
            <div className={`absolute ${side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'} left-1/2 -translate-x-1/2 w-48 bg-slate-900 border border-slate-700 text-slate-300 text-[10px] p-2.5 rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none z-50 leading-relaxed text-center font-normal tracking-normal normal-case`}>
                {text}
                <div className={`absolute left-1/2 -translate-x-1/2 border-4 border-transparent ${side === 'top' ? 'top-full border-t-slate-700' : 'bottom-full border-b-slate-700'}`}></div>
            </div>
        </div>
    );
};
