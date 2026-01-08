/**
 * QuickShareModal - FM-Style Quick Share Interface
 *
 * Uses drawer__* and layout-modal__* CSS classes for consistent styling.
 * Football Manager-inspired design with pink/cyan accents and dark panels.
 */

import React, { useState, useRef, useEffect } from 'react';
import { Athlete } from './types';
import { X, Copy, Smartphone, Check, Image as ImageIcon, Loader2, Sparkles } from 'lucide-react';
import html2canvas from 'html2canvas';

interface QuickShareModalProps {
    athlete: Athlete | null;
    onClose: () => void;
}

// Helper: Get initials from name
function getInitials(fullName: string): string {
    const parts = fullName.trim().split(' ');
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return fullName.slice(0, 2).toUpperCase();
}

// Helper: Get consistent avatar color based on name
function getAvatarColor(name: string): string {
    const colors = [
        '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316',
        '#eab308', '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6'
    ];
    const hash = (name || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
}

export const QuickShareModal: React.FC<QuickShareModalProps> = ({ athlete, onClose }) => {
    const [activeTab, setActiveTab] = useState<'evaluation' | 'whatsapp'>('evaluation');
    const [copyState, setCopyState] = useState<'idle' | 'copying' | 'copied'>('idle');
    const [imageState, setImageState] = useState<'idle' | 'generating' | 'copied'>('idle');
    const [imageError, setImageError] = useState(false);
    const cardRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setCopyState('idle');
    }, [activeTab]);

    useEffect(() => {
        setImageError(false);
    }, [athlete?.id]);

    if (!athlete) return null;

    // --- TEXT GENERATORS ---
    const getShareText = () => {
        const link = athlete.links.profile || `https://athletesusa.org/user/${athlete.id}`;
        const video = athlete.links.highlightVideo || 'Available on Request';
        const major = athlete.academic.major || 'Undecided';
        const budget = athlete.budget.max > 0 ? `${athlete.budget.max.toLocaleString()} ${athlete.budget.currency}` : 'Full Scholarship Required';
        const toefl = athlete.academic.toefl ? `\nTOEFL: ${athlete.academic.toefl}` : '';
        const sat = athlete.academic.sat ? ` | SAT: ${athlete.academic.sat}` : '';
        const foot = athlete.strongFoot || '-';

        if (activeTab === 'evaluation') {
            return `**${athlete.fullName}**
${athlete.cohort === 'Historic' ? 'Alumni' : athlete.cohort}
${foot} footed 🦶

Position: ${athlete.position.primary}${athlete.position.secondary ? ` , ${athlete.position.secondary}` : ''}
Profile: ${link}
Video: ${video}

Major: ${major}
GPA: ${athlete.academic.gpa}${sat}${toefl}
Budget: ${budget}`;
        }

        if (activeTab === 'whatsapp') {
            return `🚀 *${athlete.fullName}* (${athlete.cohort} ${athlete.position.primary})
📏 ${athlete.heightCm}cm | ⚖️ ${athlete.weightKg}kg
🎓 GPA: ${athlete.academic.gpa} | ${major}
💰 Budget: ${budget}

Video: ${video}
Profile: ${link}`;
        }

        return '';
    };

    const handleCopyText = async () => {
        setCopyState('copying');
        try {
            await navigator.clipboard.writeText(getShareText());
            setCopyState('copied');
            setTimeout(() => setCopyState('idle'), 2000);
        } catch (err) {
            console.error('Failed to copy text', err);
            setCopyState('idle');
        }
    };

    const handleCopyImage = async () => {
        if (!cardRef.current) return;
        setImageState('generating');
        try {
            const canvas = await html2canvas(cardRef.current, {
                backgroundColor: '#0d0d1a',
                scale: 2,
                useCORS: true,
                logging: false
            });

            canvas.toBlob(async (blob) => {
                if (blob) {
                    try {
                        const item = new ClipboardItem({ "image/png": blob });
                        await navigator.clipboard.write([item]);
                        setImageState('copied');
                        setTimeout(() => setImageState('idle'), 2000);
                    } catch (clipboardErr) {
                        console.error("Clipboard write failed", clipboardErr);
                        setImageState('idle');
                        setImageError(true);
                    }
                } else {
                    setImageState('idle');
                }
            }, 'image/png');

        } catch (err) {
            console.error("Image gen failed", err);
            setImageState('idle');
        }
    };

    return (
        <div className="layout-modal-backdrop" style={{ zIndex: 100 }}>
            <div className="layout-modal" style={{ maxWidth: '56rem', width: '100%' }}>

                {/* === MODAL HEADER === */}
                <div className="layout-modal-header">
                    <div className="drawer__card-title">
                        <Sparkles size={16} style={{ color: 'var(--fm-pink)' }} />
                        <h2 className="drawer__section-title" style={{ fontSize: '0.875rem' }}>
                            Quick Share
                        </h2>
                        <span className="drawer__badge">{athlete.fullName}</span>
                    </div>
                    <button
                        onClick={onClose}
                        className="drawer__close-btn"
                        style={{
                            background: 'var(--fm-bg-tertiary)',
                            border: '1px solid var(--fm-border)',
                            borderRadius: 'var(--radius-md)',
                            padding: 'var(--space-sm)',
                            color: 'var(--fm-text-secondary)',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                        }}
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* === MODAL BODY (Two Column) === */}
                <div className="layout-modal-body" style={{ display: 'flex', gap: 'var(--space-xl)', padding: 'var(--space-xl)' }}>

                    {/* LEFT PANEL: Card Preview */}
                    <div className="drawer__card" style={{ flex: '0 0 360px', display: 'flex', flexDirection: 'column' }}>
                        <div className="drawer__card-header">
                            <div className="drawer__card-title">
                                <ImageIcon size={14} style={{ color: 'var(--fm-pink)' }} />
                                <h3 className="drawer__section-title">Live Preview</h3>
                                <span className="drawer__badge" style={{
                                    background: 'var(--fm-green, #10b981)',
                                    color: 'white',
                                    animation: 'pulse 2s infinite'
                                }}>
                                    ● LIVE
                                </span>
                            </div>
                        </div>

                        <div className="drawer__card-body" style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            padding: 'var(--space-xl)',
                            flex: 1
                        }}>
                            {/* === VISUAL CARD (for html2canvas export) === */}
                            {/* Note: Explicit hex colors required because html2canvas can't parse Tailwind's oklch() */}
                            <div
                                id="player-eval-card"
                                ref={cardRef}
                                style={{
                                    width: '320px',
                                    aspectRatio: '4/5',
                                    background: 'linear-gradient(180deg, #141428 0%, #0d0d1a 100%)',
                                    borderRadius: '16px',
                                    overflow: 'hidden',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    border: '1px solid #2a2a4a',
                                    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
                                    color: '#e8e8e8' // Override Tailwind's oklch color
                                }}
                            >
                                {/* Card Header - hex colors for html2canvas */}
                                <div style={{
                                    padding: '16px 20px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    background: '#0a0a14',
                                    borderBottom: '1px solid #2a2a4a'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <div style={{
                                            width: '28px',
                                            height: '28px',
                                            background: 'white',
                                            borderRadius: '6px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontWeight: 900,
                                            fontSize: '12px',
                                            color: '#0d0d1a'
                                        }}>A</div>
                                        <span style={{
                                            fontWeight: 700,
                                            color: '#e8e8e8',
                                            fontSize: '11px',
                                            letterSpacing: '1px'
                                        }}>ATHLETES USA</span>
                                    </div>
                                    <span style={{
                                        padding: '4px 10px',
                                        background: 'rgba(233, 30, 99, 0.15)',
                                        border: '1px solid #e91e63',
                                        borderRadius: '20px',
                                        fontSize: '10px',
                                        fontWeight: 700,
                                        color: '#e91e63',
                                        textTransform: 'uppercase'
                                    }}>
                                        {athlete.cohort} Class
                                    </span>
                                </div>

                                {/* Hero Section - hex colors for html2canvas */}
                                <div style={{
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    padding: '24px 20px 16px'
                                }}>
                                    {/* Avatar */}
                                    <div style={{
                                        width: '100px',
                                        height: '100px',
                                        borderRadius: '50%',
                                        padding: '3px',
                                        background: 'linear-gradient(135deg, #e91e63 0%, #00d4ff 100%)',
                                        marginBottom: '16px'
                                    }}>
                                        {athlete.photoUrl && !imageError ? (
                                            <img
                                                src={athlete.photoUrl}
                                                style={{
                                                    width: '100%',
                                                    height: '100%',
                                                    objectFit: 'cover',
                                                    borderRadius: '50%',
                                                    border: '3px solid #0d0d1a'
                                                }}
                                                crossOrigin="anonymous"
                                                onError={() => setImageError(true)}
                                            />
                                        ) : (
                                            <div style={{
                                                width: '100%',
                                                height: '100%',
                                                borderRadius: '50%',
                                                border: '3px solid #0d0d1a',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '32px',
                                                fontWeight: 900,
                                                color: 'white',
                                                backgroundColor: getAvatarColor(athlete.fullName)
                                            }}>
                                                {getInitials(athlete.fullName)}
                                            </div>
                                        )}
                                    </div>

                                    {/* Name */}
                                    <h2 style={{
                                        fontSize: '20px',
                                        fontWeight: 900,
                                        color: '#e8e8e8',
                                        textAlign: 'center',
                                        margin: '0 0 4px 0',
                                        letterSpacing: '0.5px'
                                    }}>
                                        {athlete.fullName.toUpperCase()}
                                    </h2>
                                    <div style={{
                                        fontSize: '12px',
                                        fontWeight: 600,
                                        color: '#e91e63',
                                        textTransform: 'uppercase',
                                        letterSpacing: '1px',
                                        marginBottom: '20px'
                                    }}>
                                        {athlete.position.primary}{athlete.strongFoot ? ` · ${athlete.strongFoot} Footed` : ''}
                                    </div>

                                    {/* Stats Grid - hex colors for html2canvas */}
                                    <div style={{
                                        width: '100%',
                                        display: 'grid',
                                        gridTemplateColumns: '1fr 1fr',
                                        gap: '12px',
                                        marginBottom: '12px'
                                    }}>
                                        <div style={{
                                            background: '#0a0a14',
                                            padding: '14px',
                                            borderRadius: '12px',
                                            textAlign: 'center',
                                            border: '1px solid #2a2a4a'
                                        }}>
                                            <div style={{
                                                fontSize: '24px',
                                                fontWeight: 900,
                                                color: '#00d4ff',
                                                marginBottom: '2px'
                                            }}>
                                                {athlete.academic.gpa.toFixed(1)}
                                            </div>
                                            <div style={{
                                                fontSize: '9px',
                                                fontWeight: 700,
                                                color: '#6b7280',
                                                textTransform: 'uppercase',
                                                letterSpacing: '1px'
                                            }}>GPA</div>
                                        </div>
                                        <div style={{
                                            background: '#0a0a14',
                                            padding: '14px',
                                            borderRadius: '12px',
                                            textAlign: 'center',
                                            border: '1px solid #2a2a4a'
                                        }}>
                                            <div style={{
                                                fontSize: '24px',
                                                fontWeight: 900,
                                                color: '#e8e8e8',
                                                marginBottom: '2px'
                                            }}>
                                                {athlete.budget.max > 0 ? `$${(athlete.budget.max / 1000).toFixed(0)}k` : 'Full'}
                                            </div>
                                            <div style={{
                                                fontSize: '9px',
                                                fontWeight: 700,
                                                color: '#6b7280',
                                                textTransform: 'uppercase',
                                                letterSpacing: '1px'
                                            }}>Budget</div>
                                        </div>
                                    </div>

                                    {/* Major - hex colors for html2canvas */}
                                    <div style={{
                                        width: '100%',
                                        background: 'rgba(233, 30, 99, 0.1)',
                                        border: '1px solid rgba(233, 30, 99, 0.2)',
                                        padding: '12px',
                                        borderRadius: '10px',
                                        textAlign: 'center'
                                    }}>
                                        <div style={{
                                            fontSize: '9px',
                                            fontWeight: 700,
                                            color: '#e91e63',
                                            textTransform: 'uppercase',
                                            letterSpacing: '1px',
                                            marginBottom: '4px'
                                        }}>Intended Major</div>
                                        <div style={{
                                            fontSize: '13px',
                                            fontWeight: 600,
                                            color: '#e8e8e8',
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis'
                                        }}>{athlete.academic.major || 'Undecided'}</div>
                                    </div>
                                </div>

                                {/* Card Footer - hex colors for html2canvas */}
                                <div style={{
                                    padding: '12px 20px',
                                    textAlign: 'center',
                                    borderTop: '1px solid #2a2a4a',
                                    background: '#0a0a14'
                                }}>
                                    <div style={{
                                        fontSize: '10px',
                                        color: '#6b7280',
                                        fontWeight: 500
                                    }}>
                                        #{athlete.athleteId} · Athletes USA Verified
                                    </div>
                                </div>
                            </div>

                            {/* Copy Image Button */}
                            <button
                                onClick={handleCopyImage}
                                disabled={imageState !== 'idle'}
                                className="drawer__btn drawer__btn--primary"
                                style={{ marginTop: 'var(--space-lg)', width: '100%', justifyContent: 'center' }}
                            >
                                {imageState === 'generating' ? (
                                    <Loader2 size={14} className="animate-spin" />
                                ) : imageState === 'copied' ? (
                                    <Check size={14} />
                                ) : (
                                    <ImageIcon size={14} />
                                )}
                                {imageState === 'generating' ? 'Rendering...' : imageState === 'copied' ? 'Copied!' : 'Copy Image'}
                            </button>
                        </div>
                    </div>

                    {/* RIGHT PANEL: Text Tools */}
                    <div className="drawer__card" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <div className="drawer__card-header">
                            <div className="drawer__card-title">
                                <Sparkles size={14} style={{ color: 'var(--fm-pink)' }} />
                                <h3 className="drawer__section-title">Share Text</h3>
                            </div>
                        </div>

                        {/* FM-Style Tabs */}
                        <div className="drawer__tabs" style={{
                            borderBottom: '1px solid var(--fm-border)',
                            padding: '0 var(--space-lg)'
                        }}>
                            <button
                                className={`drawer__tab ${activeTab === 'evaluation' ? 'drawer__tab--active' : ''}`}
                                onClick={() => setActiveTab('evaluation')}
                            >
                                <Sparkles size={12} /> Evaluation
                            </button>
                            <button
                                className={`drawer__tab ${activeTab === 'whatsapp' ? 'drawer__tab--active drawer__tab--green' : ''}`}
                                onClick={() => setActiveTab('whatsapp')}
                            >
                                <Smartphone size={12} /> WhatsApp
                            </button>
                        </div>

                        {/* Text Preview */}
                        <div className="drawer__card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                            <div style={{
                                flex: 1,
                                minHeight: '200px',
                                background: 'var(--fm-bg-header)',
                                borderRadius: 'var(--radius-md)',
                                padding: 'var(--space-lg)',
                                border: '1px solid var(--fm-border)',
                                display: 'flex',
                                flexDirection: 'column',
                                position: 'relative'
                            }}>
                                {/* Copy Button */}
                                <div style={{ position: 'absolute', top: 'var(--space-md)', right: 'var(--space-md)' }}>
                                    <button
                                        onClick={handleCopyText}
                                        className={copyState === 'copied' ? 'drawer__btn--success' : 'drawer__btn-text'}
                                        style={{ padding: 'var(--space-sm) var(--space-md)' }}
                                    >
                                        {copyState === 'copied' ? <Check size={12} /> : <Copy size={12} />}
                                        {copyState === 'copied' ? 'Copied!' : 'Copy'}
                                    </button>
                                </div>

                                <div className="drawer__stat-label" style={{ marginBottom: 'var(--space-md)' }}>
                                    Preview Output
                                </div>
                                <textarea
                                    style={{
                                        flex: 1,
                                        width: '100%',
                                        background: 'transparent',
                                        border: 'none',
                                        color: 'var(--fm-text-secondary)',
                                        fontFamily: 'monospace',
                                        fontSize: '13px',
                                        lineHeight: '1.6',
                                        resize: 'none',
                                        outline: 'none'
                                    }}
                                    value={getShareText()}
                                    readOnly
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* === MODAL FOOTER === */}
                <div className="layout-modal-footer">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
                        <div style={{
                            padding: 'var(--space-sm)',
                            background: 'var(--fm-pink-dim, rgba(233, 30, 99, 0.15))',
                            borderRadius: 'var(--radius-md)',
                            color: 'var(--fm-pink)'
                        }}>
                            <Smartphone size={14} />
                        </div>
                        <span style={{ fontSize: '12px', color: 'var(--fm-text-secondary)' }}>
                            <span style={{ color: 'var(--fm-pink)', fontWeight: 600 }}>Pro tip:</span> Copy the image first, then paste the text as the caption in WhatsApp
                        </span>
                    </div>
                </div>

            </div>
        </div>
    );
};
