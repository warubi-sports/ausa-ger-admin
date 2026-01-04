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
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300 h-full flex flex-col">
            <div className="flex justify-between items-center mb-2">
                <div className="flex gap-2">
                    <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800 mr-2">
                        <button
                            onClick={() => setOutreachMode('Email')}
                            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 ${outreachMode === 'Email' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:text-white'}`}
                        >
                            <Mail size={14}/> Email Pitch
                        </button>
                        <button
                            onClick={() => setOutreachMode('WhatsApp')}
                            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 ${outreachMode === 'WhatsApp' ? 'bg-emerald-600 text-white shadow' : 'text-slate-500 hover:text-white'}`}
                        >
                            <Smartphone size={14}/> WhatsApp
                        </button>
                    </div>

                    {outreachMode === 'Email' && (
                        <div className="flex gap-2 bg-slate-900 p-1 rounded-lg border border-slate-800">
                            {['Professional', 'Exciting', 'Academic-Focus'].map((t) => (
                                <button
                                    key={t}
                                    onClick={() => onRewritePitch(t as any)}
                                    disabled={isRewritingPitch}
                                    className={`px-2 py-1.5 rounded-md text-[10px] font-medium transition-all ${pitchTone === t ? 'bg-slate-700 text-white shadow' : 'text-slate-500 hover:text-white'}`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <button
                    onClick={onCopyPitch}
                    className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all border border-slate-700"
                >
                    {pitchCopied ? <Check size={14}/> : <Copy size={14}/>}
                    {pitchCopied ? 'Copied!' : 'Copy'}
                </button>
            </div>

            <div className="flex-1 relative">
                <textarea
                    className="w-full h-[400px] bg-slate-950 border border-slate-800 rounded-xl p-5 text-sm text-slate-300 font-mono leading-relaxed focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
                    value={pitchText}
                    onChange={(e) => setPitchText(e.target.value)}
                />
                {isRewritingPitch && (
                    <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center rounded-xl">
                        <div className="flex flex-col items-center gap-3">
                            <Wand2 className="text-indigo-400 animate-pulse" size={32} />
                            <span className="text-indigo-200 text-sm font-bold">AI is rewriting your pitch...</span>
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
