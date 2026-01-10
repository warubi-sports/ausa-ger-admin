/**
 * AthleteDrawer - Main athlete detail panel
 *
 * Orchestrates state and renders tabs for athlete profile management.
 * Each tab is extracted to its own module under athlete-drawer/tabs/.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Athlete, Coach, University } from './types';
import { generateAthleteAnalysis, rewritePitch, generateLegacyPitch } from './geminiService';
import { calculateAthleticScore, calculateAcademicScore, findBestHistoricMatch } from './scoringEngine';
import { DataHealthRing } from './DataHealthRing';
import { PlacementTargets } from './PlacementTargets';
import { updateAthlete } from '../../lib/athleteService';
import {
    X, Trophy, Briefcase, GraduationCap, User, Activity, Send, Pencil, Save, Share2, Target
} from 'lucide-react';

// Import extracted modules
import {
    generatePitchText,
    generateWhatsAppText,
    generateSpecificCoachPitch,
} from './athlete-drawer';

import {
    OverviewTab,
    AthleticTab,
    AcademicTab,
    OutreachTab,
    AdminTab,
    AlumniTab,
} from './athlete-drawer';

interface AthleteDrawerProps {
    athlete: Athlete | null;
    allAthletes?: Athlete[];
    initialFocus?: string | null;
    onClose: () => void;
    onSave?: (athlete: Athlete) => void;
    onShare?: (athlete: Athlete) => void;
    onViewComparison?: (prospectId: string, matchId: string) => void;
}

type TabType = 'overview' | 'athletic' | 'academic' | 'targets' | 'outreach' | 'admin' | 'alumni';

export const AthleteDrawer: React.FC<AthleteDrawerProps> = ({
    athlete,
    allAthletes = [],
    initialFocus,
    onClose,
    onSave,
    onShare,
    onViewComparison
}) => {
    // Look up full athlete from allAthletes (includes history/stats from useAthleteData)
    // This fixes tooltip/scoring issues when athlete comes from global search
    const fullAthlete = useMemo(() => {
        if (!athlete) return null;
        return allAthletes.find(a => a.id === athlete.id) || athlete;
    }, [athlete, allAthletes]);

    const [activeTab, setActiveTab] = useState<TabType>('overview');
    const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
    const [aiAnalysisAt, setAiAnalysisAt] = useState<string | null>(null);
    const [loadingAi, setLoadingAi] = useState(false);

    // Pitch / Outreach State
    const [outreachMode, setOutreachMode] = useState<'Email' | 'WhatsApp'>('Email');
    const [pitchText, setPitchText] = useState('');
    const [pitchTone, setPitchTone] = useState<'Professional' | 'Exciting' | 'Academic-Focus' | 'Legacy-Match'>('Professional');
    const [isRewritingPitch, setIsRewritingPitch] = useState(false);
    const [pitchCopied, setPitchCopied] = useState(false);

    // Edit State
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<Athlete | null>(null);
    const [quickEditField, setQuickEditField] = useState<string | null>(null);

    const isPlaced = fullAthlete?.status === 'Placed';

    // Initialize form data and calculate scores
    useEffect(() => {
        if (fullAthlete) {
            const athleticBreakdown = calculateAthleticScore(fullAthlete);
            const academicBreakdown = calculateAcademicScore(fullAthlete);

            const finalData = {
                ...fullAthlete,
                scores: {
                    ...fullAthlete.scores,
                    athletic: athleticBreakdown.total,
                    academic: academicBreakdown.total,
                    athleticBreakdown,
                    academicBreakdown
                }
            };
            setFormData(finalData);
            setPitchText(generatePitchText(finalData));

            // Load cached AI analysis if available
            if ((fullAthlete as any).ai_placement_analysis) {
                setAiAnalysis((fullAthlete as any).ai_placement_analysis);
                setAiAnalysisAt((fullAthlete as any).ai_placement_analysis_at || null);
            } else {
                setAiAnalysis(null);
                setAiAnalysisAt(null);
            }
        }
        setIsEditing(false);
        setPitchCopied(false);
        setQuickEditField(null);
    }, [fullAthlete]);

    // Smart focus logic
    useEffect(() => {
        if (initialFocus && formData) {
            const athleticFields = ['height', 'weight', 'strongFoot', 'sport', 'position'];
            const academicFields = ['gpa', 'sat', 'toefl', 'major', 'budget'];
            const overviewFields = ['highlightVideo', 'notes', 'instagram', 'photo'];

            if (athleticFields.includes(initialFocus)) {
                setActiveTab('athletic');
                setIsEditing(true);
            } else if (academicFields.includes(initialFocus)) {
                setActiveTab('academic');
                if (initialFocus === 'budget') {
                    setQuickEditField('budget');
                }
            } else if (overviewFields.includes(initialFocus)) {
                setActiveTab('overview');
                if (initialFocus === 'notes') setIsEditing(true);
            }
        }
    }, [initialFocus, formData]);

    // Recalculate scores when data changes
    useEffect(() => {
        if (formData) {
            const athleticBreakdown = calculateAthleticScore(formData);
            const academicBreakdown = calculateAcademicScore(formData);

            if (formData.scores.athletic !== athleticBreakdown.total || formData.scores.academic !== academicBreakdown.total) {
                setFormData(prev => prev ? ({
                    ...prev,
                    scores: {
                        ...prev.scores,
                        athletic: athleticBreakdown.total,
                        academic: academicBreakdown.total,
                        athleticBreakdown,
                        academicBreakdown
                    }
                }) : null);
            }
        }
    }, [formData?.history, formData?.heightCm, formData?.sprint30m, formData?.academic, formData?.position.primary]);

    const eligibility = useMemo(() => {
        if (!formData) return { d1: false, d2: false, naia: false, meritAid: 0 };
        const gpa = formData.academic.gpa || 0;
        return {
            d1: (gpa >= 2.3),
            d2: (gpa >= 2.2),
            naia: (gpa >= 2.0),
            meritAid: gpa >= 3.8 ? 15000 : gpa >= 3.5 ? 10000 : gpa >= 3.0 ? 5000 : 0
        };
    }, [formData?.academic]);

    // Update pitch text on mode change
    useEffect(() => {
        if (formData && outreachMode === 'WhatsApp') {
            setPitchText(generateWhatsAppText(formData));
        }
    }, [outreachMode, formData]);

    // Debug: Log formData.scores to trace athleticBreakdown
    useEffect(() => {
        if (formData) {
            console.log('[AthleteDrawer DEBUG] formData.scores:', JSON.stringify(formData.scores, null, 2));
            console.log('[AthleteDrawer DEBUG] athleticBreakdown in scores:', (formData.scores as any)?.athleticBreakdown);
        }
    }, [formData]);

    if (!athlete || !formData) return null;

    // --- Handlers ---

    const handleRewritePitch = async (newTone: 'Professional' | 'Exciting' | 'Academic-Focus' | 'Legacy-Match') => {
        if (outreachMode !== 'Email') return;

        setPitchTone(newTone);
        setIsRewritingPitch(true);
        try {
            if (newTone === 'Legacy-Match') {
                const alumni = findBestHistoricMatch(fullAthlete!, allAthletes);
                if (alumni) {
                    const legacyPitch = await generateLegacyPitch(fullAthlete!, alumni);
                    setPitchText(legacyPitch || "Could not generate legacy pitch.");
                } else {
                    setPitchText("No sufficient alumni match found to generate this pitch.");
                }
            } else {
                const rewritten = await rewritePitch(generatePitchText(formData), newTone);
                setPitchText(rewritten);
            }
        } catch (error) {
            console.error('Pitch rewrite error:', error);
            // Keep the original pitch text on error
            setPitchText(generatePitchText(formData));
        } finally {
            setIsRewritingPitch(false);
        }
    };

    const handleCopyPitch = () => {
        navigator.clipboard.writeText(pitchText);
        setPitchCopied(true);
        setTimeout(() => setPitchCopied(false), 2000);
    };

    const handleSave = () => {
        if (onSave && formData) {
            onSave(formData);
            setIsEditing(false);
            setQuickEditField(null);
        }
    };

    const handleQuickSave = () => {
        if (onSave && formData) {
            onSave(formData);
            setQuickEditField(null);
        }
    };

    const handleSmartLogUpdate = (updated: Athlete) => {
        setFormData(updated);
        if (onSave) onSave(updated);
    };

    const handleInputChange = (field: string, value: any, nestedField?: string) => {
        if (nestedField) {
            setFormData(prev => prev ? ({ ...prev, [field]: { ...(prev as any)[field], [nestedField]: value } }) : null);
        } else {
            if (field === 'eyeTest') {
                setFormData(prev => prev ? ({ ...prev, scores: { ...prev.scores, eyeTest: value } }) : null);
            } else {
                setFormData(prev => prev ? ({ ...prev, [field]: value }) : null);
            }
        }
    };

    const handleDraftEmailFromTarget = (coach: Coach, uni: University) => {
        if (!formData) return;
        const specificPitch = generateSpecificCoachPitch(formData, coach, uni);
        setPitchText(specificPitch);
        setOutreachMode('Email');
        setActiveTab('outreach');
    };

    // Handler for inline edits from DataHealthRing popover
    const handleInlineUpdate = async (dbField: string, value: any) => {
        if (!fullAthlete) return;

        try {
            await updateAthlete(fullAthlete.id, { [dbField]: value });

            // Update local form data to reflect the change
            setFormData(prev => {
                if (!prev) return prev;
                // Handle nested fields for display
                if (dbField === 'gpa_overall') {
                    return { ...prev, academic: { ...prev.academic, gpa: value } };
                }
                if (dbField === 'budget_max') {
                    return { ...prev, budget: { ...prev.budget, max: value } };
                }
                if (dbField === 'highlight_video_url') {
                    return { ...prev, links: { ...prev.links, highlightVideo: value } };
                }
                if (dbField === 'instagram_url') {
                    return { ...prev, links: { ...prev.links, instagram: value } };
                }
                if (dbField === 'position_primary') {
                    return { ...prev, position: { ...prev.position, primary: value } };
                }
                if (dbField === 'height_cm') {
                    return { ...prev, heightCm: value };
                }
                if (dbField === 'strong_foot') {
                    return { ...prev, strongFoot: value };
                }
                if (dbField === 'recruiting_class') {
                    return { ...prev, cohort: value };
                }
                return prev;
            });

            // Notify parent of save if callback exists
            if (onSave && formData) {
                onSave(formData);
            }
        } catch (error) {
            console.error('Inline update failed:', error);
            throw error; // Re-throw so the UI can show error state
        }
    };

    const handleGenerateAIAnalysis = async () => {
        if (!fullAthlete || loadingAi) return;

        setLoadingAi(true);
        setAiAnalysis(null);

        try {
            const analysis = await generateAthleteAnalysis(fullAthlete);
            const timestamp = new Date().toISOString();
            setAiAnalysis(analysis);
            setAiAnalysisAt(timestamp);

            // Cache to Supabase
            try {
                await updateAthlete(fullAthlete.id, {
                    ai_placement_analysis: analysis,
                    ai_placement_analysis_at: timestamp
                });
            } catch (cacheError) {
                console.warn('Failed to cache AI analysis:', cacheError);
                // Non-blocking - analysis still shows even if cache fails
            }
        } catch (error) {
            console.error('AI Analysis error:', error);
            setAiAnalysis('<p class="text-red-400">Failed to generate AI analysis. Please try again.</p>');
        } finally {
            setLoadingAi(false);
        }
    };

    // --- Render ---

    return (
        <>
            {/* Backdrop - Enhanced blur and darkness */}
            <div
                className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-[70] animate-in fade-in duration-300"
                onClick={onClose}
            />

            {/* Drawer Panel - FM Player Profile Panel */}
            <div
                className="fixed inset-y-0 right-0 w-[820px] max-w-full bg-[var(--fm-bg-primary)] shadow-[var(--fm-shadow)] border-l border-[var(--fm-border)] z-[75] overflow-hidden flex flex-col animate-in slide-in-from-right-full duration-400 ease-out"
                style={{ animationFillMode: 'forwards' }}>

                {/* Header */}
                <DrawerHeader
                    athlete={fullAthlete!}
                    isPlaced={isPlaced}
                    isEditing={isEditing}
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                    setIsEditing={setIsEditing}
                    onSave={handleSave}
                    onShare={onShare}
                    onClose={onClose}
                    onFix={(field) => {
                        if (['height', 'weight'].includes(field)) { setActiveTab('athletic'); setIsEditing(true); }
                        if (['gpa', 'budget'].includes(field)) { setActiveTab('academic'); }
                    }}
                    onUpdate={handleInlineUpdate}
                />

                {/* Content - FM style scrolling area */}
                <div className="flex-1 overflow-y-auto custom-scrollbar fm-drawer-content bg-[var(--fm-bg-secondary)]">
                    {activeTab === 'overview' && (
                        <OverviewTab
                            formData={formData}
                            athlete={fullAthlete!}
                            allAthletes={allAthletes}
                            initialFocus={initialFocus || null}
                            isPlaced={isPlaced}
                            onInputChange={handleInputChange}
                            onQuickSave={handleInlineUpdate}
                            onSmartLogUpdate={handleSmartLogUpdate}
                            aiAnalysis={aiAnalysis}
                            aiAnalysisAt={aiAnalysisAt}
                            loadingAi={loadingAi}
                            onGenerateAIAnalysis={handleGenerateAIAnalysis}
                            onViewComparison={onViewComparison}
                            athleticBreakdown={(formData?.scores as any)?.athleticBreakdown}
                        />
                    )}

                    {activeTab === 'athletic' && (
                        <AthleticTab
                            formData={formData}
                            athlete={fullAthlete!}
                            initialFocus={initialFocus || null}
                            onInputChange={handleInputChange}
                        />
                    )}

                    {activeTab === 'academic' && (
                        <AcademicTab
                            formData={formData}
                            athlete={fullAthlete!}
                            isPlaced={isPlaced}
                            initialFocus={initialFocus || null}
                            eligibility={eligibility}
                            quickEditField={quickEditField}
                            setQuickEditField={setQuickEditField}
                            onInputChange={handleInputChange}
                            onQuickSave={handleQuickSave}
                        />
                    )}

                    {activeTab === 'targets' && (
                        <div className="h-full animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <PlacementTargets
                                athlete={formData}
                                onDraftEmail={handleDraftEmailFromTarget}
                            />
                        </div>
                    )}

                    {activeTab === 'outreach' && (
                        <OutreachTab
                            outreachMode={outreachMode}
                            setOutreachMode={setOutreachMode}
                            pitchText={pitchText}
                            setPitchText={setPitchText}
                            pitchTone={pitchTone}
                            isRewritingPitch={isRewritingPitch}
                            pitchCopied={pitchCopied}
                            onRewritePitch={handleRewritePitch}
                            onCopyPitch={handleCopyPitch}
                        />
                    )}

                    {activeTab === 'admin' && (
                        <AdminTab
                            formData={formData}
                            isEditing={isEditing}
                            onInputChange={handleInputChange}
                        />
                    )}

                    {activeTab === 'alumni' && (
                        <AlumniTab formData={formData} />
                    )}
                </div>
            </div>
        </>
    );
};

