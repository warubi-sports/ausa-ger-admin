/**
 * CoachRequestBanner - FM-Style AI Search Notification Banner
 *
 * Premium banner showing active AI search filters with pink accent styling.
 * Uses search__* CSS classes for consistent FM design.
 */

import React from 'react';
import { Sparkles, X } from 'lucide-react';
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

    // Determine badge variant
    const getBadgeClass = (): string => {
        if (resultCount === undefined) return '';
        return resultCount === 0 ? 'search__badge--empty' : 'search__badge--success';
    };

    return (
        <div className="search__banner">
            {/* Left content: icon + text + badge */}
            <div className="search__content">
                {/* Sparkle icon */}
                <div className="search__icon">
                    <Sparkles size={16} strokeWidth={2.5} />
                </div>

                {/* Text content */}
                <div className="search__text">
                    <span className="search__label">AI Search Active:</span>
                    <span className="search__query">
                        "<span className="search__query-value">{filters.summary}</span>"
                    </span>

                    {activeFilterKeys.length > 0 && (
                        <>
                            <span className="search__separator">•</span>
                            <span className="search__filters">
                                Filtering by {activeFilterKeys.join(', ')}
                            </span>
                        </>
                    )}
                </div>

                {/* Result count badge */}
                {resultCount !== undefined && (
                    <span className={`search__badge ${getBadgeClass()}`}>
                        {resultCount} match{resultCount !== 1 ? 'es' : ''}
                    </span>
                )}
            </div>

            {/* Clear button */}
            <button
                onClick={onClear}
                aria-label="Clear AI search filters"
                className="search__btn"
            >
                <X size={14} className="search__btn-icon" />
                Clear
            </button>
        </div>
    );
};
