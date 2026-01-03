
import React, { useState, useRef } from 'react';
import { X, MessageSquarePlus, Send, Camera, Loader2, Bug, Lightbulb, Palette, Trash2, Check } from 'lucide-react';
import { generateImprovementPlan } from './geminiService';
import html2canvas from 'html2canvas';

export const FeedbackModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
    const [feedback, setFeedback] = useState('');
    const [aiPlan, setAiPlan] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [screenshot, setScreenshot] = useState<string | null>(null);
    const [isCapturing, setIsCapturing] = useState(false);
    const [category, setCategory] = useState<'Bug' | 'Feature' | 'Design' | null>(null);

    // Ref to hidden modal container to avoid capturing the modal itself
    const modalRef = useRef<HTMLDivElement>(null);

    if (!isOpen) return null;

    const handleCaptureScreen = async () => {
        setIsCapturing(true);
        try {
            // Hide the modal temporarily so we don't capture it
            if (modalRef.current) modalRef.current.style.opacity = '0';
            
            // Wait a tick for render
            await new Promise(resolve => setTimeout(resolve, 100));

            const canvas = await html2canvas(document.body, {
                ignoreElements: (element) => element.id === 'feedback-modal-root' // Optional safety
            });
            const image = canvas.toDataURL('image/png');
            setScreenshot(image);

            // Restore modal
            if (modalRef.current) modalRef.current.style.opacity = '1';
        } catch (e) {
            console.error("Screenshot failed", e);
            if (modalRef.current) modalRef.current.style.opacity = '1';
        } finally {
            setIsCapturing(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        
        // Append category to text if selected
        const fullFeedback = category ? `[Category: ${category}] ${feedback}` : feedback;

        // Call AI Service
        const plan = await generateImprovementPlan(fullFeedback, screenshot || undefined);
        setAiPlan(plan);
        setIsSubmitting(false);
    };

    const reset = () => {
        setAiPlan(null);
        setFeedback('');
        setScreenshot(null);
        setCategory(null);
        onClose();
    };

    return (
        <div id="feedback-modal-root" className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div ref={modalRef} className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl shadow-2xl p-6 transition-opacity duration-200 animate-in zoom-in-95">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <MessageSquarePlus className="text-indigo-400" />
                        Co-Design Feedback
                    </h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white"><X /></button>
                </div>

                {!aiPlan ? (
                    <form onSubmit={handleSubmit}>
                        <p className="text-slate-400 text-sm mb-4">
                            Help us build the best scouting app. Capture a screenshot to give us visual context.
                        </p>

                        {/* Quick Tags */}
                        <div className="flex gap-2 mb-4">
                            {[
                                { id: 'Bug', icon: <Bug size={14}/>, color: 'bg-red-500/10 text-red-400 border-red-500/30' },
                                { id: 'Feature', icon: <Lightbulb size={14}/>, color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30' },
                                { id: 'Design', icon: <Palette size={14}/>, color: 'bg-purple-500/10 text-purple-400 border-purple-500/30' }
                            ].map((tag) => (
                                <button
                                    key={tag.id}
                                    type="button"
                                    onClick={() => setCategory(tag.id as any)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-medium border flex items-center gap-1.5 transition-all ${
                                        category === tag.id ? `${tag.color} ring-1 ring-offset-1 ring-offset-slate-900` : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
                                    }`}
                                >
                                    {tag.icon} {tag.id}
                                </button>
                            ))}
                        </div>

                        {/* Screenshot Area */}
                        <div className="mb-4">
                            {!screenshot ? (
                                <button
                                    type="button"
                                    onClick={handleCaptureScreen}
                                    disabled={isCapturing}
                                    className="w-full h-24 border-2 border-dashed border-slate-700 rounded-lg flex flex-col items-center justify-center text-slate-500 hover:text-indigo-400 hover:border-indigo-500/50 hover:bg-slate-800/50 transition-all gap-2"
                                >
                                    {isCapturing ? <Loader2 className="animate-spin" /> : <Camera size={24} />}
                                    <span className="text-xs font-medium">{isCapturing ? 'Capturing screen...' : 'Attach Screenshot (Recommended)'}</span>
                                </button>
                            ) : (
                                <div className="relative rounded-lg overflow-hidden border border-slate-700 group">
                                    <img src={screenshot} alt="Screenshot" className="w-full h-32 object-cover object-top opacity-70 group-hover:opacity-100 transition-opacity" />
                                    <div className="absolute top-2 right-2 flex gap-2">
                                        <div className="bg-emerald-500 text-white text-[10px] px-2 py-1 rounded-full flex items-center gap-1 shadow-lg">
                                            <Check size={10} strokeWidth={3} /> Attached
                                        </div>
                                        <button 
                                            type="button" 
                                            onClick={() => setScreenshot(null)}
                                            className="bg-slate-900/80 text-red-400 p-1 rounded-full hover:bg-red-500 hover:text-white transition-colors"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <textarea 
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none min-h-[100px] text-sm"
                            placeholder="Describe what needs to change..."
                            value={feedback}
                            onChange={(e) => setFeedback(e.target.value)}
                            required
                        />

                        <div className="flex justify-end mt-4">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg font-medium flex items-center gap-2 disabled:opacity-50 shadow-lg shadow-indigo-500/20 transition-all hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 active:scale-[0.98]"
                            >
                                {isSubmitting ? <><Loader2 size={16} className="animate-spin"/> Analyzing...</> : <><Send size={16} /> Submit Feedback</>}
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="space-y-4 animate-in fade-in zoom-in-95">
                        <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-lg text-emerald-400 text-sm flex items-start gap-3">
                            <Check className="mt-0.5 shrink-0" size={16} /> 
                            <div>
                                <div className="font-bold mb-1">Feedback Received & Analyzed</div>
                                <div className="text-xs text-emerald-400/70">
                                    Our AI has reviewed your feedback {screenshot ? "and screenshot" : ""} and created a dev ticket.
                                </div>
                            </div>
                        </div>
                        <div className="bg-slate-800 rounded-lg p-4 text-sm text-slate-300 whitespace-pre-line border border-slate-700 max-h-[300px] overflow-y-auto custom-scrollbar">
                            {aiPlan}
                        </div>
                        <button 
                            onClick={reset}
                            className="w-full bg-slate-700 hover:bg-slate-600 text-white py-2 rounded-lg mt-2 font-medium transition-colors"
                        >
                            Close & Continue
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};
