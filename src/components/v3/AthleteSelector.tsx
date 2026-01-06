/**
 * AthleteSelector - Searchable dropdown for player selection
 *
 * Features:
 * - Fuzzy search with Fuse.js (typo-tolerant)
 * - Position badges and athletic scores
 * - Keyboard navigation (↑↓ arrows, Enter, Escape)
 * - FM-style theming (cyan/amber variants)
 */

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Search, ChevronDown, X, Star } from 'lucide-react';
import Fuse from 'fuse.js';
import { Athlete } from './types';

interface AthleteSelectorProps {
    athletes: Athlete[];
    value: string;
    onChange: (id: string) => void;
    placeholder?: string;
    variant: 'prospect' | 'match';
    filterFn?: (a: Athlete) => boolean;
}

export const AthleteSelector: React.FC<AthleteSelectorProps> = ({
    athletes,
    value,
    onChange,
    placeholder = 'Search athlete...',
    variant,
    filterFn,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [highlightedIndex, setHighlightedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Apply filter if provided (e.g., only Placed athletes for match side)
    const filteredAthletes = useMemo(() => {
        return filterFn ? athletes.filter(filterFn) : athletes;
    }, [athletes, filterFn]);

    // Configure Fuse.js for fuzzy search
    const fuse = useMemo(() => new Fuse(filteredAthletes, {
        keys: ['fullName', 'position.primary'],
        threshold: 0.4, // 0 = exact, 1 = match anything
        includeMatches: true,
        ignoreLocation: true,
    }), [filteredAthletes]);

    // Search results - show all if empty query, otherwise fuzzy search
    const searchResults = useMemo(() => {
        if (!query.trim()) {
            return filteredAthletes.slice(0, 100); // Limit for performance
        }
        return fuse.search(query).map(r => r.item).slice(0, 50);
    }, [query, fuse, filteredAthletes]);

    // Get selected athlete
    const selectedAthlete = useMemo(() => {
        return athletes.find(a => a.id === value);
    }, [athletes, value]);

    // Handle keyboard navigation
    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (!isOpen) {
            if (e.key === 'Enter' || e.key === 'ArrowDown') {
                setIsOpen(true);
                e.preventDefault();
            }
            return;
        }

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setHighlightedIndex(i => Math.min(i + 1, searchResults.length - 1));
                break;
            case 'ArrowUp':
                e.preventDefault();
                setHighlightedIndex(i => Math.max(i - 1, 0));
                break;
            case 'Enter':
                e.preventDefault();
                if (searchResults[highlightedIndex]) {
                    onChange(searchResults[highlightedIndex].id);
                    setIsOpen(false);
                    setQuery('');
                }
                break;
            case 'Escape':
                setIsOpen(false);
                setQuery('');
                break;
        }
    }, [isOpen, searchResults, highlightedIndex, onChange]);

    // Scroll highlighted item into view
    useEffect(() => {
        if (listRef.current && isOpen) {
            const highlighted = listRef.current.children[highlightedIndex] as HTMLElement;
            if (highlighted) {
                highlighted.scrollIntoView({ block: 'nearest' });
            }
        }
    }, [highlightedIndex, isOpen]);

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
                setQuery('');
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Focus input when dropdown opens
    useEffect(() => {
        if (isOpen && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isOpen]);

    // Reset highlight when query changes
    useEffect(() => {
        setHighlightedIndex(0);
    }, [query]);

    // Get position badge color
    const getPositionClass = (position: string) => {
        const pos = position?.toUpperCase() || '';
        if (['GK', 'GOALKEEPER'].includes(pos)) return 'comp__athlete-selector-badge--gk';
        if (['CB', 'LB', 'RB', 'LWB', 'RWB', 'SW'].includes(pos)) return 'comp__athlete-selector-badge--def';
        if (['CM', 'CDM', 'CAM', 'RM', 'LM', 'DM', 'AM'].includes(pos)) return 'comp__athlete-selector-badge--mid';
        if (['ST', 'CF', 'LW', 'RW', 'SS'].includes(pos)) return 'comp__athlete-selector-badge--fwd';
        return '';
    };

    const isProspect = variant === 'prospect';

    return (
        <div
            ref={containerRef}
            className={`comp__athlete-selector ${isProspect ? 'comp__athlete-selector--prospect' : 'comp__athlete-selector--match'}`}
        >
            {/* Trigger button / Selected display */}
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="comp__athlete-selector-trigger"
            >
                {selectedAthlete ? (
                    <span className="comp__athlete-selector-selected">
                        <span className={`comp__athlete-selector-badge ${getPositionClass(selectedAthlete.position?.primary || '')}`}>
                            {selectedAthlete.position?.primary || '?'}
                        </span>
                        <span className="comp__athlete-selector-name">{selectedAthlete.fullName}</span>
                    </span>
                ) : (
                    <span className="comp__athlete-selector-placeholder">{placeholder}</span>
                )}
                <ChevronDown
                    size={14}
                    className={`comp__athlete-selector-chevron ${isOpen ? 'comp__athlete-selector-chevron--open' : ''}`}
                />
            </button>

            {/* Dropdown */}
            {isOpen && (
                <div className="comp__athlete-selector-dropdown">
                    {/* Search input */}
                    <div className="comp__athlete-selector-search">
                        <Search size={14} className="comp__athlete-selector-search-icon" />
                        <input
                            ref={inputRef}
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Type to search..."
                            className="comp__athlete-selector-input"
                        />
                        {query && (
                            <button
                                onClick={() => setQuery('')}
                                className="comp__athlete-selector-clear"
                            >
                                <X size={12} />
                            </button>
                        )}
                    </div>

                    {/* Results list */}
                    <div ref={listRef} className="comp__athlete-selector-list">
                        {searchResults.length === 0 ? (
                            <div className="comp__athlete-selector-empty">
                                No athletes found
                            </div>
                        ) : (
                            searchResults.map((athlete, index) => (
                                <button
                                    key={athlete.id}
                                    type="button"
                                    onClick={() => {
                                        onChange(athlete.id);
                                        setIsOpen(false);
                                        setQuery('');
                                    }}
                                    className={`comp__athlete-selector-option ${
                                        index === highlightedIndex ? 'comp__athlete-selector-option--highlighted' : ''
                                    } ${athlete.id === value ? 'comp__athlete-selector-option--selected' : ''}`}
                                >
                                    {/* Position badge */}
                                    <span className={`comp__athlete-selector-badge ${getPositionClass(athlete.position?.primary || '')}`}>
                                        {athlete.position?.primary || '?'}
                                    </span>

                                    {/* Name */}
                                    <span className="comp__athlete-selector-option-name">
                                        {athlete.fullName}
                                    </span>

                                    {/* Status indicator (for match side) */}
                                    {athlete.status === 'Placed' && (
                                        <span className="comp__athlete-selector-placed">
                                            <Star size={10} /> Placed
                                        </span>
                                    )}

                                    {/* Athletic score */}
                                    {athlete.scores?.athletic != null && (
                                        <span className={`comp__athlete-selector-score ${
                                            athlete.scores.athletic >= 8 ? 'comp__athlete-selector-score--high' :
                                            athlete.scores.athletic >= 6 ? 'comp__athlete-selector-score--mid' : ''
                                        }`}>
                                            {athlete.scores.athletic.toFixed(1)}
                                        </span>
                                    )}

                                    {/* Cohort */}
                                    <span className="comp__athlete-selector-cohort">
                                        {athlete.cohort}
                                    </span>
                                </button>
                            ))
                        )}
                    </div>

                    {/* Result count */}
                    <div className="comp__athlete-selector-footer">
                        {searchResults.length} of {filteredAthletes.length} athletes
                    </div>
                </div>
            )}
        </div>
    );
};
