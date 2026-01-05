/**
 * SmartLogWidget - FM-Style Activity Logger
 *
 * AI-powered note parsing with FM panel styling and visual depth.
 */

import React, { useState } from 'react';
import { Athlete, ActivityLog } from './types';
import { parseAthleteUpdate } from './geminiService';
import { Send, Sparkles, Loader2, ArrowRight, CheckCircle, History, MessageSquare } from 'lucide-react';
import { FMPanel } from './ui';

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

        const newLog: ActivityLog = {
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
            type: preview.detectedChanges.length > 0 ? 'Update' : 'Note',
            content: preview.summaryNote,
            author: 'Me',
            fieldChanges: preview.detectedChanges
        };

        const updatedAthlete = { ...athlete };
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
        updatedAthlete.activityLog = [newLog, ...(athlete.activityLog || [])];
        onUpdate(updatedAthlete);
        setInputText('');
        setPreview(null);
    };

    const formatDate = (iso: string) => {
        return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    return (
        <FMPanel noPadding className="flex flex-col h-full">
            {/* Header */}
            <div className="layout-card-header">
                <div className="layout-row-sm">
                    <Sparkles size={14} className="text-[var(--fm-pink)]" />
                    <h3 className="layout-section-title">Smart Scout Log</h3>
                </div>
            </div>

            {/* Input Area */}
            <div className="layout-card-body border-b border-[var(--fm-border)]/50">
                {!preview ? (
                    <>
                        <textarea
                            className="layout-input min-h-[70px] resize-none shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)]"
                            placeholder="Type unstructured notes... e.g. 'Call with Mom. Budget max is 15k. GPA improved to 3.4.'"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && e.metaKey) handleAnalyze();
                            }}
                        />
                        <div className="layout-between mt-4">
                            <span className="text-[10px] text-slate-600">⌘ + Enter to log</span>
                            <button
                                onClick={handleAnalyze}
                                disabled={!inputText.trim() || isAnalyzing}
                                className="layout-btn bg-[var(--fm-pink)] hover:bg-[var(--fm-pink-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-white text-[11px] font-bold layout-row-sm shadow-[0_2px_8px_rgba(233,30,99,0.3)]"
                            >
                                {isAnalyzing ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                                Log Update
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="layout-stack animate-in fade-in zoom-in-95 duration-200">
                        <div className="layout-card">
                            <div className="layout-section-title mb-3">Proposed Changes</div>

                            {preview.detectedChanges.length > 0 ? (
                                <div className="layout-stack-sm">
                                    {preview.detectedChanges.map((change, idx) => (
                                        <div key={idx} className="layout-row text-[11px] bg-[var(--fm-bg-tertiary)] p-4 rounded border border-[var(--fm-border)]/50">
                                            <span className="text-slate-500 font-mono text-[10px]">{change.field}:</span>
                                            <span className="text-red-400 line-through opacity-60">{String(change.oldVal || '—')}</span>
                                            <ArrowRight size={10} className="text-slate-600" />
                                            <span className="text-[var(--fm-green)] font-semibold">{String(change.newVal)}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-[11px] text-slate-500 italic">No data fields detected. Logging as note.</div>
                            )}

                            <div className="mt-4 pt-3 border-t border-[var(--fm-border)]/50">
                                <div className="layout-section-title mb-1">Log Summary</div>
                                <div className="text-[12px] text-slate-300 italic">"{preview.summaryNote}"</div>
                            </div>
                        </div>

                        <div className="layout-row">
                            <button onClick={() => setPreview(null)} className="flex-1 layout-btn">Cancel</button>
                            <button
                                onClick={handleCommit}
                                className="flex-1 layout-btn bg-[var(--fm-green)] hover:brightness-110 text-white font-bold layout-row justify-center shadow-[0_2px_8px_rgba(76,175,80,0.3)]"
                            >
                                <CheckCircle size={13} /> Confirm
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Activity Timeline */}
            <div className="flex-1 overflow-y-auto custom-scrollbar layout-card-body">
                <div className="layout-row-sm mb-6">
                    <History size={12} className="text-slate-500" />
                    <h4 className="layout-section-title">Activity History</h4>
                </div>

                <div className="relative pl-5 border-l border-[var(--fm-border)]/50 layout-stack-sm">
                    {athlete.activityLog?.map((log) => (
                        <div key={log.id} className="relative group">
                            {/* Timeline dot */}
                            <div className={`absolute -left-[18px] top-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--fm-bg-secondary)] ${log.type === 'Update' ? 'bg-[var(--fm-green)]' : 'bg-slate-600'}`} />

                            <div className="layout-between mb-1">
                                <div className="layout-row-sm">
                                    <MessageSquare size={10} className="text-slate-600" />
                                    <span className="text-[10px] font-semibold text-slate-400">
                                        {log.type === 'Update' ? 'Data Update' : 'Scout Note'}
                                    </span>
                                </div>
                                <span className="text-[9px] text-slate-600 font-mono">{formatDate(log.timestamp)}</span>
                            </div>

                            <p className="text-[11px] text-slate-400 leading-relaxed bg-[var(--fm-bg-header)]/50 p-4 rounded border border-[var(--fm-border)]/30 group-hover:border-[var(--fm-border)]/60 transition-colors">
                                {log.content}
                            </p>

                            {log.fieldChanges && log.fieldChanges.length > 0 && (
                                <div className="mt-2 layout-row flex-wrap">
                                    {log.fieldChanges.map((change, i) => (
                                        <span key={i} className="text-[9px] bg-[var(--fm-green)]/10 text-[var(--fm-green)] border border-[var(--fm-green)]/20 px-2 py-0.5 rounded font-mono">
                                            {change.field.split('.').pop()}: {change.newVal}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}

                    {(!athlete.activityLog || athlete.activityLog.length === 0) && (
                        <div className="text-center py-6 text-slate-600 text-[11px]">
                            No activity logged yet. Use the Smart Log above.
                        </div>
                    )}
                </div>
            </div>
        </FMPanel>
    );
};
