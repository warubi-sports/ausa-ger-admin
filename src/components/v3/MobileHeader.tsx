/**
 * MobileHeader - Fixed header with search for mobile devices
 *
 * Features:
 * - Prominent search bar (primary action)
 * - Filter button that opens bottom sheet
 * - Add athlete button
 * - 16px input font to prevent iOS zoom
 */

import React from 'react';
import { Search, Plus, SlidersHorizontal, Loader2 } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

interface MobileHeaderProps {
    searchQuery: string;
    onSearchChange: (query: string) => void;
    onSearchSubmit: (query: string) => void;
    onFilterOpen: () => void;
    onAddAthleteOpen: () => void;
    isMagicSearching?: boolean;
    hasActiveFilters?: boolean;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
    searchQuery,
    onSearchChange,
    onSearchSubmit,
    onFilterOpen,
    onAddAthleteOpen,
    isMagicSearching = false,
    hasActiveFilters = false,
}) => {
    return (
        <header className="mobile-header">
            {/* Logo */}
            <img
                src="/logo-ausa.png"
                alt="Athletes USA"
                className="mobile-header__logo"
            />

            {/* Search Input */}
            <div className="mobile-header__search">
                <Search size={16} className="mobile-header__search-icon" />
                <input
                    type="text"
                    placeholder="Search athletes..."
                    className="mobile-header__search-input"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && onSearchSubmit(searchQuery)}
                />
                {isMagicSearching && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <Loader2 size={16} className="animate-spin text-[var(--fm-pink)]" />
                    </div>
                )}
            </div>

            {/* Theme Toggle */}
            <ThemeToggle size="sm" className="mobile-header__action" />

            {/* Filter Button */}
            <button
                onClick={onFilterOpen}
                className={`mobile-header__action ${hasActiveFilters ? 'mobile-header__action--primary' : ''}`}
                aria-label="Open filters"
            >
                <SlidersHorizontal size={20} />
            </button>

            {/* Add Athlete Button */}
            <button
                onClick={onAddAthleteOpen}
                className="mobile-header__action mobile-header__action--primary"
                aria-label="Add athlete"
            >
                <Plus size={20} />
            </button>
        </header>
    );
};
