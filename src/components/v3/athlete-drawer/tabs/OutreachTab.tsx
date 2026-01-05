/**
 * OutreachTab - Email and WhatsApp pitch generation
 *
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
        <div className="layout-stack h-full flex flex-col animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="layout-between">
                <div className="layout-row">
                    <div className="layout-tabs mr-2">
                        <button
                            onClick={() => setOutreachMode('Email')}
                            className={`layout-tab ${outreachMode === 'Email' ? 'bg-[var(--fm-pink)] text-white shadow' : ''}`}
                        >
                            <Mail size={14}/> Email Pitch
                        </button>
                        <button
                            onClick={() => setOutreachMode('WhatsApp')}
                            className={`layout-tab ${outreachMode === 'WhatsApp' ? 'bg-[var(--fm-green)] text-white shadow' : ''}`}
                        >
                            <Smartphone size={14}/> WhatsApp
                        </button>
                    </div>

                    {outreachMode === 'Email' && (
                        <div className="layout-tabs">
                            {['Professional', 'Exciting', 'Academic-Focus'].map((t) => (
                                <button
                                    key={t}
                                    onClick={() => onRewritePitch(t as any)}
                                    disabled={isRewritingPitch}
                                    className={`layout-tab text-[10px] ${pitchTone === t ? 'bg-[var(--fm-bg-tertiary)] text-white shadow' : ''}`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <button
                    onClick={onCopyPitch}
                    className="layout-btn layout-row-sm"
                >
                    {pitchCopied ? <Check size={14}/> : <Copy size={14}/>}
                    {pitchCopied ? 'Copied!' : 'Copy'}
                </button>
            </div>

            <div className="flex-1 relative">
                <textarea
                    className="layout-input w-full h-[400px] font-mono leading-relaxed resize-none"
                    value={pitchText}
                    onChange={(e) => setPitchText(e.target.value)}
                />
                {isRewritingPitch && (
                    <div className="absolute inset-0 bg-[var(--fm-bg-secondary)]/80 backdrop-blur-sm flex items-center justify-center rounded-lg">
                        <div className="layout-stack-sm items-center">
                            <Wand2 className="text-[var(--fm-pink)] animate-pulse" size={32} />
                            <span className="text-[var(--fm-pink)] text-sm font-bold">AI is rewriting your pitch...</span>
                        </div>
                    </div>
                )}
            </div>

            {outreachMode === 'WhatsApp' && (
                <p className="text-center text-[10px] text-slate-500">
                    Tip: Paste this directly into WhatsApp along with the profile link.
                </p>
            )}
        </div>
    );
};
