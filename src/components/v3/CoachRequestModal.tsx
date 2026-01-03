
import React, { useState } from 'react';
import { X, Sparkles, Search, ArrowRight, Loader2, MessageSquareQuote } from 'lucide-react';
import { parseCoachCriteria } from './geminiService';
import { CoachRequestFilters } from './types';

interface CoachRequestModalProps {
    isOpen: boolean;
    onClose: () => void;
    onApply: (filters: CoachRequestFilters) => void;
}

export const CoachRequestModal: React.FC<CoachRequestModalProps> = ({ isOpen, onClose, onApply }) => {
    const [inputText, setInputText] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    if (!isOpen) return null;

    const handleAnalyze = async () => {
        if (!inputText.trim()) return;
        setIsAnalyzing(true);
        try {
            const filters = await parseCoachCriteria(inputText);
            if (filters) {
                onApply(filters);
                onClose();
            } else {
                alert("Could not understand the request. Try being more specific.");
            }
        } catch (e) {
            console.error(e);
        } finally {
            setIsAnalyzing(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[80] flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                
                {/* Header with Gradient */}
                <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white relative overflow-hidden">
                    <Sparkles className="absolute -top-4 -right-4 text-white/10 w-32 h-32" />
                    <div className="relative z-10 flex justify-between items-start">
                        <div>
                            <h2 className="text-2xl font-bold flex items-center gap-2">
                                <Search className="w-6 h-6" strokeWidth={3} />
                                Magic Search
                            </h2>
                            <p className="text-indigo-100 text-sm mt-1">
                                Paste a coach's email, a WhatsApp message, or type your own notes. 
                                We'll find the best athletes for you.
                            </p>
                        </div>
                        <button 
                            onClick={onClose} 
                            className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition-colors text-white"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>

                <div className="p-6 bg-slate-950">
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-4 shadow-inner">
                        <div className="flex gap-3">
                            <MessageSquareQuote className="text-slate-500 shrink-0 mt-1" size={20} />
                            <textarea 
                                autoFocus
                                className="w-full bg-transparent border-none text-slate-200 text-base placeholder:text-slate-600 focus:ring-0 focus:outline-none min-h-[150px] resize-none"
                                placeholder="e.g. 'Coach Smith from UNC is looking for a 2026 Center Back. Must be tall (over 185cm), have a GPA above 3.5, and budget isn't an issue. Needs to be athletic.'"
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex justify-between items-center">
                        <div className="text-xs text-slate-500 font-medium">
                            <span className="text-indigo-400">Pro Tip:</span> Be specific about year (2025/26), position, and academic needs.
                        </div>
                        <button 
                            onClick={handleAnalyze}
                            disabled={!inputText.trim() || isAnalyzing}
                            className="bg-white text-indigo-600 hover:bg-indigo-50 disabled:opacity-50 disabled:cursor-not-allowed px-8 py-3 rounded-xl font-bold text-sm shadow-lg shadow-indigo-500/10 flex items-center gap-2 transition-all transform active:scale-95"
                        >
                            {isAnalyzing ? <Loader2 className="animate-spin" /> : <Sparkles size={18} />}
                            {isAnalyzing ? 'Analyzing Request...' : 'Find Matches'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
