
import React, { useState } from 'react';
import { Athlete, ActivityLog } from './types';
import { parseAthleteUpdate } from './geminiService';
import { Send, Sparkles, Loader2, Calendar, User, ArrowRight, CheckCircle, StickyNote, History } from 'lucide-react';

interface SmartLogWidgetProps {
    athlete: Athlete;
    onUpdate: (updatedAthlete: Athlete) => void;
}

export const SmartLogWidget: React.FC<SmartLogWidgetProps> = ({ athlete, onUpdate }) => {
    const [inputText, setInputText] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [preview, setPreview] = useState<{
        updates: Partial<Athlete>;
        summaryNote: string;
        detectedChanges: { field: string; oldVal: any; newVal: any }[];
    } | null>(null);

    const handleAnalyze = async () => {
        if (!inputText.trim()) return;
        setIsAnalyzing(true);
        try {
            const result = await parseAthleteUpdate(athlete, inputText);
            setPreview(result);
        } catch (e) {
            console.error(e);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleCommit = () => {
        if (!preview) return;

        // 1. Create Log Entry
        const newLog: ActivityLog = {
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
            type: preview.detectedChanges.length > 0 ? 'Update' : 'Note',
            content: preview.summaryNote,
            author: 'Me', // In a real app, get current user
            fieldChanges: preview.detectedChanges
        };

        // 2. Merge Updates (Deep merge simplified)
        const updatedAthlete = { ...athlete };
        
        // Helper to set nested value
        const setNested = (obj: any, updateObj: any) => {
            for (const key in updateObj) {
                if (typeof updateObj[key] === 'object' && updateObj[key] !== null && !Array.isArray(updateObj[key])) {
                    if (!obj[key]) obj[key] = {};
                    setNested(obj[key], updateObj[key]);
                } else {
                    obj[key] = updateObj[key];
                }
            }
        };
        setNested(updatedAthlete, preview.updates);

        // 3. Append Log
        updatedAthlete.activityLog = [newLog, ...(athlete.activityLog || [])];

        // 4. Save
        onUpdate(updatedAthlete);
        
        // Reset
        setInputText('');
        setPreview(null);
    };

    const formatDate = (iso: string) => {
        return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    return (
        <div className="flex flex-col h-full">
            
            {/* 1. INPUT AREA */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-6 shadow-lg relative z-20">
                <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Sparkles size={14}/> Smart Scout Log
                </h3>
                
                {!preview ? (
                    <>
                        <textarea 
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-slate-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none min-h-[80px] resize-none"
                            placeholder="Type unstructured notes... e.g. 'Call with Mom. Budget max is 15k. GPA improved to 3.4.'"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && e.metaKey) handleAnalyze();
                            }}
                        />
                        <div className="flex justify-between items-center mt-2">
                            <span className="text-[10px] text-slate-500">⌘ + Enter to log</span>
                            <button 
                                onClick={handleAnalyze}
                                disabled={!inputText.trim() || isAnalyzing}
                                className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all"
                            >
                                {isAnalyzing ? <Loader2 size={14} className="animate-spin"/> : <Send size={14}/>}
                                Log Update
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="animate-in fade-in zoom-in-95 duration-200">
                        <div className="bg-slate-950 rounded-lg p-3 border border-slate-700 mb-3">
                            <div className="text-xs text-slate-400 mb-2 font-bold uppercase">Proposed Changes</div>
                            
                            {preview.detectedChanges.length > 0 ? (
                                <div className="space-y-2">
                                    {preview.detectedChanges.map((change, idx) => (
                                        <div key={idx} className="flex items-center gap-2 text-xs bg-slate-900 p-2 rounded border border-slate-800">
                                            <span className="text-slate-400 font-mono">{change.field}:</span>
                                            <span className="text-red-400 line-through decoration-red-500/50">{String(change.oldVal || '-')}</span>
                                            <ArrowRight size={10} className="text-slate-600"/>
                                            <span className="text-emerald-400 font-bold">{String(change.newVal)}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-xs text-slate-500 italic">No data fields detected. Just logging a note.</div>
                            )}

                            <div className="mt-3 pt-2 border-t border-slate-800">
                                <div className="text-[10px] text-slate-500 uppercase font-bold mb-1">Log Summary</div>
                                <div className="text-xs text-slate-300 italic">"{preview.summaryNote}"</div>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <button 
                                onClick={() => setPreview(null)}
                                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 rounded-lg text-xs font-medium"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={handleCommit}
                                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2"
                            >
                                <CheckCircle size={14}/> Confirm Update
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* 2. TIMELINE FEED */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <History size={14}/> Activity History
                </h4>
                
                <div className="relative pl-4 border-l border-slate-800 space-y-6">
                    {athlete.activityLog?.map((log) => (
                        <div key={log.id} className="relative group">
                            {/* Dot */}
                            <div className={`absolute -left-[21px] top-0 w-3 h-3 rounded-full border-2 border-slate-900 ${log.type === 'Update' ? 'bg-emerald-500' : 'bg-slate-600'}`}></div>
                            
                            <div className="flex justify-between items-start mb-1">
                                <div className="text-xs font-bold text-slate-300">{log.type === 'Update' ? 'Data Update' : 'Scout Note'}</div>
                                <div className="text-[10px] text-slate-500 font-mono">{formatDate(log.timestamp)}</div>
                            </div>
                            
                            <p className="text-sm text-slate-400 leading-relaxed bg-slate-900/50 p-3 rounded-lg border border-slate-800/50 group-hover:border-slate-700 transition-colors">
                                {log.content}
                            </p>

                            {/* Show Diff if it exists */}
                            {log.fieldChanges && log.fieldChanges.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {log.fieldChanges.map((change, i) => (
                                        <span key={i} className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-mono">
                                            {change.field.split('.').pop()}: {change.newVal}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}

                    {/* Fallback Empty State */}
                    {(!athlete.activityLog || athlete.activityLog.length === 0) && (
                        <div className="text-center py-8 text-slate-600 text-xs">
                            No activity logged yet. Use the Smart Log above.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
