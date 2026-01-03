
import React, { useState, useRef, useEffect } from 'react';
import { Athlete } from './types';
import { X, Copy, Mail, Smartphone, Check, Image as ImageIcon, Loader2, Sparkles, Download } from 'lucide-react';
import html2canvas from 'html2canvas';

interface QuickShareModalProps {
    athlete: Athlete | null;
    onClose: () => void;
}

export const QuickShareModal: React.FC<QuickShareModalProps> = ({ athlete, onClose }) => {
    const [activeTab, setActiveTab] = useState<'evaluation' | 'whatsapp' | 'visual'>('evaluation');
    const [copyState, setCopyState] = useState<'idle' | 'copying' | 'copied'>('idle');
    const [imageState, setImageState] = useState<'idle' | 'generating' | 'copied'>('idle');
    const cardRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setCopyState('idle');
    }, [activeTab]);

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
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 w-full max-w-5xl rounded-2xl shadow-2xl flex flex-col md:flex-row overflow-hidden animate-in zoom-in-95 duration-200 h-[650px]">
                
                {/* LEFT SIDE: VISUAL CARD (Hidden from UI flow but visible for user to see what they are generating) */}
                <div className="w-full md:w-[45%] bg-slate-950 p-8 flex flex-col items-center justify-center relative border-r border-slate-800">
                    <div className="absolute top-4 left-4 text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                        <ImageIcon size={14}/> Live Card Preview
                    </div>

                    {/* --- THE CARD COMPONENT --- */}
                    <div 
                        id="player-eval-card"
                        ref={cardRef}
                        className="w-[340px] aspect-[4/5] bg-slate-900 rounded-2xl relative overflow-hidden flex flex-col shadow-2xl border border-slate-700"
                    >
                        {/* Background & Gradient */}
                        <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950"></div>
                        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 rounded-full blur-[80px]"></div>
                        <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-[60px]"></div>

                        {/* Header */}
                        <div className="relative z-10 p-5 flex justify-between items-center border-b border-white/5">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 bg-white text-slate-900 rounded-lg flex items-center justify-center font-black text-sm">A</div>
                                <span className="font-bold text-white tracking-wider text-sm">ATHLETES USA</span>
                            </div>
                            <div className="px-3 py-1 bg-white/10 rounded-full border border-white/10 text-[10px] font-bold text-white uppercase backdrop-blur-md">
                                {athlete.cohort} Class
                            </div>
                        </div>

                        {/* Hero Section */}
                        <div className="relative z-10 flex-1 flex flex-col items-center pt-6">
                            <div className="w-28 h-28 rounded-full p-1 bg-gradient-to-br from-indigo-500 to-emerald-500 mb-4 shadow-xl">
                                <img 
                                    src={athlete.photoUrl} 
                                    className="w-full h-full object-cover rounded-full border-4 border-slate-900 bg-slate-800"
                                    crossOrigin="anonymous" 
                                />
                            </div>
                            
                            <h2 className="text-2xl font-black text-white text-center leading-none mb-1 px-4">{athlete.fullName}</h2>
                            <div className="text-indigo-400 font-bold text-sm uppercase tracking-wide mb-6">
                                {athlete.position.primary} • {athlete.strongFoot} Footed
                            </div>

                            {/* Metrics Grid */}
                            <div className="w-full px-6 grid grid-cols-2 gap-3 mb-6">
                                <div className="bg-white/5 p-3 rounded-xl border border-white/5 backdrop-blur-sm">
                                    <div className="text-[9px] text-slate-400 uppercase font-bold mb-1">Academics</div>
                                    <div className="text-sm font-bold text-white">
                                        GPA: <span className="text-emerald-400">{athlete.academic.gpa.toFixed(1)}</span>
                                    </div>
                                    {athlete.academic.toefl && (
                                        <div className="text-xs text-slate-300">TOEFL: {athlete.academic.toefl}</div>
                                    )}
                                </div>
                                <div className="bg-white/5 p-3 rounded-xl border border-white/5 backdrop-blur-sm">
                                    <div className="text-[9px] text-slate-400 uppercase font-bold mb-1">Budget</div>
                                    <div className="text-lg font-bold text-white">
                                        {athlete.budget.max > 0 ? `${(athlete.budget.max/1000).toFixed(1)}k` : 'Full'}
                                    </div>
                                    <div className="text-[9px] text-slate-400 uppercase">{athlete.budget.currency}</div>
                                </div>
                            </div>

                            {/* Major / Footer */}
                            <div className="w-full px-6">
                                <div className="bg-indigo-600/20 border border-indigo-500/30 p-3 rounded-xl text-center">
                                    <div className="text-[9px] text-indigo-300 uppercase font-bold mb-1">Intended Major</div>
                                    <div className="text-xs font-bold text-white line-clamp-1">{athlete.academic.major || 'Undecided'}</div>
                                </div>
                            </div>
                        </div>

                        {/* Bottom Bar */}
                        <div className="relative z-10 p-4 mt-auto text-center">
                            <div className="text-[9px] text-slate-500 font-mono">ID: {athlete.athleteId} • Verified Profile</div>
                        </div>
                    </div>

                    <div className="mt-6 flex gap-3">
                        <button 
                            onClick={handleCopyImage}
                            disabled={imageState !== 'idle'}
                            className={`px-6 py-2 rounded-full font-bold text-sm flex items-center gap-2 transition-all ${
                                imageState === 'copied' 
                                ? 'bg-emerald-500 text-white' 
                                : 'bg-white text-slate-900 hover:bg-indigo-50'
                            }`}
                        >
                            {imageState === 'generating' ? <Loader2 size={14} className="animate-spin"/> : imageState === 'copied' ? <Check size={14}/> : <ImageIcon size={14}/>}
                            {imageState === 'generating' ? 'Rendering...' : imageState === 'copied' ? 'Image Copied!' : 'Copy Image'}
                        </button>
                    </div>
                </div>

                {/* RIGHT SIDE: TEXT TOOLS */}
                <div className="w-full md:w-[55%] flex flex-col bg-slate-900">
                    <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                        <div>
                            <h3 className="font-bold text-white flex items-center gap-2 text-lg">
                                <Sparkles className="text-indigo-500" size={20} />
                                Quick Evaluation Share
                            </h3>
                            <p className="text-slate-400 text-xs mt-1">Generate formatted text for WhatsApp or Email.</p>
                        </div>
                        <button onClick={onClose} className="text-slate-400 hover:text-white p-2 rounded-full hover:bg-slate-800 transition-colors">
                            <X size={20} />
                        </button>
                    </div>

                    <div className="p-6 flex-1 flex flex-col">
                        {/* Tab Selector */}
                        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 mb-6">
                            <button 
                                onClick={() => setActiveTab('evaluation')}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'evaluation' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                            >
                                <Sparkles size={14}/> Evaluation
                            </button>
                            <button 
                                onClick={() => setActiveTab('whatsapp')}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'whatsapp' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                            >
                                <Smartphone size={14}/> WhatsApp
                            </button>
                        </div>

                        {/* Text Preview Area */}
                        <div className="flex-1 bg-slate-950 rounded-xl border border-slate-800 p-4 relative group">
                            <div className="absolute top-3 right-3 opacity-100 transition-opacity z-10">
                                <button 
                                    onClick={handleCopyText}
                                    className={`p-2 rounded-lg border shadow-sm transition-all ${copyState === 'copied' ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'}`}
                                    title="Copy Text Only"
                                >
                                    {copyState === 'copied' ? <Check size={16}/> : <Copy size={16}/>}
                                </button>
                            </div>
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                                Preview output
                                {copyState === 'copied' && <span className="text-emerald-400 text-[10px] normal-case animate-in fade-in slide-in-from-left-1">- Copied to clipboard!</span>}
                            </h4>
                            <textarea 
                                className="w-full h-full bg-transparent text-sm text-slate-300 font-mono leading-relaxed resize-none focus:outline-none"
                                value={getShareText()}
                                readOnly
                            />
                        </div>

                        {/* Quick Tip */}
                        <div className="mt-4 p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex gap-3 items-center">
                            <div className="p-2 bg-indigo-500/20 rounded-full text-indigo-400">
                                <Smartphone size={14} />
                            </div>
                            <div className="text-xs text-indigo-200">
                                <strong>Pro Workflow:</strong> Copy the <strong>Image</strong> (Left) then paste the <strong>Text</strong> (Above) as the caption in WhatsApp.
                            </div>
                        </div>

                    </div>
                </div>

            </div>
        </div>
    );
};
