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
}

type TabType = 'overview' | 'athletic' | 'academic' | 'targets' | 'outreach' | 'admin' | 'alumni';

export const AthleteDrawer: React.FC<AthleteDrawerProps> = ({
    athlete,
    allAthletes = [],
    initialFocus,
    onClose,
    onSave,
    onShare
}) => {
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

    const isPlaced = athlete?.status === 'Placed';

    // Initialize form data and calculate scores
    useEffect(() => {
        if (athlete) {
            const athleticBreakdown = calculateAthleticScore(athlete);
            const academicBreakdown = calculateAcademicScore(athlete);

            const finalData = {
                ...athlete,
                scores: {
                    ...athlete.scores,
                    athletic: athleticBreakdown.total,
                    academic: academicBreakdown.total,
                    athleticBreakdown,
                    academicBreakdown
                }
            };
            setFormData(finalData);
            setPitchText(generatePitchText(finalData));

            // Load cached AI analysis if available
            if ((athlete as any).ai_placement_analysis) {
                setAiAnalysis((athlete as any).ai_placement_analysis);
                setAiAnalysisAt((athlete as any).ai_placement_analysis_at || null);
            } else {
                setAiAnalysis(null);
                setAiAnalysisAt(null);
            }
        }
        setIsEditing(false);
        setPitchCopied(false);
        setQuickEditField(null);
    }, [athlete]);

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

    if (!athlete || !formData) return null;

    // --- Handlers ---

    const handleRewritePitch = async (newTone: 'Professional' | 'Exciting' | 'Academic-Focus' | 'Legacy-Match') => {
        if (outreachMode !== 'Email') return;

        setPitchTone(newTone);
        setIsRewritingPitch(true);
        try {
            if (newTone === 'Legacy-Match') {
                const alumni = findBestHistoricMatch(athlete, allAthletes);
                if (alumni) {
                    const legacyPitch = await generateLegacyPitch(athlete, alumni);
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

    const handleGenerateAIAnalysis = async () => {
        if (!athlete || loadingAi) return;

        setLoadingAi(true);
        setAiAnalysis(null);

        try {
            const analysis = await generateAthleteAnalysis(athlete);
            const timestamp = new Date().toISOString();
            setAiAnalysis(analysis);
            setAiAnalysisAt(timestamp);

            // Cache to Supabase
            try {
                await updateAthlete(athlete.id, {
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
            {/* Backdrop */}
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[70] animate-in fade-in duration-200" onClick={onClose} />

            <div className="fixed inset-y-0 right-0 w-[800px] max-w-full bg-slate-950 shadow-2xl border-l border-slate-800 z-[75] overflow-hidden flex flex-col animate-in slide-in-from-right-full duration-300 ease-out"
                 style={{ animationFillMode: 'forwards' }}>

                {/* Header */}
                <DrawerHeader
                    athlete={athlete}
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
                />

                {/* Content */}
                <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8 bg-slate-950/30">
                    {activeTab === 'overview' && (
                        <OverviewTab
                            formData={formData}
                            athlete={athlete}
                            allAthletes={allAthletes}
                            initialFocus={initialFocus || null}
                            isPlaced={isPlaced}
                            onInputChange={handleInputChange}
                            onSmartLogUpdate={handleSmartLogUpdate}
                            aiAnalysis={aiAnalysis}
                            aiAnalysisAt={aiAnalysisAt}
                            loadingAi={loadingAi}
                            onGenerateAIAnalysis={handleGenerateAIAnalysis}
                        />
                    )}

                    {activeTab === 'athletic' && (
                        <AthleticTab
                            formData={formData}
                            athlete={athlete}
                            isEditing={isEditing}
                            initialFocus={initialFocus || null}
                            onInputChange={handleInputChange}
                        />
                    )}

                    {activeTab === 'academic' && (
                        <AcademicTab
                            formData={formData}
                            athlete={athlete}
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
}) => (
    <div className="bg-slate-950 border-b border-slate-800/60 relative z-20">
        {/* Main Header */}
        <div className="px-6 py-5 flex justify-between items-center">
            {/* Identity */}
            <div className="flex gap-4 items-center">
                <DataHealthRing athlete={athlete} size="xl" interactive={true} onFix={onFix} />
                <div>
                    <h2 className="text-xl font-semibold text-white tracking-tight leading-none mb-1.5 flex items-center gap-2">
                        {athlete.fullName}
                        {isPlaced && <Trophy size={18} className="text-amber-400" />}
                    </h2>
                    <div className="flex items-center gap-2 text-slate-400 text-[13px]">
                        <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${isPlaced ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-800/80 text-slate-300'}`}>
                            {athlete.cohort}
                        </span>
                        <span className="text-slate-500">•</span>
                        <span>{athlete.sport}</span>
                        <span className="text-slate-500">•</span>
                        <span>{athlete.position.primary}</span>
                        <span className="text-slate-500">•</span>
                        <span className="text-slate-500">{athlete.citizenship}</span>
                    </div>
                </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1">
                <button
                    onClick={() => onShare && onShare(athlete)}
                    className="p-2.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-all duration-200"
                    title="Quick Share & Eval"
                >
                    <Share2 size={18} />
                </button>
                <button
                    onClick={() => isEditing ? onSave() : setIsEditing(true)}
                    className={`p-2.5 rounded-lg transition-all duration-200 ${isEditing ? 'text-emerald-400 bg-emerald-500/15' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}`}
                    title="Edit Profile"
                >
                    {isEditing ? <Save size={18} /> : <Pencil size={18} />}
                </button>
                <div className="w-px h-6 bg-slate-800 mx-2" />
                <button onClick={onClose} className="p-2.5 text-slate-400 hover:text-white hover:bg-slate-800/60 rounded-lg transition-all duration-200">
                    <X size={18} />
                </button>
            </div>
        </div>

        {/* Tabs - Pill Style */}
        <div className="px-6 pb-4 flex gap-1 overflow-x-auto">
            <TabButton tab="overview" activeTab={activeTab} setActiveTab={setActiveTab} icon={<User size={14}/>}>Overview</TabButton>
            <TabButton tab="athletic" activeTab={activeTab} setActiveTab={setActiveTab} icon={<Activity size={14}/>}>Athletic</TabButton>
            <TabButton tab="academic" activeTab={activeTab} setActiveTab={setActiveTab} icon={<GraduationCap size={14}/>}>Admissions</TabButton>
            <TabButton tab="targets" activeTab={activeTab} setActiveTab={setActiveTab} icon={<Target size={14}/>}>University Targets</TabButton>
            <TabButton tab="outreach" activeTab={activeTab} setActiveTab={setActiveTab} icon={<Send size={14}/>}>Outreach</TabButton>
            {isPlaced && (
                <TabButton tab="alumni" activeTab={activeTab} setActiveTab={setActiveTab} icon={<Trophy size={14}/>} variant="amber">Alumni</TabButton>
            )}
            <TabButton tab="admin" activeTab={activeTab} setActiveTab={setActiveTab} icon={<Briefcase size={14}/>}>Admin</TabButton>
        </div>
    </div>
);

// --- TabButton (tiny helper) ---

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
    const activeClass = variant === 'amber'
        ? 'bg-amber-500/15 text-amber-400'
        : 'bg-slate-800 text-white';

    return (
        <button
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-[13px] font-medium transition-all duration-200 whitespace-nowrap ${isActive ? activeClass : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/50'}`}
        >
            {icon} {children}
        </button>
    );
};