// --- DrawerHeader (kept inline - under 100 lines) ---

interface DrawerHeaderProps {
    athlete: Athlete;
    isPlaced: boolean;
    isEditing: boolean;
    activeTab: TabType;
    setActiveTab: (tab: TabType) => void;
    setIsEditing: (editing: boolean) => void;
    onSave: () => void;
    onShare?: (athlete: Athlete) => void;
    onClose: () => void;
    onFix: (field: string) => void;
    onUpdate?: (dbField: string, value: any) => Promise<void>;
}

const DrawerHeader: React.FC<DrawerHeaderProps> = ({
    athlete,
    isPlaced,
    isEditing,
    activeTab,
    setActiveTab,
    setIsEditing,
    onSave,
    onShare,
    onClose,
    onFix,
    onUpdate,
}) => (
    <div className="relative z-20">
        {/* FM-style gradient header bar */}
        <div className="fm-panel-header px-6 py-5 flex justify-between items-start">
            {/* Identity - FM Player Card style */}
            <div className="flex gap-lg items-center">
                <DataHealthRing athlete={athlete} size="xl" interactive={true} onFix={onFix} onUpdate={onUpdate} />
                <div>
                    <h2 className="text-xl font-bold text-white tracking-tight leading-none mb-2 flex items-center gap-md">
                        {athlete.fullName}
                        {isPlaced && (
                            <span className="fm-status fm-status-placed flex items-center gap-1.5">
                                <Trophy size={12} />
                                <span>PLACED</span>
                            </span>
                        )}
                    </h2>
                    <div className="flex items-center gap-2 text-xs">
                        <span className={`fm-status ${isPlaced ? 'fm-status-placed' : 'fm-status-active'}`}>
                            {athlete.cohort}
                        </span>
                        <span className="text-slate-400">{athlete.sport}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-200 font-semibold">{athlete.position.primary}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-500">{athlete.citizenship}</span>
                    </div>
                </div>
            </div>

            {/* Actions - FM style buttons */}
            <div className="flex items-center gap-2">
                <button
                    onClick={() => onShare && onShare(athlete)}
                    className="fm-btn p-2"
                    title="Quick Share & Eval"
                >
                    <Share2 size={16} />
                </button>
                <button
                    onClick={() => isEditing ? onSave() : setIsEditing(true)}
                    className={`fm-btn p-2 ${isEditing ? 'text-[var(--fm-cyan)] border-[var(--fm-cyan)]/30' : ''}`}
                    title={isEditing ? "Save Changes" : "Edit Profile"}
                >
                    {isEditing ? <Save size={16} /> : <Pencil size={16} />}
                </button>
                <div className="w-px h-6 bg-[var(--fm-border)] mx-1" />
                <button onClick={onClose} className="fm-btn p-2">
                    <X size={16} />
                </button>
            </div>
        </div>

        {/* FM-style Tab Navigation */}
        <div className="fm-tabs space-x-xl space-y-md bg-[var(--fm-bg-primary)] border-b border-[var(--fm-border)]">
            <TabButton tab="overview" activeTab={activeTab} setActiveTab={setActiveTab} icon={<User size={13}/>}>Overview</TabButton>
            <TabButton tab="athletic" activeTab={activeTab} setActiveTab={setActiveTab} icon={<Activity size={13}/>}>Athletic</TabButton>
            <TabButton tab="academic" activeTab={activeTab} setActiveTab={setActiveTab} icon={<GraduationCap size={13}/>}>Admissions</TabButton>
            <TabButton tab="targets" activeTab={activeTab} setActiveTab={setActiveTab} icon={<Target size={13}/>}>Targets</TabButton>
            <TabButton tab="outreach" activeTab={activeTab} setActiveTab={setActiveTab} icon={<Send size={13}/>}>Outreach</TabButton>
            {isPlaced && (
                <TabButton tab="alumni" activeTab={activeTab} setActiveTab={setActiveTab} icon={<Trophy size={13}/>} variant="amber">Alumni</TabButton>
            )}
            <TabButton tab="admin" activeTab={activeTab} setActiveTab={setActiveTab} icon={<Briefcase size={13}/>}>Admin</TabButton>
        </div>
    </div>
);

// --- TabButton - Refined pill navigation ---

interface TabButtonProps {
    tab: TabType;
    activeTab: TabType;
    setActiveTab: (tab: TabType) => void;
    icon: React.ReactNode;
    variant?: 'default' | 'amber';
    children: React.ReactNode;
}

const TabButton: React.FC<TabButtonProps> = ({ tab, activeTab, setActiveTab, icon, variant = 'default', children }) => {
    const isActive = activeTab === tab;

    // FM-style tab with active state
    const activeClass = variant === 'amber'
        ? 'fm-tab active !bg-amber-500/15 !text-amber-400 !border-amber-500/30'
        : 'fm-tab active';

    return (
        <button
            onClick={() => setActiveTab(tab)}
            className={isActive ? activeClass : 'fm-tab'}
        >
            <span className={isActive ? '' : 'opacity-60'}>{icon}</span>
            {children}
        </button>
    );
};
