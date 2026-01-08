/**
 * CellRenderer - Dynamic cell rendering for AppV3 DataGrid
 *
 * Handles all column-specific cell rendering including:
 * - Edit mode with inline inputs
 * - Read mode with formatted display
 * - Links, badges, scores, and special components
 */

import React from 'react';
import {
    Youtube, Briefcase, Instagram, Globe, Hash, User, Sparkles
} from 'lucide-react';
import { Athlete } from '../../types';
import { ColumnId, ColumnDef, ALL_COLUMNS } from '../config/columns';
import { DataHealthRing } from '../../DataHealthRing';
import { getAge, getEditPath, getInitialEditValue } from '../helpers';
import { StarRating, PositionBadge } from '../../ui';

interface EditingCell {
    id: string;
    colId: string;
    value: any;
}

interface CellRendererProps {
    athlete: Athlete;
    columnId: ColumnId;
    editingCell: EditingCell | null;
    setEditingCell: (cell: EditingCell | null) => void;
    onCellCommit: (id: string, path: string, value: any) => void;
    onOpenDrawer: (athlete: Athlete, field?: string | null) => void;
}

export const CellRenderer: React.FC<CellRendererProps> = ({
    athlete,
    columnId,
    editingCell,
    setEditingCell,
    onCellCommit,
    onOpenDrawer,
}) => {
    // --- EDIT MODE ---
    if (editingCell?.id === athlete.id && editingCell?.colId === columnId) {
        const colDef = ALL_COLUMNS.find(c => c.id === columnId);
        const path = getEditPath(columnId);

        // Select dropdown for select types
        if (colDef?.type === 'select' && colDef.options) {
            return (
                <select
                    autoFocus
                    className="w-full bg-slate-950 border border-indigo-500 rounded px-2 py-1 text-white text-xs outline-none shadow-lg appearance-none cursor-pointer"
                    value={editingCell.value}
                    onChange={(e) => onCellCommit(athlete.id, path, e.target.value)}
                    onBlur={() => onCellCommit(athlete.id, path, editingCell.value)}
                >
                    {colDef.options.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                    ))}
                </select>
            );
        }

        const isNumber = colDef?.type === 'number';

        return (
            <input
                autoFocus
                type={isNumber ? "number" : "text"}
                className="w-full bg-slate-950 border border-indigo-500 rounded px-2 py-1 text-white text-xs outline-none shadow-lg"
                value={editingCell.value}
                onChange={(e) => setEditingCell({
                    ...editingCell,
                    value: isNumber ? parseFloat(e.target.value) : e.target.value
                })}
                onBlur={() => onCellCommit(athlete.id, path, editingCell.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') onCellCommit(athlete.id, path, editingCell.value);
                    if (e.key === 'Escape') setEditingCell(null);
                }}
            />
        );
    }

    // --- READ MODE ---
    const colDef = ALL_COLUMNS.find(c => c.id === columnId);
    const canEdit = colDef?.editable;

    const onDoubleClick = canEdit ? () => {
        const initialVal = getInitialEditValue(athlete, columnId);
        setEditingCell({ id: athlete.id, colId: columnId, value: initialVal || '' });
    } : undefined;

    const cellClass = canEdit
        ? "cursor-text hover:bg-slate-800/50 rounded px-1 -mx-1 transition-colors border border-transparent hover:border-slate-700"
        : "";

    // Column-specific renderers
    switch (columnId) {
        case 'match_score':
            return <MatchScoreCell score={athlete.matchScore || 0} />;

        case 'readiness_score':
            return (
                <DataHealthRing
                    athlete={athlete}
                    size="sm"
                    interactive={true}
                    onFix={(field) => onOpenDrawer(athlete, field)}
                    onUpdate={async (dbField, value) => {
                        await onCellCommit(athlete.id, dbField, value);
                    }}
                />
            );

        case 'status':
            return (
                <StatusBadgeCell
                    status={athlete.status}
                    onDoubleClick={onDoubleClick}
                />
            );

        case 'eligibility':
            return <EligibilityCell eligibility={athlete.eligibility} />;

        case 'scores_composite':
            return (
                <ScoresCompositeCell
                    scores={athlete.scores}
                    athleteId={athlete.id}
                    editingCell={editingCell}
                    setEditingCell={setEditingCell}
                    onCellCommit={onCellCommit}
                />
            );

        case 'links':
            return <LinksCell links={athlete.links} />;

        // Athletic fields
        case 'sport':
            return <EditableText value={athlete.sport} onDoubleClick={onDoubleClick} cellClass={cellClass} />;
        case 'position':
            return <PositionCell position={athlete.position} onDoubleClick={onDoubleClick} cellClass={cellClass} />;
        case 'position_sec':
            return <EditableText value={athlete.position.secondary || '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} color="text-slate-400" />;
        case 'position_tert':
            return <span className="text-slate-500">{athlete.position.tertiary || '-'}</span>;
        case 'strong_foot':
            return <EditableText value={athlete.strongFoot} onDoubleClick={onDoubleClick} cellClass={cellClass} color="text-slate-400" />;
        case 'height':
            return <EditableText value={`${athlete.heightCm} cm`} onDoubleClick={onDoubleClick} cellClass={cellClass} color="text-slate-400" />;
        case 'weight':
            return <EditableText value={`${athlete.weightKg} kg`} onDoubleClick={onDoubleClick} cellClass={cellClass} color="text-slate-400" />;
        case 'sprint10m':
            return <EditableText value={athlete.sprint10m ? `${athlete.sprint10m}s` : '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} color="text-slate-400" />;
        case 'sprint30m':
            return <EditableText value={athlete.sprint30m ? `${athlete.sprint30m}s` : '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} color="text-slate-400" />;

        // Academic fields
        case 'academic_gpa':
            return <EditableText value={athlete.academic.gpa.toFixed(2)} onDoubleClick={onDoubleClick} cellClass={cellClass} className="font-bold text-slate-300" />;
        case 'academic_sat':
            return <EditableText value={athlete.academic.sat || '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} color="text-slate-400" />;
        case 'academic_toefl':
            return <EditableText value={athlete.academic.toefl || '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} color="text-slate-400" />;
        case 'major':
            return <TruncatedText value={athlete.academic.major || '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} maxWidth="150px" color="text-slate-400" />;

        // Budget fields
        case 'budget':
            return <span className="text-xs font-mono text-slate-400">{athlete.budget.min / 1000}k - {athlete.budget.max / 1000}k</span>;
        case 'budget_reported':
            return <EditableText value={athlete.budget.selfReported ? `${athlete.budget.selfReported / 1000}k` : '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} className="text-xs font-mono text-indigo-400" />;
        case 'budget_notes':
            return <TruncatedText value={athlete.budget.notes || '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} maxWidth="150px" className="text-xs text-slate-500" />;

        // Identity fields
        case 'citizenship':
            return <EditableText value={athlete.citizenship} onDoubleClick={onDoubleClick} cellClass={cellClass} color="text-slate-400" />;
        case 'gender':
            return <EditableText value={athlete.gender.charAt(0)} onDoubleClick={onDoubleClick} cellClass={cellClass} color="text-slate-400" />;
        case 'age':
            return <span className="text-slate-400">{getAge(athlete.dob)}</span>;
        case 'dob':
            return <span className="text-slate-400 text-xs">{athlete.dob}</span>;
        case 'athlete_id':
            return <span className="text-slate-500 font-mono text-[10px]">{athlete.athleteId}</span>;
        case 'country_residence':
            return <EditableText value={athlete.countryResidence} onDoubleClick={onDoubleClick} cellClass={cellClass} color="text-slate-400" />;

        // Contact fields
        case 'email':
            return <TruncatedText value={athlete.email} onDoubleClick={onDoubleClick} cellClass={cellClass} maxWidth="150px" className="text-slate-400 text-xs" />;
        case 'phone':
            return <EditableText value={athlete.phone} onDoubleClick={onDoubleClick} cellClass={cellClass} className="text-slate-400 text-xs" />;
        case 'address_city':
            return <EditableText value={athlete.address.city} onDoubleClick={onDoubleClick} cellClass={cellClass} className="text-slate-400 text-xs" />;
        case 'address_state':
            return <EditableText value={athlete.address.state || '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} className="text-slate-400 text-xs" />;
        case 'address_street':
            return <TruncatedText value={athlete.address.street} onDoubleClick={onDoubleClick} cellClass={cellClass} maxWidth="150px" className="text-slate-500 text-xs" />;

        // Staff fields
        case 'scout':
            return <EditableText value={athlete.staff.scoutName || '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} className="text-slate-300 text-xs" />;
        case 'agent':
            return <EditableText value={athlete.staff.salesAgentName || '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} className="text-slate-300 text-xs" />;

        // Status fields
        case 'transfer_status':
            return <EditableText value={athlete.transferStatus} onDoubleClick={onDoubleClick} cellClass={cellClass} className="text-slate-400 text-xs" />;

        // Placement fields
        case 'placement_season':
            return <EditableText value={athlete.placement.season} onDoubleClick={onDoubleClick} cellClass={cellClass} className="text-slate-300 text-xs" />;
        case 'placement_earliest':
            return <EditableText value={athlete.placement.earliest} onDoubleClick={onDoubleClick} cellClass={cellClass} className="text-slate-500 text-xs" />;
        case 'placement_latest':
            return <EditableText value={athlete.placement.latest} onDoubleClick={onDoubleClick} cellClass={cellClass} className="text-slate-500 text-xs" />;
        case 'commitment_uni':
            return <EditableText value={athlete.commitment?.university || '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} className="text-indigo-400 font-bold text-xs" />;
        case 'commitment_div':
            return <EditableText value={athlete.commitment?.division || '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} className="text-slate-400 text-xs" />;
        case 'commitment_year':
            return <EditableText value={athlete.commitment?.year || '-'} onDoubleClick={onDoubleClick} cellClass={cellClass} className="text-slate-400 text-xs" />;

        // Score fields
        case 'score_athletic':
            return <span className={`font-bold ${athlete.scores.athletic >= 8 ? 'text-emerald-400' : 'text-slate-400'}`}>{athlete.scores.athletic}</span>;
        case 'score_academic':
            return <EditableText value={athlete.scores.academic} onDoubleClick={onDoubleClick} cellClass={cellClass} className={`font-bold ${athlete.scores.academic >= 8 ? 'text-emerald-400' : 'text-slate-400'}`} />;
        case 'eye_test':
            return <EditableText value={athlete.scores.eyeTest || 0} onDoubleClick={onDoubleClick} cellClass={cellClass} className={`font-bold ${athlete.scores.eyeTest >= 8 ? 'text-emerald-400' : athlete.scores.eyeTest >= 5 ? 'text-slate-300' : 'text-red-400'}`} />;
        case 'eval_notes':
            return <TruncatedText value={athlete.scores.notes} onDoubleClick={onDoubleClick} cellClass={cellClass} maxWidth="200px" className="text-xs text-slate-500 italic" />;

        // Predictions
        case 'pred_d1':
        case 'pred_d2':
        case 'pred_d3':
        case 'pred_naia':
        case 'pred_njcaa':
            return <PredictionCell columnId={columnId} predictions={athlete.predictions} />;

        // Link columns
        case 'url_instagram':
            return <LinkCell url={athlete.links.instagram} icon={<Instagram size={12} />} label="Profile" />;
        case 'url_transfermarkt':
            return <LinkCell url={athlete.links.transfermarkt} icon={<Globe size={12} />} label="TM" />;
        case 'url_stats':
            return <LinkCell url={athlete.links.stats} icon={<Hash size={12} />} label="Stats" />;
        case 'url_profile':
            return <LinkCell url={athlete.links.profile} icon={<User size={12} />} label="Profile" />;

        // AI fields
        case 'ai_summary':
            return <TruncatedText value={athlete.ai.quickSummary} maxWidth="200px" className="text-xs text-slate-400" />;
        case 'ai_strengths':
            return <span className="text-xs text-emerald-400 truncate max-w-[150px]">{athlete.ai.strengths.join(', ')}</span>;
        case 'ai_gaps':
            return <span className="text-xs text-red-400 truncate max-w-[150px]">{athlete.ai.gaps.join(', ')}</span>;

        // Meta fields
        case 'created_at':
            return <span className="text-[10px] text-slate-500 font-mono">2024-03-15</span>;
        case 'updated_at':
            return <span className="text-[10px] text-slate-500 font-mono">Today</span>;

        default:
            return null;
    }
};

// --- Sub-components ---

/**
 * StatusBadgeCell - FM-Style Pipeline Status Badge
 * Uses table__status CSS classes for consistent styling.
 */
const StatusBadgeCell: React.FC<{ status: string; onDoubleClick?: () => void }> = ({ status, onDoubleClick }) => {
    // Map status to CSS variant
    const getStatusVariant = (s: string): string => {
        switch (s) {
            case 'Placed': return 'table__status--placed';
            case 'Building Profile': return 'table__status--building';
            case 'Ready to Promote': return 'table__status--ready';
            case 'Indecisive': return 'table__status--indecisive';
            case 'Unresponsive': return 'table__status--unresponsive';
            case 'Lost': return 'table__status--lost';
            default: return 'table__status--default';
        }
    };

    return (
        <div
            className={`table__status ${getStatusVariant(status)}`}
            onDoubleClick={onDoubleClick}
        >
            {status}
        </div>
    );
};

/**
 * MatchScoreCell - FM-Style Match Percentage Display
 * Uses table__match CSS classes for glowing number styling.
 */
const MatchScoreCell: React.FC<{ score: number }> = ({ score }) => {
    // Map score to CSS variant
    const getMatchVariant = (s: number): string => {
        if (s >= 90) return 'table__match--high';
        if (s >= 70) return 'table__match--good';
        if (s >= 50) return 'table__match--medium';
        return 'table__match--low';
    };

    return (
        <div className={`table__match ${getMatchVariant(score)}`}>
            <span className="table__match-value">{score}%</span>
            {score >= 90 && <Sparkles size={12} className="table__match-sparkle" />}
        </div>
    );
};

/**
 * EligibilityCell - FM-Style NCAA Eligibility Status
 * Uses table__eligibility CSS classes for glowing dot + label styling.
 */
const EligibilityCell: React.FC<{ eligibility: { status: string } }> = ({ eligibility }) => {
    // Map eligibility to CSS variant
    const getEligibilityVariant = (status: string): string => {
        switch (status) {
            case 'Green': return 'table__eligibility--green';
            case 'Red': return 'table__eligibility--red';
            case 'Yellow': return 'table__eligibility--yellow';
            default: return 'table__eligibility--yellow';
        }
    };

    return (
        <div className={`table__eligibility ${getEligibilityVariant(eligibility.status)}`}>
            <span className="table__eligibility-dot" />
            {eligibility.status}
        </div>
    );
};

interface ScoresCompositeCellProps {
    scores: { athletic: number; academic: number; eyeTest: number };
    athleteId: string;
    editingCell: EditingCell | null;
    setEditingCell: (cell: EditingCell | null) => void;
    onCellCommit: (id: string, path: string, value: any) => void;
}

const ScoresCompositeCell: React.FC<ScoresCompositeCellProps> = ({
    scores,
    athleteId,
    editingCell,
    setEditingCell,
    onCellCommit,
}) => {
    const isEditingEyeTest = editingCell?.id === athleteId && editingCell?.colId === 'scores_eye_test';

    return (
        <div className="flex items-center gap-3">
            {/* Eye Test - Editable */}
            {isEditingEyeTest ? (
                <input
                    autoFocus
                    type="number"
                    step="0.5"
                    min="0"
                    max="10"
                    className="w-12 bg-slate-950 border border-indigo-500 rounded px-1 py-0.5 text-white text-sm font-bold outline-none shadow-lg text-center"
                    value={editingCell.value}
                    onChange={(e) => setEditingCell({ ...editingCell, value: parseFloat(e.target.value) || 0 })}
                    onBlur={() => onCellCommit(athleteId, 'individual_rating', editingCell.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') onCellCommit(athleteId, 'individual_rating', editingCell.value);
                        if (e.key === 'Escape') setEditingCell(null);
                    }}
                />
            ) : (
                <span
                    className={`font-bold tabular-nums text-sm cursor-pointer hover:underline ${getFMScoreColor(scores.eyeTest)}`}
                    onDoubleClick={() => setEditingCell({ id: athleteId, colId: 'scores_eye_test', value: scores.eyeTest || 0 })}
                    title="Double-click to edit Eye Test"
                >
                    {scores.eyeTest || '-'}
                </span>
            )}
            {/* Algorithm - Read-only (calculated) */}
            <span className={`font-bold tabular-nums text-sm ${getFMScoreColor(scores.athletic)}`} title="Algorithm score (calculated)">
                {scores.athletic?.toFixed(1) || '-'}
            </span>
            {/* Academic - Read-only (calculated) */}
            <span className={`font-bold tabular-nums text-sm ${getFMScoreColor(scores.academic)}`} title="Academic score (calculated)">
                {scores.academic?.toFixed(1) || '-'}
            </span>
        </div>
    );
};

// FM-style score color helper
const getFMScoreColor = (score: number): string => {
    if (score >= 8) return 'text-[var(--fm-score-high)]';
    if (score >= 6) return 'text-[var(--fm-score-good)]';
    if (score >= 4) return 'text-[var(--fm-score-mid)]';
    return 'text-[var(--fm-score-low)]';
};

const LinksCell: React.FC<{ links: { highlightVideo?: string; pipedrive?: string } }> = ({ links }) => (
    <div className="flex items-center gap-1.5">
        {links.highlightVideo ? (
            <a href={links.highlightVideo} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="p-1.5 rounded hover:bg-slate-700/50 text-red-500 transition-colors" title="Highlight Video"><Youtube size={16} /></a>
        ) : <div className="p-1.5 text-slate-700"><Youtube size={16} /></div>}
        {links.pipedrive ? (
            <a href={links.pipedrive} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="p-1.5 rounded hover:bg-slate-700/50 text-slate-400 hover:text-slate-300 transition-colors" title="Pipedrive"><Briefcase size={16} /></a>
        ) : <div className="p-1.5 text-slate-700"><Briefcase size={16} /></div>}
    </div>
);

/**
 * PositionCell - Parses and displays position badges
 * Handles comma-separated positions in primary field
 * Shows max 2 primary badges + 1 secondary, with "+N" overflow
 */
const PositionCell: React.FC<{
    position: { primary: string; secondary?: string; tertiary?: string };
    onDoubleClick?: () => void;
    cellClass: string;
}> = ({ position, onDoubleClick, cellClass }) => {
    // Parse comma-separated positions from primary field
    const parsePositions = (posStr: string): string[] => {
        if (!posStr) return [];
        return posStr
            .split(/[,\/]/)
            .map(p => p.trim())
            .filter(p => p && p.length > 0 && !p.match(/^\d/)); // Filter out height data like "6'3"
    };

    const primaryPositions = parsePositions(position.primary);
    const secondaryPos = position.secondary;

    // Collect all positions: first 2 from primary, then secondary
    const displayPositions: { pos: string; variant: 'primary' | 'secondary' }[] = [];

    // Add first 2 primary positions
    primaryPositions.slice(0, 2).forEach(pos => {
        displayPositions.push({ pos, variant: 'primary' });
    });

    // Add secondary if we have room and it exists
    if (secondaryPos && displayPositions.length < 3) {
        displayPositions.push({ pos: secondaryPos, variant: 'secondary' });
    }

    // Calculate overflow count
    const totalPositions = primaryPositions.length + (secondaryPos ? 1 : 0) + (position.tertiary ? 1 : 0);
    const overflowCount = totalPositions - displayPositions.length;

    return (
        <div onDoubleClick={onDoubleClick} className={`table__position ${cellClass}`}>
            {displayPositions.map((item, idx) => (
                <PositionBadge key={idx} position={item.pos} variant={item.variant} />
            ))}
            {overflowCount > 0 && (
                <span className="table__position-more">+{overflowCount}</span>
            )}
        </div>
    );
};

const PredictionCell: React.FC<{ columnId: string; predictions: Record<string, string> }> = ({ columnId, predictions }) => {
    const key = columnId.replace('pred_', '') as keyof typeof predictions;
    const value = predictions[key];
    const colorClass = value === 'High' ? 'text-emerald-500' : value === 'Medium' ? 'text-yellow-500' : 'text-slate-600';
    return <span className={`text-xs font-bold ${colorClass}`}>{value}</span>;
};

const LinkCell: React.FC<{ url?: string; icon: React.ReactNode; label: string }> = ({ url, icon, label }) => {
    if (!url) return <span className="text-slate-600">-</span>;
    return <a href={url} target="_blank" className="text-indigo-400 hover:underline flex items-center gap-1 text-xs">{icon} {label}</a>;
};

interface EditableTextProps {
    value: any;
    onDoubleClick?: () => void;
    cellClass?: string;
    className?: string;
    color?: string;
}

const EditableText: React.FC<EditableTextProps> = ({ value, onDoubleClick, cellClass = '', className = '', color = 'text-slate-300' }) => (
    <div onDoubleClick={onDoubleClick} className={cellClass}>
        <span className={className || color}>{value}</span>
    </div>
);

interface TruncatedTextProps {
    value: any;
    maxWidth: string;
    onDoubleClick?: () => void;
    cellClass?: string;
    className?: string;
    color?: string;
}

const TruncatedText: React.FC<TruncatedTextProps> = ({ value, maxWidth, onDoubleClick, cellClass = '', className = '', color = 'text-slate-400' }) => (
    <div onDoubleClick={onDoubleClick} className={cellClass}>
        <span className={`truncate ${className || color}`} style={{ maxWidth }} title={value}>{value}</span>
    </div>
);

export default CellRenderer;
