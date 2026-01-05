/**
 * SmartLogWidget - FM-Style Activity Logger
 *
 * Uses drawer__* CSS classes for consistent spacing.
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
            <div className="drawer__card-header">
                <div className="drawer__header-row">
                    <Sparkles size={14} className="text-[var(--fm-pink)]" />
                    <h3 className="drawer__section-title">Smart Scout Log</h3>
                </div>
            </div>

            {/* Input Area */}
            <div className="drawer__card-body drawer__card-body--border">
                {!preview ? (
                    <>
                        <textarea
                            className="drawer__textarea drawer__textarea--short"
                            placeholder="Type unstructured notes... e.g. 'Call with Mom. Budget max is 15k. GPA improved to 3.4.'"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && e.metaKey) handleAnalyze();
                            }}
                        />
                        <div className="drawer__input-footer">
                            <span className="drawer__hint">⌘ + Enter to log</span>
                            <button
                                onClick={handleAnalyze}
                                disabled={!inputText.trim() || isAnalyzing}
                                className="drawer__btn-primary"
                            >
                                {isAnalyzing ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                                Log Update
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="drawer__preview-changes">
                        <div className="drawer__preview-card">
                            <div className="drawer__section-title drawer__section-title--mb">Proposed Changes</div>

                            {preview.detectedChanges.length > 0 ? (
                                <div className="drawer__change-list">
                                    {preview.detectedChanges.map((change, idx) => (
                                        <div key={idx} className="drawer__change-item">
                                            <span className="drawer__change-field">{change.field}:</span>
                                            <span className="drawer__change-old">{String(change.oldVal || '—')}</span>
                                            <ArrowRight size={10} className="drawer__change-arrow" />
                                            <span className="drawer__change-new">{String(change.newVal)}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="drawer__no-changes">No data fields detected. Logging as note.</div>
                            )}

                            <div className="drawer__preview-summary">
                                <div className="drawer__section-title drawer__section-title--sm">Log Summary</div>
                                <div className="drawer__summary-text">"{preview.summaryNote}"</div>
                            </div>
                        </div>

                        <div className="drawer__preview-actions">
                            <button onClick={() => setPreview(null)} className="drawer__btn-text">Cancel</button>
                            <button onClick={handleCommit} className="drawer__btn-confirm">
                                <CheckCircle size={13} /> Confirm
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Activity Timeline */}
            <div className="drawer__timeline-container">
                <div className="drawer__timeline-header">
                    <History size={12} className="drawer__timeline-icon" />
                    <h4 className="drawer__section-title">Activity History</h4>
                </div>

                <div className="drawer__timeline">
                    {athlete.activityLog?.map((log) => (
                        <div key={log.id} className="drawer__timeline-item">
                            {/* Timeline dot */}
                            <div className={`drawer__timeline-dot ${log.type === 'Update' ? 'drawer__timeline-dot--update' : ''}`} />

                            <div className="drawer__timeline-meta">
                                <div className="drawer__timeline-type">
                                    <MessageSquare size={10} />
                                    <span>{log.type === 'Update' ? 'Data Update' : 'Scout Note'}</span>
                                </div>
                                <span className="drawer__timeline-date">{formatDate(log.timestamp)}</span>
                            </div>

                            <p className="drawer__timeline-content">{log.content}</p>

                            {log.fieldChanges && log.fieldChanges.length > 0 && (
                                <div className="drawer__timeline-badges">
                                    {log.fieldChanges.map((change, i) => (
                                        <span key={i} className="drawer__timeline-badge">
                                            {change.field.split('.').pop()}: {change.newVal}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}

                    {(!athlete.activityLog || athlete.activityLog.length === 0) && (
                        <div className="drawer__timeline-empty">
                            No activity logged yet. Use the Smart Log above.
                        </div>
                    )}
                </div>
            </div>
        </FMPanel>
    );
};
