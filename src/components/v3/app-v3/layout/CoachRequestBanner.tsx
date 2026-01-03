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
}

export const CoachRequestBanner: React.FC<CoachRequestBannerProps> = ({
    filters,
    onClear,
}) => {
    const activeFilterKeys = Object.keys(filters).filter(k => k !== 'summary');

    return (
        <div className="bg-indigo-600 text-white px-6 py-3 flex items-center justify-between animate-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
                <Sparkles className="text-indigo-200" size={18} />
                <div className="text-sm">
                    <span className="font-bold opacity-80 uppercase tracking-wider text-xs mr-2">
                        Coach Request Active:
                    </span>
                    <span className="font-bold">"{filters.summary}"</span>
                    <span className="mx-2 opacity-50">•</span>
                    <span className="opacity-80 text-xs">
                        Filtering by {activeFilterKeys.join(', ')}
                    </span>
                </div>
            </div>
            <button
                onClick={onClear}
                className="flex items-center gap-1 text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full transition-colors font-bold"
            >
                <XCircle size={14} /> Clear Request
            </button>
        </div>
    );
};
