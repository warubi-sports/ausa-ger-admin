/**
 * AthleteDrawerV2 - Redesigned athlete detail drawer
 *
 * Clean architecture with single spacing system (drawer__* CSS classes).
 * No competing Tailwind/FM/layout systems - just CSS variables.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Athlete, Cohort } from './types';
import { generateAthleteAnalysis, rewritePitch, generateLegacyPitch } from './geminiService';
import { calculateAthleticScore, calculateAcademicScore, findBestHistoricMatch } from './scoringEngine';
import { DataHealthRing } from './DataHealthRing';
import { updateAthlete } from '../../lib/athleteService';
import {
    X, Trophy, Briefcase, GraduationCap, User, Activity, Send, Share2, Target, ChevronLeft
} from 'lucide-react';
import { useViewport } from '../../lib/useViewport';

// Import existing tab content (we'll migrate these incrementally)
import {
    generatePitchText,
    generateWhatsAppText,
    generateSpecificCoachPitch,
    OverviewTab,
    AthleticTab,
    AcademicTab,
    OutreachTab,
    AdminTab,
    AlumniTab,
} from './athlete-drawer';
import { CohortSelector } from './athlete-drawer/components';

interface AthleteDrawerV2Props {
    athlete: Athlete | null;
    allAthletes?: Athlete[];
    initialFocus?: string | null;
    onClose: () => void;
    onSave?: (athlete: Athlete) => void;
    onShare?: (athlete: Athlete) => void;
    onViewComparison?: (prospectId: string, matchId: string) => void;
}

type TabType = 'overview' | 'athletic' | 'academic' | 'targets' | 'outreach' | 'admin' | 'alumni';

const TABS: { id: TabType; label: string; icon: React.ReactNode; adminOnly?: boolean; placedOnly?: boolean }[] = [
    { id: 'overview', label: 'Overview', icon: <User size={13} /> },
    { id: 'athletic', label: 'Athletic', icon: <Activity size={13} /> },
    { id: 'academic', label: 'Admissions', icon: <GraduationCap size={13} /> },
    { id: 'targets', label: 'Targets', icon: <Target size={13} /> },
    { id: 'outreach', label: 'Outreach', icon: <Send size={13} /> },
    { id: 'alumni', label: 'Alumni', icon: <Trophy size={13} />, placedOnly: true },
    { id: 'admin', label: 'Admin', icon: <Briefcase size={13} /> },
];

export const AthleteDrawerV2: React.FC<AthleteDrawerV2Props> = ({
    athlete,
    allAthletes = [],
    initialFocus,
    onClose,
    onSave,
    onShare,
    onViewComparison
}) => {
    const { isMobile } = useViewport();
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

    // Form State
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
    }, [athlete]);

    // Eligibility calculation
    const eligibility = useMemo(() => {
        if (!formData) return { d1: false, d2: false, d3: true, naia: true, meritAid: 0 };
        const gpa = formData.academic?.gpa || 0;
        const sat = formData.academic?.sat || 0;

        // Estimate merit aid based on GPA (rough calculation)
        // High GPA (>3.5) could get $5k-$15k in merit aid
        let meritAid = 0;
        if (gpa >= 3.8) meritAid = 15000;
        else if (gpa >= 3.5) meritAid = 10000;
        else if (gpa >= 3.2) meritAid = 7500;
        else if (gpa >= 3.0) meritAid = 5000;
        else if (gpa >= 2.5) meritAid = 2500;

        return {
            d1: gpa >= 2.3 && sat >= 900,
            d2: gpa >= 2.2 && sat >= 840,
            d3: gpa >= 2.0,
            naia: gpa >= 2.0,
            meritAid
        };
    }, [formData]);

    // Handlers
    const handleInputChange = (field: string, value: any, nestedField?: string) => {
        if (!formData) return;
        if (nestedField) {
            setFormData({
                ...formData,
                [field]: { ...(formData as any)[field], [nestedField]: value }
            });
        } else {
            setFormData({ ...formData, [field]: value });
        }
    };

    const handleQuickSave = async (field: string, value: any, nestedField?: string) => {
        if (!athlete) return;
        const updates = nestedField
            ? { [field]: { ...(athlete as any)[field], [nestedField]: value } }
            : { [field]: value };
        try {
            await updateAthlete(athlete.id, updates);
            handleInputChange(field, value, nestedField);
        } catch (err) {
            console.error('Quick save failed:', err);
        }
    };

    // Handler for inline edits from DataHealthRing popover
    const handleInlineUpdate = async (dbField: string, value: any) => {
        if (!athlete) return;

        try {
            await updateAthlete(athlete.id, { [dbField]: value });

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
        } catch (error) {
            console.error('Inline update failed:', error);
            throw error; // Re-throw so the UI can handle it
        }
    };

    const handleGenerateAIAnalysis = async (forceRegenerate = false) => {
        if (!athlete) return;
        setLoadingAi(true);
        try {
            const result = await generateAthleteAnalysis(athlete, forceRegenerate);
            setAiAnalysis(result);
            setAiAnalysisAt(new Date().toISOString());
        } catch (err) {
            console.error('AI analysis failed:', err);
        } finally {
            setLoadingAi(false);
        }
    };

    const handleRewritePitch = async () => {
        if (!athlete) return;
        setIsRewritingPitch(true);
        try {
            const rewritten = await rewritePitch(pitchText, pitchTone, athlete);
            setPitchText(rewritten);
        } catch (err) {
            console.error('Rewrite failed:', err);
        } finally {
            setIsRewritingPitch(false);
        }
    };

    const handleCopyPitch = () => {
        navigator.clipboard.writeText(pitchText);
        setPitchCopied(true);
        setTimeout(() => setPitchCopied(false), 2000);
    };

    const handleSmartLogUpdate = (log: any) => {
        if (!formData) return;
        const existingLogs = (formData as any).smart_log || [];
        setFormData({
            ...formData,
            smart_log: [log, ...existingLogs]
        } as any);
    };

    if (!athlete || !formData) return null;

    const visibleTabs = TABS.filter(tab => {
        if (tab.placedOnly && !isPlaced) return false;
        return true;
    });

    return (
        <>
            {/* Mobile backdrop */}
            {isMobile && (
                <div
                    className="drawer-backdrop drawer-backdrop--visible"
                    onClick={onClose}
                    aria-hidden="true"
                />
            )}

            <div className={`drawer drawer--wide ${athlete ? 'drawer--open' : ''}`}>
                {/* Header */}
                <header className="drawer__header">
                    {/* Back button - visible on mobile */}
                    <button
                        className="drawer__back-btn"
                        onClick={onClose}
                        aria-label="Close drawer"
                    >
                        <ChevronLeft size={24} />
                    </button>

                    <div className="drawer__identity">
                        <DataHealthRing
                            athlete={athlete}
                            size={isMobile ? 'lg' : 'xl'}
                            interactive={true}
                            onFix={(field) => setQuickEditField(field)}
                            onUpdate={handleInlineUpdate}
                        />
                    <div className="drawer__info">
                        <h2 className="drawer__name">
                            {athlete.fullName}
                            {isPlaced && (
                                <span className="fm-status fm-status-placed" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    <Trophy size={12} />
                                    PLACED
                                </span>
                            )}
                        </h2>
                        <div className="drawer__meta">
                            <CohortSelector
                                value={formData.cohort}
                                onChange={async (newCohort: Cohort) => {
                                    // Map cohort string to recruiting_class number for DB
                                    const recruitingClass = newCohort === 'Historic' || newCohort === 'Unassigned'
                                        ? null
                                        : parseInt(newCohort);
                                    await handleQuickSave('recruiting_class', recruitingClass);
                                    // Also update local cohort state
                                    handleInputChange('cohort', newCohort);
                                }}
                                disabled={isPlaced}
                            />
                            <span>{athlete.sport}</span>
                            <span style={{ opacity: 0.4 }}>•</span>
                            <span style={{ fontWeight: 600 }}>{athlete.position?.primary}</span>
                            <span style={{ opacity: 0.4 }}>•</span>
                            <span style={{ opacity: 0.7 }}>{athlete.citizenship}</span>
                        </div>
                    </div>
                </div>

                <div className="drawer__actions">
                    <button
                        onClick={() => onShare?.(athlete)}
                        className="drawer__btn"
                        title="Quick Share & Eval"
                    >
                        <Share2 size={16} />
                    </button>
                    <button onClick={onClose} className="drawer__btn">
                        <X size={16} />
                    </button>
                </div>
            </header>

            {/* Tabs */}
            <nav className="drawer__tabs">
                {visibleTabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`drawer__tab ${activeTab === tab.id ? 'drawer__tab--active' : ''} ${tab.id === 'alumni' ? 'drawer__tab--amber' : ''}`}
                    >
                        {tab.icon}
                        {tab.label}
                    </button>
                ))}
            </nav>

            {/* Content */}
            <main className="drawer__content">
                {activeTab === 'overview' && (
                    <OverviewTab
                        formData={formData}
                        athlete={athlete}
                        allAthletes={allAthletes}
                        initialFocus={initialFocus}
                        isPlaced={isPlaced}
                        onInputChange={handleInputChange}
                        onQuickSave={handleQuickSave}
                        onSmartLogUpdate={handleSmartLogUpdate}
                        aiAnalysis={aiAnalysis}
                        aiAnalysisAt={aiAnalysisAt}
                        loadingAi={loadingAi}
                        onGenerateAIAnalysis={handleGenerateAIAnalysis}
                        onViewComparison={onViewComparison}
                    />
                )}

                {activeTab === 'athletic' && (
                    <AthleticTab
                        formData={formData}
                        athlete={athlete}
                        initialFocus={initialFocus}
                        onQuickSave={handleQuickSave}
                    />
                )}

                {activeTab === 'academic' && (
                    <AcademicTab
                        formData={formData}
                        athlete={athlete}
                        isPlaced={isPlaced}
                        initialFocus={initialFocus}
                        eligibility={eligibility}
                        quickEditField={quickEditField}
                        setQuickEditField={setQuickEditField}
                        onInputChange={handleInputChange}
                        onQuickSave={handleQuickSave}
                    />
                )}

                {activeTab === 'targets' && (
                    <div className="drawer__section">
                        <div className="drawer__card">
                            <div className="drawer__card-header">
                                <span className="drawer__card-title">
                                    <Target size={14} />
                                    Placement Targets
                                </span>
                            </div>
                            <div className="drawer__card-body">
                                <p style={{ color: 'var(--fm-text-muted)', fontSize: '0.875rem' }}>
                                    Target schools and tracking coming soon...
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'outreach' && (
                    <OutreachTab
                        outreachMode={outreachMode}
                        setOutreachMode={setOutreachMode}
                        pitchText={pitchText}
                        setPitchText={setPitchText}
                        pitchTone={pitchTone}
                        setPitchTone={setPitchTone}
                        isRewritingPitch={isRewritingPitch}
                        pitchCopied={pitchCopied}
                        onRewritePitch={handleRewritePitch}
                        onCopyPitch={handleCopyPitch}
                    />
                )}

                {activeTab === 'alumni' && isPlaced && (
                    <AlumniTab formData={formData} />
                )}

                {activeTab === 'admin' && (
                    <AdminTab
                        formData={formData}
                        onQuickSave={handleQuickSave}
                    />
                )}
            </main>
            </div>
        </>
    );
};

export default AthleteDrawerV2;
