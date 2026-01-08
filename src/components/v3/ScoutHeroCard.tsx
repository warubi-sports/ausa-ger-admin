/**
 * ScoutHeroCard - FM-Style Athlete Summary
 *
 * Uses drawer__* CSS classes for consistent spacing.
 * Premium card with FM depth, stat blocks with inner shadows.
 */

import React, { useState, useRef, useEffect } from 'react';
import { Athlete } from './types';
import { Copy, Check, Play, ExternalLink, Briefcase, Pencil, X } from 'lucide-react';
import { FMStatBlock, FMPanel } from './ui';

interface ScoutHeroCardProps {
    athlete: Athlete;
    onUpdateLink?: (dbField: string, value: string) => Promise<void>;
}

export const ScoutHeroCard: React.FC<ScoutHeroCardProps> = ({ athlete, onUpdateLink }) => {
    const [copied, setCopied] = useState(false);
    const [editingField, setEditingField] = useState<'profile' | 'pipedrive' | null>(null);
    const [editValue, setEditValue] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    // Focus input when entering edit mode
    useEffect(() => {
        if (editingField && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [editingField]);

    const startEditing = (field: 'profile' | 'pipedrive') => {
        const currentValue = field === 'profile'
            ? athlete.links.profile || ''
            : athlete.links.pipedrive || '';
        setEditValue(currentValue);
        setEditingField(field);
    };

    const cancelEditing = () => {
        setEditingField(null);
        setEditValue('');
    };

    const saveEdit = async () => {
        if (!editingField || !onUpdateLink) return;

        const dbField = editingField === 'profile' ? 'profile_url' : 'pipedrive_deal_url';
        setIsSaving(true);
        try {
            await onUpdateLink(dbField, editValue);
            setEditingField(null);
            setEditValue('');
        } catch (err) {
            console.error('Failed to save link:', err);
        } finally {
            setIsSaving(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            saveEdit();
        } else if (e.key === 'Escape') {
            cancelEditing();
        }
    };

    const summary = athlete.ai.quickSummary || athlete.scores.notes ||
        `${athlete.cohort} ${athlete.position.primary} from ${athlete.citizenship}.`;

    const handleCopy = () => {
        const text = [
            athlete.fullName,
            athlete.cohort === 'Historic' ? 'Graduate' : athlete.cohort,
            `${athlete.strongFoot} footed`,
            `Position: ${athlete.position.primary}${athlete.position.secondary ? `, ${athlete.position.secondary}` : ''}`,
            `Profile: ${athlete.links.profile || ''}`,
            `Video: ${athlete.links.highlightVideo || ''}`,
            `Major: ${athlete.academic.major || 'Undecided'}`,
            athlete.academic.toefl ? `TOEFL: ${athlete.academic.toefl}` : null,
            `Budget: ${athlete.budget.max > 0 ? `$${(athlete.budget.max/1000).toFixed(0)}k` : 'Full Scholarship'}`
        ].filter(Boolean).join('\n');
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const hasVideo = !!athlete.links.highlightVideo;
    const hasProfile = !!athlete.links.profile;
    const hasPipedrive = !!athlete.links.pipedrive;

    return (
        <FMPanel noPadding className="drawer__hero">
            {/* Subtle top accent glow */}
            <div className="drawer__hero-glow" />

            {/* Content */}
            <div className="drawer__card-body">
                {/* AI Summary */}
                <p className="drawer__hero-summary">
                    {summary}
                </p>

                {/* Strength Tags */}
                {athlete.ai.strengths.length > 0 && (
                    <div className="drawer__hero-tags">
                        {athlete.ai.strengths.slice(0, 4).map(s => (
                            <span key={s} className="drawer__hero-tag">
                                {s}
                            </span>
                        ))}
                    </div>
                )}

                {/* Divider */}
                <div className="drawer__hero-divider" />

                {/* Key Stats - FM Stat Blocks */}
                <div className="drawer__grid drawer__grid--4">
                    <FMStatBlock label="Position" value={athlete.position.primary} />
                    <FMStatBlock label="Country" value={athlete.citizenship || '—'} />
                    <FMStatBlock label="Major" value={athlete.academic.major || 'Undecided'} />
                    <FMStatBlock
                        label="Height"
                        value={athlete.heightCm ? `${athlete.heightCm}cm` : '—'}
                    />
                </div>
            </div>

            {/* Actions Footer */}
            <div className="drawer__actions">
                {/* Edit mode - full width input */}
                {editingField && (
                    <div className="drawer__edit-input-row">
                        <input
                            ref={inputRef}
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={handleKeyDown}
                            onBlur={() => setTimeout(saveEdit, 150)}
                            placeholder={editingField === 'profile'
                                ? 'https://athletesusa.org/user/...'
                                : 'https://athletesusa2.pipedrive.com/deal/...'
                            }
                            className="drawer__edit-input"
                            disabled={isSaving}
                        />
                        <button
                            onClick={saveEdit}
                            className="drawer__edit-btn drawer__edit-btn--save"
                            disabled={isSaving}
                        >
                            <Check size={14} />
                        </button>
                        <button
                            onClick={cancelEditing}
                            className="drawer__edit-btn drawer__edit-btn--cancel"
                            disabled={isSaving}
                        >
                            <X size={14} />
                        </button>
                    </div>
                )}

                {/* Normal mode - action buttons */}
                {!editingField && (
                    <div className="drawer__action-group">
                        <ActionLink
                            href={athlete.links.highlightVideo}
                            icon={<Play size={13} />}
                            label="Watch Video"
                            active={hasVideo}
                            accent
                        />
                        <EditableActionLink
                            href={athlete.links.profile}
                            icon={<ExternalLink size={13} />}
                            label="Full Profile"
                            active={hasProfile}
                            onEdit={onUpdateLink ? () => startEditing('profile') : undefined}
                        />
                        <EditableActionLink
                            href={athlete.links.pipedrive}
                            icon={<Briefcase size={13} />}
                            label="Pipedrive"
                            active={hasPipedrive}
                            onEdit={onUpdateLink ? () => startEditing('pipedrive') : undefined}
                        />
                    </div>
                )}

                <button
                    onClick={handleCopy}
                    className={`drawer__copy-btn ${copied ? 'drawer__copy-btn--success' : ''}`}
                >
                    {copied ? (
                        <>
                            <Check size={13} />
                            <span>Copied</span>
                        </>
                    ) : (
                        <>
                            <Copy size={13} />
                            <span>Copy Info</span>
                        </>
                    )}
                </button>
            </div>
        </FMPanel>
    );
};


// --- Action Link (non-editable) ---
const ActionLink: React.FC<{
    href?: string;
    icon: React.ReactNode;
    label: string;
    active: boolean;
    accent?: boolean;
}> = ({ href, icon, label, active, accent }) => {
    const stateClass = !active
        ? 'drawer__action-btn--disabled'
        : accent
            ? 'drawer__action-btn--primary'
            : 'drawer__action-btn--secondary';

    return (
        <a
            href={active ? href : '#'}
            target="_blank"
            rel="noreferrer"
            className={`drawer__action-btn ${stateClass}`}
            onClick={(e) => !active && e.preventDefault()}
        >
            {icon}
            {label}
        </a>
    );
};

// --- Editable Action Link (with pencil icon) ---
const EditableActionLink: React.FC<{
    href?: string;
    icon: React.ReactNode;
    label: string;
    active: boolean;
    onEdit?: () => void;
}> = ({ href, icon, label, active, onEdit }) => {
    const stateClass = !active
        ? 'drawer__action-btn--disabled'
        : 'drawer__action-btn--secondary';

    return (
        <div className="drawer__action-editable">
            <a
                href={active ? href : '#'}
                target="_blank"
                rel="noreferrer"
                className={`drawer__action-btn ${stateClass}`}
                onClick={(e) => !active && e.preventDefault()}
            >
                {icon}
                {label}
            </a>
            {onEdit && (
                <button
                    onClick={onEdit}
                    className="drawer__action-edit-btn"
                    title={`Edit ${label}`}
                >
                    <Pencil size={12} />
                </button>
            )}
        </div>
    );
};
