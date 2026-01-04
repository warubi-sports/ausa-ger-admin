/**
 * CoachRequestBanner - Shows active AI coach search filters
 *
 * Displays when magic search is active with a summary of the filters
 * and a button to clear them.
 */

import React from 'react';
import { Sparkles, XCircle } from 'lucide-react';
import { CoachRequestFilters } from '../../types';

interface CoachRequestBannerProps {
    filters: CoachRequestFilters;
    onClear: () => void;
    resultCount?: number;
}

export const CoachRequestBanner: React.FC<CoachRequestBannerProps> = ({
    filters,
    onClear,
    resultCount,
}) => {
    const activeFilterKeys = Object.keys(filters).filter(k => k !== 'summary');

    return (
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white px-8 py-3 flex items-center justify-between animate-in slide-in-from-top-2 shadow-lg">
            <div className="flex items-center gap-3">
                <div className="p-1.5 bg-white/20 rounded-lg">
                    <Sparkles className="text-indigo-100" size={16} />
                </div>
                <div className="text-sm">
                    <span className="font-bold opacity-80 uppercase tracking-wider text-xs mr-2">
                        AI Search Active:
                    </span>
                    <span className="font-bold">"{filters.summary}"</span>
                    {activeFilterKeys.length > 0 && (
                        <>
                            <span className="mx-2 opacity-50">•</span>
                            <span className="opacity-80 text-xs">
                                Filtering by {activeFilterKeys.join(', ')}
                            </span>
                        </>
                    )}
                </div>
                {/* Result count badge */}
                {resultCount !== undefined && (
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                        resultCount === 0 ? 'bg-red-500/30 text-red-100' : 'bg-emerald-500/30 text-emerald-100'
                    }`}>
                        {resultCount} match{resultCount !== 1 ? 'es' : ''}
                    </span>
                )}
            </div>
            <button
                onClick={onClear}
                aria-label="Clear AI search filters"
                className="flex items-center gap-1.5 text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg transition-all font-bold hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-white/50 focus:ring-offset-2 focus:ring-offset-indigo-600"
            >
                <XCircle size={14} /> Clear
            </button>
        </div>
    );
};
