/**
 * PitchDrawer - Slide-in pitch generation panel
 *
 * Generates email/SMS pitches based on athlete comparisons.
 * Supports Legacy, Upgrade, and SMS tones.
 */

import React from 'react';
import { MessageSquare, X, Copy, Check, Image as ImageIcon } from 'lucide-react';

type ToneType = 'Legacy' | 'Upgrade' | 'SMS';
type CopyStateType = 'idle' | 'text' | 'image';

interface PitchDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    pitchText: string;
    activeTone: ToneType;
    onToneChange: (tone: ToneType) => void;
    copyState: CopyStateType;
    onCopyText: () => void;
    onCopyImage: () => void;
}

const TONES: ToneType[] = ['Legacy', 'Upgrade', 'SMS'];

export const PitchDrawer: React.FC<PitchDrawerProps> = ({
    isOpen,
    onClose,
    pitchText,
    activeTone,
    onToneChange,
    copyState,
    onCopyText,
    onCopyImage,
}) => {
    if (!isOpen) return null;

    return (
        <div className="w-[400px] bg-slate-900 border-l border-slate-800 flex flex-col animate-in slide-in-from-right duration-300 absolute inset-y-0 right-0 z-50 shadow-2xl">
            {/* Header */}
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                <h3 className="font-bold text-white flex items-center gap-2">
                    <MessageSquare size={16} className="text-indigo-400" /> Pitch Generator
                </h3>
                <button onClick={onClose} className="text-slate-400 hover:text-white">
                    <X size={18} />
                </button>
            </div>

            {/* Content */}
            <div className="p-4 flex-1 overflow-y-auto">
                {/* Tone Selector */}
                <div className="flex gap-2 mb-4 bg-slate-950 p-1 rounded-lg border border-slate-800">
                    {TONES.map((tone) => (
                        <button
                            key={tone}
                            onClick={() => onToneChange(tone)}
                            className={`flex-1 py-1.5 text-xs font-bold rounded transition-colors ${
                                activeTone === tone
                                    ? 'bg-indigo-600 text-white shadow'
                                    : 'text-slate-500 hover:text-white'
                            }`}
                        >
                            {tone}
                        </button>
                    ))}
                </div>

                {/* Pitch Text Area */}
                <div className="relative group">
                    <textarea
                        className="w-full h-[400px] bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm font-mono text-slate-300 leading-relaxed focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
                        value={pitchText}
                        readOnly
                    />
                    <div className="absolute top-2 right-2">
                        <button
                            onClick={onCopyText}
                            className={`p-2 rounded-lg text-white shadow-lg transition-all ${
                                copyState === 'text'
                                    ? 'bg-emerald-500'
                                    : 'bg-slate-800 hover:bg-indigo-600'
                            }`}
                            title="Copy Text"
                        >
                            {copyState === 'text' ? <Check size={16} /> : <Copy size={16} />}
                        </button>
                    </div>
                </div>

                {/* Visual Assets */}
                <div className="mt-4 p-4 bg-slate-950 rounded-xl border border-slate-800">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Visual Assets
                    </h4>
                    <button
                        onClick={onCopyImage}
                        className={`w-full py-3 rounded-lg border border-dashed flex items-center justify-center gap-2 transition-all ${
                            copyState === 'image'
                                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                                : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-indigo-500 hover:text-indigo-400'
                        }`}
                    >
                        {copyState === 'image' ? <Check size={16} /> : <ImageIcon size={16} />}
                        {copyState === 'image' ? 'Graph Copied to Clipboard!' : 'Copy Comparison Card as Image'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export type { ToneType, CopyStateType };
