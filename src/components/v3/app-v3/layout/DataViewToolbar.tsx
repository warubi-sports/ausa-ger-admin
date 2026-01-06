/**
 * DataViewToolbar - FM-Style Tab Navigation
 *
 * Clean Football Manager-inspired toolbar using toolbar__* CSS system.
 * All spacing via CSS variables for consistency.
 */

import React from 'react';
import { LayoutList, Columns3, Info } from 'lucide-react';
import { Cohort } from '../../types';

interface DataViewToolbarProps {
    activeCohort: Cohort;
    isGroupedByStatus: boolean;
    onCohortChange: (cohort: Cohort) => void;
    onToggleGrouping: () => void;
}

export const DataViewToolbar: React.FC<DataViewToolbarProps> = ({
    activeCohort,
    isGroupedByStatus,
    onCohortChange,
    onToggleGrouping,
}) => {
    return (
        <div className="toolbar">
            {/* Cohort Tabs */}
            <div className="toolbar__tabs">
                <CohortTab
                    label="2026"
                    value="2026"
                    isActive={activeCohort === '2026'}
                    onClick={() => onCohortChange('2026')}
                />
                <CohortTab
                    label="2025"
                    value="2025"
                    isActive={activeCohort === '2025'}
                    onClick={() => onCohortChange('2025')}
                />
                <CohortTab
                    label="Historic"
                    value="Historic"
                    isActive={activeCohort === 'Historic'}
                    onClick={() => onCohortChange('Historic')}
                />
                <CohortTab
                    label="Unassigned"
                    value="Unassigned"
                    isActive={activeCohort === 'Unassigned'}
                    onClick={() => onCohortChange('Unassigned')}
                />
            </div>

            {/* Right Side Controls */}
            <div className="toolbar__controls">
                {/* Keyboard Hints */}
                <div className="toolbar__hints">
                    <Info size={12} />
                    <span>Double-click to edit</span>
                    <span className="toolbar__hint-divider">|</span>
                    <span>Shift+Click to multi-sort</span>
                </div>

                {/* View Toggle */}
                <div className="toolbar__toggle">
                    <button
                        onClick={() => isGroupedByStatus && onToggleGrouping()}
                        className={`toolbar__toggle-btn ${!isGroupedByStatus ? 'toolbar__toggle-btn--active' : ''}`}
                    >
                        <LayoutList size={14} />
                        List
                    </button>
                    <button
                        onClick={() => !isGroupedByStatus && onToggleGrouping()}
                        className={`toolbar__toggle-btn ${isGroupedByStatus ? 'toolbar__toggle-btn--active' : ''}`}
                    >
                        <Columns3 size={14} />
                        Pipeline
                    </button>
                </div>
            </div>
        </div>
    );
};

/* ============================================
   CohortTab - FM-Style Tab Button
   ============================================ */
interface CohortTabProps {
    label: string;
    value: Cohort;
    isActive: boolean;
    onClick: () => void;
}

const CohortTab: React.FC<CohortTabProps> = ({
    label,
    isActive,
    onClick,
}) => {
    return (
        <button
            onClick={onClick}
            className={`toolbar__tab ${isActive ? 'toolbar__tab--active' : ''}`}
        >
            {label}
        </button>
    );
};
