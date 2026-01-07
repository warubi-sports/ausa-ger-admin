/**
 * DataHealthRing - FM-Style Profile Completeness Indicator
 *
 * Premium circular progress ring with interactive popover checklist.
 * Uses health__* CSS classes for consistent Football Manager styling.
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Athlete } from './types';
import { Check, AlertTriangle, ChevronRight, ChevronDown, ChevronUp, Target, Zap, Pencil, Loader2 } from 'lucide-react';
import { calculateDataHealth, HealthItem, ReadinessData } from './dataHealthHelpers';
import { useToast } from '../../components/ui';

// Re-export types for consumers
export type { HealthItem, ReadinessData };
export { calculateDataHealth };

interface DataHealthRingProps {
    athlete: Athlete;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    interactive?: boolean;
    className?: string;
    onFix?: (field: string) => void;
    onUpdate?: (dbField: string, value: any) => Promise<void>;
}

const SIZE_CONFIG = {
    sm: { dim: 32, stroke: 3, fontSize: 'text-[8px]' },
    md: { dim: 48, stroke: 4, fontSize: 'text-[10px]' },
    lg: { dim: 64, stroke: 5, fontSize: 'text-xs' },
    xl: { dim: 80, stroke: 6, fontSize: 'text-sm' },
};

export const DataHealthRing: React.FC<DataHealthRingProps> = ({
    athlete,
    size = 'md',
    interactive = false,
    className = '',
    onFix,
    onUpdate,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [showCompleted, setShowCompleted] = useState(false);
    const popoverRef = useRef<HTMLDivElement>(null);
    const { score, status, missing, completed, blockers } = calculateDataHealth(athlete);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        if (isOpen) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    const { dim, stroke, fontSize } = SIZE_CONFIG[size];
    const radius = (dim - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 100) * circumference;

    // Status-based styling
    const statusClass =
        status === 'Ready' ? 'health__ring--ready' :
        status === 'Almost' ? 'health__ring--almost' : 'health__ring--incomplete';

    return (
        <div className={`health__ring-container ${className}`} ref={popoverRef}>
            {/* Ring Wrapper */}
            <div
                className={`health__ring ${statusClass} ${interactive ? 'health__ring--interactive' : ''}`}
                style={{ width: dim, height: dim }}
                onClick={(e) => {
                    if (interactive) {
                        e.stopPropagation();
                        setIsOpen(!isOpen);
                    }
                }}
            >
                {/* SVG Ring */}
                <svg className="health__ring-svg" style={{ width: dim, height: dim }}>
                    {/* Background track */}
                    <circle
                        cx={dim / 2}
                        cy={dim / 2}
                        r={radius}
                        strokeWidth={stroke}
                        className="health__ring-track"
                    />
                    {/* Progress arc */}
                    <circle
                        cx={dim / 2}
                        cy={dim / 2}
                        r={radius}
                        strokeWidth={stroke}
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        className="health__ring-progress"
                    />
                </svg>

                {/* Center Score */}
                <div className="health__ring-score">
                    <span className={fontSize}>{score}%</span>
                </div>

                {/* Blocker Indicator */}
                {blockers.length > 0 && (
                    <div className="health__ring-blocker">
                        <AlertTriangle size={8} />
                    </div>
                )}
            </div>

            {/* Popover Checklist */}
            {isOpen && interactive && (
                <HealthPopover
                    athleteName={athlete.fullName}
                    score={score}
                    status={status}
                    missing={missing}
                    completed={completed}
                    showCompleted={showCompleted}
                    onToggleCompleted={() => setShowCompleted(!showCompleted)}
                    onFix={(id) => {
                        setIsOpen(false);
                        if (onFix) onFix(id);
                    }}
                    onUpdate={onUpdate}
                />
            )}
        </div>
    );
};

// --- Popover Component ---

interface HealthPopoverProps {
    athleteName: string;
    score: number;
    status: 'Ready' | 'Almost' | 'Incomplete';
    missing: HealthItem[];
    completed: HealthItem[];
    showCompleted: boolean;
    onToggleCompleted: () => void;
    onFix: (id: string) => void;
    onUpdate?: (dbField: string, value: any) => Promise<void>;
}

