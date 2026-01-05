/**
 * OutreachTab - Email and WhatsApp pitch generation
 *
 * Uses drawer__* CSS classes for consistent spacing.
 * Supports AI-powered pitch rewriting with different tones.
 */

import React from 'react';
import { Mail, Smartphone, Copy, Check, Wand2 } from 'lucide-react';

export interface OutreachTabProps {
    outreachMode: 'Email' | 'WhatsApp';
    setOutreachMode: (mode: 'Email' | 'WhatsApp') => void;
    pitchText: string;
    setPitchText: (text: string) => void;
    pitchTone: 'Professional' | 'Exciting' | 'Academic-Focus' | 'Legacy-Match';
    isRewritingPitch: boolean;
    pitchCopied: boolean;
    onRewritePitch: (tone: 'Professional' | 'Exciting' | 'Academic-Focus' | 'Legacy-Match') => void;
    onCopyPitch: () => void;
}

export const OutreachTab: React.FC<OutreachTabProps> = ({
    outreachMode,
    setOutreachMode,
    pitchText,
    setPitchText,
    pitchTone,
    isRewritingPitch,
    pitchCopied,
    onRewritePitch,
    onCopyPitch,
}) => {
    return (
        <div className="drawer__tab-content" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* Controls Row */}
            <div className="drawer__section-between">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
                    {/* Mode Tabs: Email / WhatsApp */}
                    <div className="drawer__mode-tabs">
                        <button
                            onClick={() => setOutreachMode('Email')}
                            className={`drawer__mode-tab ${outreachMode === 'Email' ? 'drawer__mode-tab--email-active' : ''}`}
                        >
                            <Mail size={14}/> Email Pitch
                        </button>
                        <button
                            onClick={() => setOutreachMode('WhatsApp')}
                            className={`drawer__mode-tab ${outreachMode === 'WhatsApp' ? 'drawer__mode-tab--whatsapp-active' : ''}`}
                        >
                            <Smartphone size={14}/> WhatsApp
                        </button>
                    </div>

                    {/* Tone Tabs (Email only) */}
                    {outreachMode === 'Email' && (
                        <div className="drawer__tone-tabs">
                            {['Professional', 'Exciting', 'Academic-Focus'].map((t) => (
                                <button
                                    key={t}
                                    onClick={() => onRewritePitch(t as any)}
                                    disabled={isRewritingPitch}
                                    className={`drawer__tone-tab ${pitchTone === t ? 'drawer__tone-tab--active' : ''}`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Copy Button */}
                <button onClick={onCopyPitch} className="drawer__btn-text">
                    {pitchCopied ? <Check size={14}/> : <Copy size={14}/>}
                    {pitchCopied ? 'Copied!' : 'Copy'}
                </button>
            </div>

            {/* Pitch Textarea */}
            <div style={{ flex: 1, position: 'relative' }}>
                <textarea
                    className="drawer__textarea"
                    style={{ height: '100%' }}
                    value={pitchText}
                    onChange={(e) => setPitchText(e.target.value)}
                />

                {/* AI Rewriting Overlay */}
                {isRewritingPitch && (
                    <div style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'rgba(15, 23, 42, 0.8)',
                        backdropFilter: 'blur(4px)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 'var(--radius-lg)',
                        gap: 'var(--space-sm)',
                    }}>
                        <Wand2 size={32} style={{ color: 'var(--fm-pink)', animation: 'pulse 2s infinite' }} />
                        <span style={{ color: 'var(--fm-pink)', fontSize: '0.875rem', fontWeight: 700 }}>
                            AI is rewriting your pitch...
                        </span>
                    </div>
                )}
            </div>

            {/* WhatsApp Tip */}
            {outreachMode === 'WhatsApp' && (
                <p style={{
                    textAlign: 'center',
                    fontSize: '0.6875rem',
                    color: 'var(--fm-text-muted)',
                    marginTop: 'var(--space-md)',
                }}>
                    Tip: Paste this directly into WhatsApp along with the profile link.
                </p>
            )}
        </div>
    );
};
