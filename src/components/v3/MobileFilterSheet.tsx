/**
 * MobileFilterSheet - Bottom sheet with filter options
 *
 * Features:
 * - Sport filter (Soccer, Golf, Tennis)
 * - Status filter (Active, Placed, etc.)
 * - Readiness filter (Ready, Almost, Incomplete)
 * - Swipe-to-dismiss gesture (future)
 */

import React from 'react';
import { X } from 'lucide-react';

interface MobileFilterSheetProps {
    isOpen: boolean;
    onClose: () => void;
    activeSport: string;
    onSportChange: (sport: string) => void;
    readinessFilter: 'All' | 'Ready' | 'Almost' | 'Incomplete';
    onReadinessChange: (filter: 'All' | 'Ready' | 'Almost' | 'Incomplete') => void;
}

export const MobileFilterSheet: React.FC<MobileFilterSheetProps> = ({
    isOpen,
    onClose,
    activeSport,
    onSportChange,
    readinessFilter,
    onReadinessChange,
}) => {
    const sports = ['All', 'Soccer', 'Golf', 'Tennis'];
    const readinessOptions: Array<'All' | 'Ready' | 'Almost' | 'Incomplete'> = [
        'All',
        'Ready',
        'Almost',
        'Incomplete',
    ];

    const handleBackdropClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    return (
        <div
            className={`mobile-filter-sheet ${isOpen ? 'mobile-filter-sheet--open' : ''}`}
            onClick={handleBackdropClick}
        >
            <div className="mobile-filter-sheet__backdrop" onClick={onClose} />

            <div className="mobile-filter-sheet__content">
                {/* Handle */}
                <div className="mobile-filter-sheet__handle" />

                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <h2 className="mobile-filter-sheet__title">Filters</h2>
                    <button
                        onClick={onClose}
                        className="mobile-header__action"
                        aria-label="Close filters"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Sport Filter */}
                <div className="mobile-filter-sheet__section">
                    <h3 className="mobile-filter-sheet__section-title">Sport</h3>
                    <div className="mobile-filter-sheet__chips">
                        {sports.map((sport) => (
                            <button
                                key={sport}
                                onClick={() => {
                                    onSportChange(sport);
                                }}
                                className={`mobile-filter-sheet__chip ${
                                    activeSport === sport ? 'mobile-filter-sheet__chip--active' : ''
                                }`}
                            >
                                {sport}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Readiness Filter */}
                <div className="mobile-filter-sheet__section">
                    <h3 className="mobile-filter-sheet__section-title">Profile Readiness</h3>
                    <div className="mobile-filter-sheet__chips">
                        {readinessOptions.map((option) => (
                            <button
                                key={option}
                                onClick={() => {
                                    onReadinessChange(option);
                                }}
                                className={`mobile-filter-sheet__chip ${
                                    readinessFilter === option ? 'mobile-filter-sheet__chip--active' : ''
                                }`}
                            >
                                {option === 'All' ? 'All Athletes' : option}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Apply Button */}
                <button
                    onClick={onClose}
                    className="w-full mt-4 py-3 bg-[var(--fm-pink)] text-white font-semibold rounded-lg"
                >
                    Apply Filters
                </button>
            </div>
        </div>
    );
};
