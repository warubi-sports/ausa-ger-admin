
import React, { useState, useRef, useEffect } from 'react';
import { Athlete } from './types';
import { X, Copy, Mail, Smartphone, Check, Image as ImageIcon, Loader2, Sparkles, Download } from 'lucide-react';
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
    const [activeTab, setActiveTab] = useState<'evaluation' | 'whatsapp' | 'visual'>('evaluation');
    const [copyState, setCopyState] = useState<'idle' | 'copying' | 'copied'>('idle');
    const [imageState, setImageState] = useState<'idle' | 'generating' | 'copied'>('idle');
    const [imageError, setImageError] = useState(false);
    const cardRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setCopyState('idle');
    }, [activeTab]);

    // Reset image error when athlete changes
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
        
        // 1. THE "BETTER" EVALUATION FORMAT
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
        
        // 2. WHATSAPP SHORT FORMAT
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
                backgroundColor: '#0f172a',
                scale: 2,
                useCORS: true,
                logging: false
            });
            
            canvas.toBlob(async (blob) => {
                if (blob) {
                    const item = new ClipboardItem({ "image/png": blob });
                    await navigator.clipboard.write([item]);
                    setImageState('copied');
                    setTimeout(() => setImageState('idle'), 2000);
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
        <div className="layout-modal-backdrop z-[100]">
            <div className="layout-modal w-full max-w-5xl flex flex-col md:flex-row h-[650px] animate-in zoom-in-95 duration-200">

                {/* LEFT SIDE: VISUAL CARD (Hidden from UI flow but visible for user to see what they are generating) */}
                <div className="w-full md:w-[45%] bg-[var(--fm-bg-primary)] p-8 flex flex-col items-center justify-center relative border-r border-[var(--fm-border)]">
                    <div className="absolute top-4 left-4 layout-section-title layout-row-sm">
                        <ImageIcon size={14}/> Live Card Preview
                    </div>

                    {/* --- THE CARD COMPONENT --- */}
                    <div
                        id="player-eval-card"
                        ref={cardRef}
                        className="w-[340px] aspect-[4/5] bg-slate-900 rounded-2xl relative overflow-hidden flex flex-col shadow-2xl border border-slate-700/50"
                    >
                        {/* Background - Simplified gradient */}
                        <div className="absolute inset-0 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950"></div>
                        <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-indigo-600/20 to-transparent"></div>

                        {/* Header */}
                        <div className="relative z-10 px-5 pt-4 pb-3 flex justify-between items-center">
                            <div className="flex items-center gap-2">
                                <div className="w-7 h-7 bg-white text-slate-900 rounded-lg flex items-center justify-center font-black text-xs">A</div>
                                <span className="font-bold text-white tracking-wider text-xs">ATHLETES USA</span>
                            </div>
                            <div className="px-3 py-1 bg-indigo-500/30 rounded-full border border-indigo-400/30 text-[10px] font-bold text-indigo-300 uppercase">
                                {athlete.cohort} Class
                            </div>
                        </div>

                        {/* Hero Section */}
                        <div className="relative z-10 flex-1 flex flex-col items-center pt-4">
                            {/* Photo or Initials Avatar */}
                            <div className="w-28 h-28 rounded-full p-[3px] bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 mb-5 shadow-xl shadow-indigo-500/20">
                                {athlete.photoUrl && !imageError ? (
                                    <img
                                        src={athlete.photoUrl}
                                        className="w-full h-full object-cover rounded-full border-[3px] border-slate-900 bg-slate-800"
                                        crossOrigin="anonymous"
                                        onError={() => setImageError(true)}
                                    />
                                ) : (
                                    <div
                                        className="w-full h-full rounded-full border-[3px] border-slate-900 flex items-center justify-center text-3xl font-black text-white"
                                        style={{ backgroundColor: getAvatarColor(athlete.fullName) }}
                                    >
                                        {getInitials(athlete.fullName)}
                                    </div>
                                )}
                            </div>

                            {/* Name - More prominent */}
                            <h2 className="text-2xl font-black text-white text-center leading-tight mb-1 px-4 tracking-tight">
                                {athlete.fullName.toUpperCase()}
                            </h2>
                            <div className="text-indigo-400 font-semibold text-sm uppercase tracking-wider mb-6">
                                {athlete.position.primary}{athlete.strongFoot ? ` · ${athlete.strongFoot} Footed` : ''}
                            </div>

                            {/* Metrics - Cleaner 2-column */}
                            <div className="w-full px-5 grid grid-cols-2 gap-3 mb-4">
                                <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/50 text-center">
                                    <div className="text-2xl font-black text-emerald-400 mb-1">
                                        {athlete.academic.gpa.toFixed(1)}
                                    </div>
                                    <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">GPA</div>
                                </div>
                                <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/50 text-center">
                                    <div className="text-2xl font-black text-white mb-1">
                                        {athlete.budget.max > 0
                                            ? `$${athlete.budget.max.toLocaleString()}`
                                            : 'Full Aid'}
                                    </div>
                                    <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Budget</div>
                                </div>
                            </div>

                            {/* Major */}
                            <div className="w-full px-5">
                                <div className="bg-indigo-500/15 border border-indigo-500/25 px-4 py-3 rounded-xl text-center">
                                    <div className="text-[10px] text-indigo-300 uppercase font-bold mb-0.5 tracking-wider">Intended Major</div>
                                    <div className="text-sm font-semibold text-white line-clamp-1">{athlete.academic.major || 'Undecided'}</div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="relative z-10 px-5 py-3 mt-auto text-center border-t border-slate-700/30">
                            <div className="text-[10px] text-slate-500 font-medium tracking-wide">
                                #{athlete.athleteId} · Athletes USA Verified
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 layout-row">
                        <button
                            onClick={handleCopyImage}
                            disabled={imageState !== 'idle'}
                            className={`layout-btn layout-row-sm px-6 font-bold ${
                                imageState === 'copied'
                                ? 'bg-[var(--fm-green)] text-white'
                                : 'bg-white text-slate-900 hover:bg-slate-100'
                            }`}
                        >
                            {imageState === 'generating' ? <Loader2 size={14} className="animate-spin"/> : imageState === 'copied' ? <Check size={14}/> : <ImageIcon size={14}/>}
                            {imageState === 'generating' ? 'Rendering...' : imageState === 'copied' ? 'Image Copied!' : 'Copy Image'}
                        </button>
                    </div>
                </div>

                {/* RIGHT SIDE: TEXT TOOLS */}
                <div className="w-full md:w-[55%] flex flex-col bg-[var(--fm-bg-secondary)]">
                    <div className="layout-modal-header">
                        <div className="layout-stack-sm">
                            <h3 className="font-bold text-white layout-row text-lg">
                                <Sparkles className="text-[var(--fm-pink)]" size={20} />
                                Quick Evaluation Share
                            </h3>
                            <p className="text-slate-400 text-xs">Generate formatted text for WhatsApp or Email.</p>
                        </div>
                        <button onClick={onClose} className="text-slate-400 hover:text-white p-2 rounded-full hover:bg-[var(--fm-bg-tertiary)] transition-colors">
                            <X size={20} />
                        </button>
                    </div>

                    <div className="layout-modal-body flex-1 flex flex-col">
                        {/* Tab Selector */}
                        <div className="layout-tabs mb-6">
                            <button
                                onClick={() => setActiveTab('evaluation')}
                                className={`flex-1 layout-tab justify-center ${activeTab === 'evaluation' ? 'bg-[var(--fm-pink)] text-white shadow-lg' : ''}`}
                            >
                                <Sparkles size={14}/> Evaluation
                            </button>
                            <button
                                onClick={() => setActiveTab('whatsapp')}
                                className={`flex-1 layout-tab justify-center ${activeTab === 'whatsapp' ? 'bg-[var(--fm-green)] text-white shadow-lg' : ''}`}
                            >
                                <Smartphone size={14}/> WhatsApp
                            </button>
                        </div>

                        {/* Text Preview Area */}
                        <div className="flex-1 layout-card p-4 relative group">
                            <div className="absolute top-3 right-3 z-10">
                                <button
                                    onClick={handleCopyText}
                                    className={`layout-btn p-2 ${copyState === 'copied' ? 'bg-[var(--fm-green)] border-[var(--fm-green)] text-white' : ''}`}
                                    title="Copy Text Only"
                                >
                                    {copyState === 'copied' ? <Check size={16}/> : <Copy size={16}/>}
                                </button>
                            </div>
                            <h4 className="layout-section-title layout-row-sm mb-2">
                                Preview output
                                {copyState === 'copied' && <span className="text-[var(--fm-green)] text-[10px] normal-case animate-in fade-in slide-in-from-left-1">- Copied to clipboard!</span>}
                            </h4>
                            <textarea
                                className="w-full h-full bg-transparent text-sm text-slate-300 font-mono leading-relaxed resize-none focus:outline-none"
                                value={getShareText()}
                                readOnly
                            />
                        </div>

                        {/* Quick Tip */}
                        <div className="mt-4 layout-card-highlight layout-row">
                            <div className="p-2 bg-[var(--fm-pink)]/20 rounded-full text-[var(--fm-pink)]">
                                <Smartphone size={14} />
                            </div>
                            <div className="text-xs text-slate-300">
                                <strong>Pro Workflow:</strong> Copy the <strong>Image</strong> (Left) then paste the <strong>Text</strong> (Above) as the caption in WhatsApp.
                            </div>
                        </div>

                    </div>
                </div>

            </div>
        </div>
    );
};
