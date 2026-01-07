/**
 * BudgetCard - Prominent budget display with gap indicator
 *
 * Shows AUSA assessment (min-max), client-reported budget,
 * and visual gap indicator when expectations differ.
 * Click-to-edit on self-reported value.
 */

import React, { useState, useRef, useEffect } from 'react';
import { DollarSign, Pencil, AlertTriangle, CheckCircle, HelpCircle, TrendingUp } from 'lucide-react';

export interface BudgetCardProps {
    budget: {
        min: number;
        max: number;
        selfReported: number;
        notes?: string;
    };
    onSave: (field: string, value: number) => Promise<void>;
}

// Format number as $Xk (e.g., 25000 -> "$25k")
const formatBudget = (value: number): string => {
    if (!value || value === 0) return '—';
    return `$${(value / 1000).toFixed(0)}k`;
};

// Calculate gap between client expectation and AUSA assessment
type GapStatus = 'aligned' | 'client_low' | 'client_high' | 'missing';

interface GapResult {
    status: GapStatus;
    percentDiff: number;
    message: string;
}

const calculateGap = (budget: BudgetCardProps['budget']): GapResult => {
    const { min, max, selfReported } = budget;

    // No self-reported value
    if (!selfReported || selfReported === 0) {
        return { status: 'missing', percentDiff: 0, message: 'Budget not confirmed with client' };
    }

    // No AUSA assessment
    if ((!min || min === 0) && (!max || max === 0)) {
        return { status: 'missing', percentDiff: 0, message: 'AUSA assessment pending' };
    }

    // Client within range
    if (selfReported >= min && selfReported <= max) {
        return { status: 'aligned', percentDiff: 0, message: 'Within AUSA range' };
    }

    // Client expects less than our minimum
    if (selfReported < min) {
        const diff = Math.round(((min - selfReported) / min) * 100);
        return {
            status: 'client_low',
            percentDiff: diff,
            message: `Client expects ${diff}% less than minimum`
        };
    }

    // Client has more flexibility (above our max)
    const diff = Math.round(((selfReported - max) / max) * 100);
    return {
        status: 'client_high',
        percentDiff: diff,
        message: `${diff}% above range - more flexibility`
    };
};

export const BudgetCard: React.FC<BudgetCardProps> = ({ budget, onSave }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState<string>(
        budget.selfReported ? (budget.selfReported / 1000).toString() : ''
    );
    const [saving, setSaving] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const gap = calculateGap(budget);

    // Sync editValue when budget changes
    useEffect(() => {
        if (!isEditing) {
            setEditValue(budget.selfReported ? (budget.selfReported / 1000).toString() : '');
        }
    }, [budget.selfReported, isEditing]);

    // Focus input when entering edit mode
    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [isEditing]);

    const handleSave = async () => {
        if (saving) return;

        const newValue = editValue ? Number(editValue) * 1000 : 0;

        if (newValue !== budget.selfReported) {
            setSaving(true);
            try {
                await onSave('budget_self_reported', newValue);
            } finally {
                setSaving(false);
            }
        }
        setIsEditing(false);
    };

    const handleCancel = () => {
        setEditValue(budget.selfReported ? (budget.selfReported / 1000).toString() : '');
        setIsEditing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSave();
        } else if (e.key === 'Escape') {
            handleCancel();
        }
    };

    // Gap indicator styling
    const getGapStyle = () => {
        switch (gap.status) {
            case 'aligned':
                return { color: 'var(--accent-success)', bg: 'rgba(16, 185, 129, 0.1)', icon: CheckCircle };
            case 'client_low':
                return { color: 'var(--accent-warning)', bg: 'rgba(245, 158, 11, 0.1)', icon: AlertTriangle };
            case 'client_high':
                return { color: 'var(--fm-cyan)', bg: 'rgba(34, 211, 238, 0.1)', icon: TrendingUp };
            default:
                return { color: 'var(--fm-text-muted)', bg: 'rgba(100, 116, 139, 0.1)', icon: HelpCircle };
        }
    };

    const gapStyle = getGapStyle();
    const GapIcon = gapStyle.icon;

    return (
        <div className="budget-card">
            {/* Header */}
            <div className="budget-card__header">
                <div className="budget-card__title">
                    <DollarSign size={14} />
                    <span>Budget</span>
                </div>
            </div>

            {/* Budget Values */}
            <div className="budget-card__body">
                <div className="budget-card__columns">
                    {/* AUSA Assessment */}
                    <div className="budget-card__column">
                        <div className="budget-card__label">AUSA Assessment</div>
                        <div className="budget-card__value budget-card__value--range">
                            {budget.min > 0 || budget.max > 0 ? (
                                <>
                                    {formatBudget(budget.min)} – {formatBudget(budget.max)}
                                    <span className="budget-card__unit">/yr</span>
                                </>
                            ) : (
                                <span className="budget-card__placeholder">Not assessed</span>
                            )}
                        </div>
                    </div>

                    {/* Client Reported - Editable */}
                    <div
                        className={`budget-card__column budget-card__column--editable ${isEditing ? 'budget-card__column--editing' : ''}`}
                        onClick={() => !isEditing && setIsEditing(true)}
                    >
                        <div className="budget-card__label">
                            Client Reported
                            {!isEditing && <Pencil size={10} className="budget-card__edit-icon" />}
                        </div>

                        {isEditing ? (
                            <div className="budget-card__edit-row">
                                <span className="budget-card__prefix">$</span>
                                <input
                                    ref={inputRef}
                                    type="number"
                                    className="budget-card__input"
                                    value={editValue}
                                    onChange={(e) => setEditValue(e.target.value)}
                                    onBlur={handleSave}
                                    onKeyDown={handleKeyDown}
                                    placeholder="0"
                                    disabled={saving}
                                    min={0}
                                    max={100}
                                />
                                <span className="budget-card__suffix">k/yr</span>
                            </div>
                        ) : (
                            <div className="budget-card__value">
                                {budget.selfReported > 0 ? (
                                    <>
                                        {formatBudget(budget.selfReported)}
                                        <span className="budget-card__unit">/yr</span>
                                    </>
                                ) : (
                                    <span className="budget-card__placeholder">Click to add</span>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Gap Indicator */}
                <div
                    className="budget-card__gap"
                    style={{
                        backgroundColor: gapStyle.bg,
                        color: gapStyle.color,
                    }}
                >
                    <GapIcon size={14} />
                    <span>{gap.message}</span>
                </div>
            </div>
        </div>
    );
};
