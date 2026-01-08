/**
 * QuickFilterBar - Filter bar above the athlete table
 *
 * Provides 6 quick filters: Sport, Position, Budget, Status, Eligibility, Gender
 */

import React from 'react';
import { Plus } from 'lucide-react';
import { POSITION_GROUPS } from '../hooks/useAppV3Filters';
import { Row } from '../../../ui';

// Status options from Athlete type
const STATUS_OPTIONS = [
    'All',
    'Building Profile',
    'Ready to Promote',
    'Indecisive',
    'Placed',
    'Unresponsive',
    'Lost'
];

// Eligibility options
const ELIGIBILITY_OPTIONS = ['All', 'Green', 'Yellow', 'Red'];

// Gender options
const GENDER_OPTIONS = ['All', 'Male', 'Female'];

// Sport options
const SPORT_OPTIONS = ['All', 'Soccer', 'Golf', 'Tennis', 'Volleyball'];

interface QuickFilterBarProps {
    // Sport filter
    activeSport: string;
    onSportChange: (sport: string) => void;
    // Position filter
    activePosition: string;
    onPositionChange: (position: string) => void;
    // Budget filter (range)
    budgetRange: [number, number];
    budgetMax: number;
    onBudgetChange: (range: [number, number]) => void;
    // Status filter
    statusFilter: string;
    onStatusChange: (status: string) => void;
    // Eligibility filter
    eligibilityFilter: string;
    onEligibilityChange: (eligibility: string) => void;
    // Gender filter
    genderFilter: string;
    onGenderChange: (gender: string) => void;
    // Counts
    filteredCount: number;
    totalCount: number;
}

export const QuickFilterBar: React.FC<QuickFilterBarProps> = ({
    activeSport,
    onSportChange,
    activePosition,
    onPositionChange,
    budgetRange,
    budgetMax,
    onBudgetChange,
    statusFilter,
    onStatusChange,
    eligibilityFilter,
    onEligibilityChange,
    genderFilter,
    onGenderChange,
    filteredCount,
    totalCount,
}) => {
    const formatBudget = (val: number) => {
        if (val >= 1000) return `$${Math.round(val / 1000)}k`;
        return `$${val}`;
    };

    return (
        <div className="quick-filter-bar">
            {/* Sport Pills */}
            <div className="filter-group">
                <span className="filter-label">Sport</span>
                <Row gap="xs" className="filter-pills">
                    {SPORT_OPTIONS.map(sport => (
                        <button
                            key={sport}
                            onClick={() => onSportChange(sport)}
                            className={`filter-pill ${activeSport === sport ? 'filter-pill--active' : ''}`}
                        >
                            {sport}
                        </button>
                    ))}
                </Row>
            </div>

            {/* Position Pills */}
            <div className="filter-group">
                <span className="filter-label">Position</span>
                <Row gap="xs" className="filter-pills">
                    {['All', ...Object.keys(POSITION_GROUPS)].map(pos => (
                        <button
                            key={pos}
                            onClick={() => onPositionChange(pos)}
                            className={`filter-pill ${activePosition === pos ? 'filter-pill--active' : ''}`}
                        >
                            {pos}
                        </button>
                    ))}
                </Row>
            </div>

            {/* Budget Range Slider */}
            <div className="filter-group filter-group--budget">
                <span className="filter-label">Budget</span>
                <div className="budget-slider">
                    <span className="budget-value">{formatBudget(budgetRange[0])}</span>
                    <input
                        type="range"
                        min={0}
                        max={budgetMax}
                        step={1000}
                        value={budgetRange[0]}
                        onChange={(e) => onBudgetChange([parseInt(e.target.value), budgetRange[1]])}
                        className="range-input range-input--min"
                    />
                    <input
                        type="range"
                        min={0}
                        max={budgetMax}
                        step={1000}
                        value={budgetRange[1]}
                        onChange={(e) => onBudgetChange([budgetRange[0], parseInt(e.target.value)])}
                        className="range-input range-input--max"
                    />
                    <span className="budget-value">{formatBudget(budgetRange[1])}</span>
                </div>
            </div>

            {/* Status Dropdown */}
            <div className="filter-group">
                <span className="filter-label">Status</span>
                <select
                    value={statusFilter}
                    onChange={(e) => onStatusChange(e.target.value)}
                    className="filter-select"
                >
                    {STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                    ))}
                </select>
            </div>

            {/* Eligibility Dropdown */}
            <div className="filter-group">
                <span className="filter-label">Eligibility</span>
                <select
                    value={eligibilityFilter}
                    onChange={(e) => onEligibilityChange(e.target.value)}
                    className="filter-select"
                >
                    {ELIGIBILITY_OPTIONS.map(elig => (
                        <option key={elig} value={elig}>{elig}</option>
                    ))}
                </select>
            </div>

            {/* Gender Dropdown */}
            <div className="filter-group">
                <span className="filter-label">Gender</span>
                <select
                    value={genderFilter}
                    onChange={(e) => onGenderChange(e.target.value)}
                    className="filter-select"
                >
                    {GENDER_OPTIONS.map(g => (
                        <option key={g} value={g}>{g}</option>
                    ))}
                </select>
            </div>

            {/* Add Filter Button (Phase 2 - disabled) */}
            <button className="add-filter-btn" disabled title="Coming soon">
                <Plus size={14} /> Add Filter
            </button>

            {/* Athlete Count */}
            <div className="filter-count">
                <span className="filter-count__number">{filteredCount}</span>
                <span className="filter-count__label">of {totalCount}</span>
            </div>
        </div>
    );
};