const HealthPopover: React.FC<HealthPopoverProps> = ({
    athleteName,
    score,
    status,
    missing,
    completed,
    showCompleted,
    onToggleCompleted,
    onFix,
    onUpdate,
}) => {
    const statusClass =
        status === 'Ready' ? 'health__popover--ready' :
        status === 'Almost' ? 'health__popover--almost' : 'health__popover--incomplete';

    return (
        <div
            className={`health__popover ${statusClass}`}
            onClick={(e) => e.stopPropagation()}
        >
            {/* Arrow */}
            <div className="health__popover-arrow" />

            {/* Header */}
            <div className="health__popover-header">
                <div className="health__popover-header-left">
                    <div className="health__popover-title">
                        <Target size={14} />
                        <span>{athleteName}</span>
                    </div>
                    <div className="health__popover-subtitle">
                        Profile Completeness
                    </div>
                </div>
                <div className="health__popover-score">
                    <span className="health__popover-score-value">{score}%</span>
                    <span className="health__popover-score-label">{status}</span>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="health__popover-progress">
                <div className="health__popover-progress-fill" style={{ width: `${score}%` }} />
            </div>

            {/* Stats Row */}
            <div className="health__popover-stats">
                <div className="health__popover-stat">
                    <span className="health__popover-stat-value health__popover-stat-value--missing">{missing.length}</span>
                    <span className="health__popover-stat-label">Missing</span>
                </div>
                <div className="health__popover-stat">
                    <span className="health__popover-stat-value health__popover-stat-value--complete">{completed.length}</span>
                    <span className="health__popover-stat-label">Complete</span>
                </div>
            </div>

            {/* Scrollable Content */}
            <div className="health__popover-content">
                {/* Missing Items */}
                {missing.length === 0 ? (
                    <div className="health__popover-empty">
                        <div className="health__popover-empty-icon">
                            <Check size={24} />
                        </div>
                        <div className="health__popover-empty-title">All Data Collected!</div>
                        <div className="health__popover-empty-text">
                            This profile is ready for coach outreach.
                        </div>
                    </div>
                ) : (
                    <div className="health__popover-list">
                        {missing.map((item) => (
                            <MissingItemRow key={item.id} item={item} onFix={onFix} onUpdate={onUpdate} />
                        ))}
                    </div>
                )}

                {/* Completed Items Accordion */}
                {completed.length > 0 && (
                    <div className="health__popover-accordion">
                        <button
                            onClick={onToggleCompleted}
                            className="health__popover-accordion-btn"
                        >
                            <span>View {completed.length} Completed</span>
                            {showCompleted ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>

                        {showCompleted && (
                            <div className="health__popover-list health__popover-list--completed">
                                {completed.map((item) => (
                                    <CompletedItemRow key={item.id} item={item} onUpdate={onUpdate} />
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

// --- Item Row Components ---

interface MissingItemRowProps {
    item: HealthItem;
    onFix: (id: string) => void;
    onUpdate?: (dbField: string, value: any) => Promise<void>;
}

const MissingItemRow: React.FC<MissingItemRowProps> = ({ item, onFix, onUpdate }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState<string | number | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const inputRef = useRef<HTMLInputElement | HTMLSelectElement>(null);
    const { toast } = useToast();

    const isCritical = item.category === 'Critical';
    const Icon = item.icon;
    const canEditInline = item.editable && onUpdate && item.dbField;

    // Focus input when editing starts
    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isEditing]);

    const handleSave = useCallback(async () => {
        if (!onUpdate || !item.dbField || editValue === null || editValue === '') {
            setIsEditing(false);
            setEditValue(null);
            return;
        }

        // Parse value based on input type
        let finalValue = editValue;
        if (item.inputType === 'number' && editValue !== '') {
            finalValue = parseFloat(String(editValue));
            if (isNaN(finalValue as number)) {
                setIsEditing(false);
                setEditValue(null);
                return;
            }
        }

        setIsSaving(true);
        try {
            await onUpdate(item.dbField, finalValue);
            toast.success(`${item.label} saved`);
            setIsEditing(false);
            setEditValue(null);
        } catch (err) {
            toast.error('Failed to save');
        } finally {
            setIsSaving(false);
        }
    }, [onUpdate, item.dbField, item.label, editValue, toast]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSave();
        } else if (e.key === 'Escape') {
            setEditValue(null);
            setIsEditing(false);
        }
    };

    const handleAddClick = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent popover from closing
        if (canEditInline) {
            setEditValue(item.inputType === 'select' ? '' : '');
            setIsEditing(true);
        } else {
            onFix(item.id);
        }
    };

    // Render editing mode
    if (isEditing && canEditInline) {
        return (
            <div className={`health__item ${isCritical ? 'health__item--critical' : ''} health__item--editing`}>
                <div className="health__item-left">
                    <div className="health__item-icon">
                        <Icon size={14} />
                    </div>
                    <span className="health__item-label">{item.label}</span>
                </div>
                <div className="health__item-edit" onMouseDown={(e) => e.stopPropagation()}>
                    {item.inputType === 'select' && item.options ? (
                        <select
                            ref={inputRef as React.RefObject<HTMLSelectElement>}
                            value={String(editValue || '')}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={handleSave}
                            onKeyDown={handleKeyDown}
                            className="health__item-input health__item-select"
                            disabled={isSaving}
                        >
                            <option value="">Select...</option>
                            {item.options.map((opt) => (
                                <option key={opt} value={opt}>{opt}</option>
                            ))}
                        </select>
                    ) : (
                        <input
                            ref={inputRef as React.RefObject<HTMLInputElement>}
                            type={item.inputType || 'text'}
                            value={editValue ?? ''}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={handleSave}
                            onKeyDown={handleKeyDown}
                            className="health__item-input"
                            placeholder={item.placeholder || `Enter ${item.label.toLowerCase()}`}
                            step={item.step}
                            min={item.min}
                            max={item.max}
                            disabled={isSaving}
                        />
                    )}
                    {isSaving && <Loader2 size={12} className="health__item-spinner" />}
                </div>
            </div>
        );
    }

    // Render display mode
    return (
        <div className={`health__item ${isCritical ? 'health__item--critical' : ''}`}>
            <div className="health__item-left">
                <div className="health__item-icon">
                    <Icon size={14} />
                </div>
                <div className="health__item-info">
                    <span className="health__item-label">{item.label}</span>
                    {isCritical && (
                        <span className="health__item-badge">
                            <Zap size={8} />
                            Blocker
                        </span>
                    )}
                </div>
            </div>

            <button
                onClick={handleAddClick}
                onMouseDown={(e) => e.stopPropagation()}
                className="health__item-action"
            >
                <span>Add</span>
                <ChevronRight size={12} />
            </button>
        </div>
    );
};

interface CompletedItemRowProps {
    item: HealthItem;
    onUpdate?: (dbField: string, value: any) => Promise<void>;
}

const CompletedItemRow: React.FC<CompletedItemRowProps> = ({ item, onUpdate }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState<string | number | null>(item.rawValue ?? item.value ?? '');
    const [isSaving, setIsSaving] = useState(false);
    const inputRef = useRef<HTMLInputElement | HTMLSelectElement>(null);
    const { toast } = useToast();

    // Focus input when editing starts
    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            if (inputRef.current instanceof HTMLInputElement) {
                inputRef.current.select();
            }
        }
    }, [isEditing]);

    const handleSave = useCallback(async () => {
        if (!onUpdate || !item.dbField) {
            setIsEditing(false);
            return;
        }

        // Parse value based on input type
        let finalValue = editValue;
        if (item.inputType === 'number' && editValue !== '' && editValue !== null) {
            finalValue = parseFloat(String(editValue));
            if (isNaN(finalValue as number)) {
                setIsEditing(false);
                return;
            }
        }

        // No change, just close
        if (finalValue === item.rawValue) {
            setIsEditing(false);
            return;
        }

        setIsSaving(true);
        try {
            await onUpdate(item.dbField, finalValue || null);
            toast.success(`${item.label} saved`);
            setIsEditing(false);
        } catch (err) {
            toast.error('Failed to save');
            setEditValue(item.rawValue ?? item.value ?? '');
        } finally {
            setIsSaving(false);
        }
    }, [onUpdate, item.dbField, item.rawValue, item.value, editValue]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSave();
        } else if (e.key === 'Escape') {
            setEditValue(item.rawValue ?? item.value ?? '');
            setIsEditing(false);
        }
    };

    const canEdit = item.editable && onUpdate && item.dbField;
    const Icon = item.icon;

    // Render editing mode
    if (isEditing && canEdit) {
        return (
            <div className="health__item health__item--completed health__item--editing">
                <div className="health__item-left">
                    <div className="health__item-icon health__item-icon--check">
                        <Check size={12} strokeWidth={3} />
                    </div>
                    <span className="health__item-label">{item.label}</span>
                </div>
                <div className="health__item-edit" onMouseDown={(e) => e.stopPropagation()}>
                    {item.inputType === 'select' && item.options ? (
                        <select
                            ref={inputRef as React.RefObject<HTMLSelectElement>}
                            value={String(editValue || '')}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={handleSave}
                            onKeyDown={handleKeyDown}
                            className="health__item-input health__item-select"
                            disabled={isSaving}
                        >
                            <option value="">Select...</option>
                            {item.options.map((opt) => (
                                <option key={opt} value={opt}>{opt}</option>
                            ))}
                        </select>
                    ) : (
                        <input
                            ref={inputRef as React.RefObject<HTMLInputElement>}
                            type={item.inputType || 'text'}
                            value={editValue ?? ''}
                            onChange={(e) => setEditValue(item.inputType === 'number' ? e.target.value : e.target.value)}
                            onBlur={handleSave}
                            onKeyDown={handleKeyDown}
                            className="health__item-input"
                            placeholder={item.placeholder}
                            step={item.step}
                            min={item.min}
                            max={item.max}
                            disabled={isSaving}
                        />
                    )}
                    {isSaving && <Loader2 size={12} className="health__item-spinner" />}
                </div>
            </div>
        );
    }

    // Render display mode
    return (
        <div
            className={`health__item health__item--completed ${canEdit ? 'health__item--editable' : ''}`}
            onClick={canEdit ? () => setIsEditing(true) : undefined}
            onMouseDown={(e) => e.stopPropagation()}
        >
            <div className="health__item-left">
                <div className="health__item-icon health__item-icon--check">
                    <Check size={12} strokeWidth={3} />
                </div>
                <span className="health__item-label">{item.label}</span>
            </div>
            <div className="health__item-right">
                {item.value && (
                    <span className="health__item-value">{item.value}</span>
                )}
                {canEdit && (
                    <Pencil size={10} className="health__item-edit-icon" />
                )}
            </div>
        </div>
    );
};
