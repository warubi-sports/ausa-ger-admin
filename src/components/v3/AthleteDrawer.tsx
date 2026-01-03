
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Athlete, SeasonStat, University, Coach } from './types';
import { ScoreCard } from './ScoreCard';
import { ScoutHeroCard } from './ScoutHeroCard'; // IMPORTED
import { generateAthleteAnalysis, rewritePitch, generateLegacyPitch } from './geminiService';
import { calculateAthleticScore, calculateAcademicScore, findBestHistoricMatch } from './scoringEngine';
import { StatsTimeline } from './StatsTimeline';
import { ComparablesWidget } from './ComparablesWidget';
import { DataHealthRing } from './DataHealthRing';
import { SmartLogWidget } from './SmartLogWidget'; 
import { SeasonRow, HeaderRow } from './SeasonRow'; 
import { InfoTooltip } from './InfoTooltip'; 
import { PlacementTargets } from './PlacementTargets';
import { 
    X, Bot, CheckCircle, Circle, AlertTriangle, PlayCircle, 
    Briefcase, Youtube, Instagram, Globe, Trophy, 
    GraduationCap, DollarSign, Calendar, MapPin, 
    User, Activity, FileText, ExternalLink, Pencil, Save, Info,
    Wand2, Link as LinkIcon, DownloadCloud, Copy, MessageSquare, Check, Sparkles, Flag, Mail, RefreshCw,
    HeartHandshake, TrendingUp, AlertOctagon, Timer, Goal, Shield, History, Share2, Calculator, School, BookOpen, Send, Smartphone, Target
} from 'lucide-react';

interface AthleteDrawerProps {
  athlete: Athlete | null;
  allAthletes?: Athlete[];
  initialFocus?: string | null; // NEW: Prop to auto-focus a field
  onClose: () => void;
  onSave?: (athlete: Athlete) => void;
  onShare?: (athlete: Athlete) => void;
}

type TabType = 'overview' | 'athletic' | 'academic' | 'targets' | 'outreach' | 'admin' | 'alumni';

const generatePitchText = (a: Athlete) => {
    return `
Subject: ${a.cohort} ${a.sport} Prospect - ${a.fullName}

Hi Coach,

I wanted to put ${a.firstName} on your radar. 
${a.heightCm}cm ${a.position.primary} from ${a.citizenship}.

**Snapshot:**
${a.ai.quickSummary || a.scores.notes}

**Academics:**
GPA: ${a.academic.gpa.toFixed(1)}
SAT: ${a.academic.sat || 'N/A'}
Major: ${a.academic.major || 'Undecided'}

**Athletic Info:**
Height: ${a.heightCm}cm
Weight: ${a.weightKg}kg
${a.sprint30m ? `30m Sprint: ${a.sprint30m}s` : ''}

**Video & Profile:**
📺 Highlights: ${a.links.highlightVideo || 'Available on Request'}
📄 Full Profile: ${a.links.profile || 'Attached'}

Best,
[Your Name]
Athletes USA
`.trim();
};

const generateWhatsAppText = (a: Athlete) => {
    return `🚀 *${a.fullName}* (${a.cohort} ${a.sport})
📏 ${a.heightCm}cm | ⚖️ ${a.weightKg}kg
🎓 GPA: ${a.academic.gpa}
✨ ${a.ai.quickSummary}

🔗 Profile: ${a.links.profile || 'Link'}`;
}

const generateSpecificCoachPitch = (a: Athlete, coach: Coach, uni: University) => {
    return `
Subject: ${a.cohort} ${a.position.primary} for ${uni.name} - ${a.fullName}

Hi ${coach.name},

I know you're busy, but I have a ${a.citizenship} ${a.position.primary} who fits the ${uni.name} profile well.

${a.firstName} matches your academic standards (${a.academic.gpa} GPA, ${a.academic.sat || 'N/A'} SAT) and athletic level.

**Why he fits ${uni.name}:**
- Academically solid for admission.
- Budget matches (${a.budget.max >= uni.cost.outOfState ? 'Full Pay potential' : 'Needs partial scholarship'}).
- Plays at a high level (${a.history[0]?.league || 'Youth League'}).

**Profile:**
${a.links.profile || 'Link'}

Highlight: ${a.links.highlightVideo || 'Link'}

Best,
[Your Name]
Athletes USA
    `.trim();
}

// --- EXTRACTED COMPONENTS ---
interface EditableInputProps {
    label: string;
    value: any;
    field: string;
    nestedField?: string;
    type?: string;
    icon?: React.ReactNode;
    tooltip?: string;
    isEditing: boolean;
    onChange: (field: string, value: any, nestedField?: string) => void;
    autoFocus?: boolean;
}

const EditableInput: React.FC<EditableInputProps> = ({ label, value, field, nestedField, type = "text", icon, tooltip, isEditing, onChange, autoFocus }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    
    useEffect(() => {
        if (autoFocus && isEditing && inputRef.current) {
            inputRef.current.focus();
            // Highlight effect
            inputRef.current.classList.add('ring-2', 'ring-indigo-500');
            setTimeout(() => inputRef.current?.classList.remove('ring-2', 'ring-indigo-500'), 2000);
        }
    }, [autoFocus, isEditing]);

    if (!isEditing) {
      return (
          <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700/50 flex flex-col justify-center h-full group">
              <div className="text-xs text-slate-500 uppercase tracking-wide mb-1 flex items-center gap-1.5">
                  {icon} {label}
                  {tooltip && <InfoTooltip text={tooltip} />}
              </div>
              <div className="text-white font-medium text-sm truncate" title={value}>{value || '-'}</div>
          </div>
      );
    }
    return (
      <div className="bg-slate-800 p-3 rounded-lg border border-indigo-500/50 shadow-inner bg-slate-900/50">
           <div className="text-xs text-indigo-400 uppercase tracking-wide mb-1 flex items-center gap-1.5">
              {icon} {label}
          </div>
          <input 
              ref={inputRef}
              type={type}
              className="w-full bg-transparent border-b border-indigo-500/30 text-white text-sm pb-1 focus:outline-none focus:border-indigo-500"
              value={value || ''}
              onChange={(e) => onChange(field, type === 'number' ? Number(e.target.value) : e.target.value, nestedField)}
          />
      </div>
    );
};

interface AcademicCardProps {
    label: string;
    value: number;
    field: string;
    max: number;
    tooltip: string;
    quickEditField: string | null;
    setQuickEditField: (field: string | null) => void;
    onChange: (field: string, value: any, nestedField?: string) => void;
    onQuickSave: () => void;
    autoFocus?: boolean;
}

const AcademicCard: React.FC<AcademicCardProps> = ({ label, value, field, max, tooltip, quickEditField, setQuickEditField, onChange, onQuickSave, autoFocus }) => {
    const isEditingThis = quickEditField === field;
    
    useEffect(() => {
        if(autoFocus) {
             setQuickEditField(field);
        }
    }, [autoFocus]);

    // Determine Color
    let colorClass = 'text-white';
    if (field === 'gpa') {
        if (value < 2.3) colorClass = 'text-red-400';
        else if (value < 3.0) colorClass = 'text-yellow-400';
        else colorClass = 'text-emerald-400';
    }

    return (
        <div 
          className={`bg-slate-900 p-4 rounded-xl border transition-all relative group h-full flex flex-col justify-between ${isEditingThis ? 'border-indigo-500 ring-1 ring-indigo-500/50' : 'border-slate-800 hover:border-slate-700'}`}
          onClick={() => !isEditingThis && setQuickEditField(field)}
        >
            <div className="text-xs text-slate-500 uppercase tracking-wide mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                    {label} <InfoTooltip text={tooltip}/>
                </span>
                {!isEditingThis && <Pencil size={12} className="opacity-0 group-hover:opacity-50" />}
            </div>
            
            {isEditingThis ? (
                <input 
                  autoFocus
                  type="number"
                  step={field === 'gpa' ? "0.01" : "10"}
                  className="w-full bg-slate-950 text-2xl font-bold text-white border-b border-indigo-500 focus:outline-none pb-1"
                  value={value || ''}
                  onChange={(e) => onChange('academic', Number(e.target.value), field)}
                  onBlur={onQuickSave}
                  onKeyDown={(e) => e.key === 'Enter' && onQuickSave()}
                />
            ) : (
                <div className={`text-3xl font-bold ${colorClass}`}>
                    {value > 0 ? (field === 'gpa' ? value.toFixed(2) : value) : 'N/A'}
                    <span className="text-xs text-slate-600 font-medium ml-1">/ {max}</span>
                </div>
            )}
        </div>
    )
}

// --- MAIN COMPONENT ---

export const AthleteDrawer: React.FC<AthleteDrawerProps> = ({ athlete, allAthletes = [], initialFocus, onClose, onSave, onShare }) => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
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

  useEffect(() => {
      if (athlete) {
          // AUTO-CALC SCORES ON LOAD (Idempotent)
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
      }
      setIsEditing(false);
      setPitchCopied(false);
      setQuickEditField(null);
  }, [athlete]);

  // SMART FOCUS LOGIC
  useEffect(() => {
      if (initialFocus && formData) {
          // Map field ID to Tab & Edit Mode
          const athleticFields = ['height', 'weight', 'strongFoot', 'sport', 'position'];
          const academicFields = ['gpa', 'sat', 'toefl', 'major', 'budget'];
          const overviewFields = ['highlightVideo', 'notes', 'instagram', 'photo'];

          if (athleticFields.includes(initialFocus)) {
              setActiveTab('athletic');
              setIsEditing(true);
          } else if (academicFields.includes(initialFocus)) {
              setActiveTab('academic');
              // Academic/Budget are mostly "Quick Edit" fields, handled by autoFocus prop in AcademicCard
              // Except 'major' which is standard edit
              if (initialFocus === 'budget') {
                   setQuickEditField('budget'); // handled in render
              }
          } else if (overviewFields.includes(initialFocus)) {
              setActiveTab('overview');
              // handled in overview render
              if (initialFocus === 'notes') setIsEditing(true);
          }
      }
  }, [initialFocus, formData]);


  // Recalculate scores when data changes (Effect inside component lifecycle)
  useEffect(() => {
      if (formData) {
           const athleticBreakdown = calculateAthleticScore(formData);
           const academicBreakdown = calculateAcademicScore(formData);
           
           // Only update if changed to avoid infinite loop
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

  // Handle Outreach Mode Change (Update text)
  useEffect(() => {
      if (formData) {
          if (outreachMode === 'WhatsApp') {
              setPitchText(generateWhatsAppText(formData));
          } else {
             // Only reset to generic pitch if we haven't manually edited it significantly
             // For now, simple reset to avoid state sync issues
             // setPitchText(generatePitchText(formData));
          }
      }
  }, [outreachMode, formData]);

  if (!athlete || !formData) return null;

  const handleGenerateAi = async () => {
    setLoadingAi(true);
    const analysis = await generateAthleteAnalysis(athlete);
    setAiAnalysis(analysis);
    setLoadingAi(false);
  };

  const handleRewritePitch = async (newTone: 'Professional' | 'Exciting' | 'Academic-Focus' | 'Legacy-Match') => {
      if (outreachMode !== 'Email') return; 
      
      setPitchTone(newTone);
      setIsRewritingPitch(true);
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
      setIsRewritingPitch(false);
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
  }

  const handleSmartLogUpdate = (updated: Athlete) => {
      setFormData(updated); 
      if(onSave) onSave(updated); 
  };

  const handleInputChange = (field: string, value: any, nestedField?: string) => {
      if (nestedField) {
          setFormData(prev => prev ? ({ ...prev, [field]: { ...(prev as any)[field], [nestedField]: value } }) : null);
      } else {
          // Special case for Scores Update from ScoreCard (Eye Test)
          if (field === 'eyeTest') {
             setFormData(prev => prev ? ({ ...prev, scores: { ...prev.scores, eyeTest: value }}) : null);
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

  const isGoalkeeper = ['GK', 'Goalkeeper'].some(p => athlete.position.primary.includes(p));

  return (
    <>
      {/* Backdrop blur overlay */}
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[70] animate-in fade-in duration-200" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 w-[800px] max-w-full bg-slate-950 shadow-2xl border-l border-slate-800 z-[75] overflow-hidden flex flex-col animate-in slide-in-from-right-full duration-300 ease-out"
           style={{ animationFillMode: 'forwards' }}>
      
      {/* 1. STICKY AT-A-GLANCE HEADER */}
      <div className="bg-slate-950/90 backdrop-blur-md border-b border-slate-800 relative shadow-xl z-20">
        <div className="p-5 flex justify-between items-center">
            
            {/* Left: Identity */}
            <div className="flex gap-4 items-center">
                <DataHealthRing athlete={athlete} size="xl" interactive={true} onFix={(field) => {
                    // Internal ring logic if clicked inside drawer
                    if(field) {
                        // Just map it to tabs manually here if needed, or trigger effect
                        if(['height','weight'].includes(field)) { setActiveTab('athletic'); setIsEditing(true); }
                        if(['gpa','budget'].includes(field)) { setActiveTab('academic'); }
                    }
                }} />
                <div>
                    <h2 className="text-2xl font-bold text-white tracking-tight leading-none mb-1 flex items-center gap-2">
                        {athlete.fullName}
                        {isPlaced && <Trophy size={20} className="text-amber-500 fill-amber-500/20" />}
                    </h2>
                    <div className="flex items-center gap-2 text-slate-400 text-xs font-medium">
                        <span className={`px-1.5 py-0.5 rounded border ${isPlaced ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>
                            {athlete.cohort}
                        </span>
                        <span>{athlete.sport} • {athlete.position.primary}</span>
                        <span className="text-slate-600">•</span>
                        <span>{athlete.citizenship}</span>
                    </div>
                </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 border-l border-slate-800 pl-4">
                    
                    {/* NEW SHARE BUTTON */}
                    <button 
                        onClick={() => onShare && onShare(athlete)}
                        className="p-2 rounded-lg hover:bg-slate-800 text-slate-500 hover:text-emerald-400 transition-colors"
                        title="Quick Share & Eval"
                    >
                        <Share2 size={20} />
                    </button>

                    <button 
                        onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                        className={`p-2 rounded-lg hover:bg-slate-800 transition-colors ${isEditing ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-500 hover:text-white'}`}
                        title="Edit Profile"
                    >
                        {isEditing ? <Save size={20} /> : <Pencil size={20} />}
                    </button>
                    <button onClick={onClose} className="p-2 text-slate-500 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">
                        <X size={20} />
                    </button>
                </div>
            </div>
        </div>

        {/* TABS - with glow on active */}
        <div className="flex px-5 gap-6 text-sm font-medium border-t border-slate-800/50">
            <button onClick={() => setActiveTab('overview')} className={`py-3 border-b-2 flex items-center gap-2 transition-all duration-200 ${activeTab === 'overview' ? 'border-indigo-500 text-white shadow-[0_2px_8px_-2px_rgba(99,102,241,0.5)]' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>
                <User size={14}/> Overview
            </button>
            <button onClick={() => setActiveTab('athletic')} className={`py-3 border-b-2 flex items-center gap-2 transition-all duration-200 ${activeTab === 'athletic' ? 'border-indigo-500 text-white shadow-[0_2px_8px_-2px_rgba(99,102,241,0.5)]' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>
                <Activity size={14}/> Athletic
            </button>
            <button onClick={() => setActiveTab('academic')} className={`py-3 border-b-2 flex items-center gap-2 transition-all duration-200 ${activeTab === 'academic' ? 'border-indigo-500 text-white shadow-[0_2px_8px_-2px_rgba(99,102,241,0.5)]' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>
                <GraduationCap size={14}/> Admissions
            </button>
            <button onClick={() => setActiveTab('targets')} className={`py-3 border-b-2 flex items-center gap-2 transition-all duration-200 ${activeTab === 'targets' ? 'border-indigo-500 text-white shadow-[0_2px_8px_-2px_rgba(99,102,241,0.5)]' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>
                <Target size={14}/> University Targets
            </button>
            <button onClick={() => setActiveTab('outreach')} className={`py-3 border-b-2 flex items-center gap-2 transition-all duration-200 ${activeTab === 'outreach' ? 'border-indigo-500 text-white shadow-[0_2px_8px_-2px_rgba(99,102,241,0.5)]' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>
                <Send size={14}/> Outreach
            </button>
            {isPlaced && (
                <button onClick={() => setActiveTab('alumni')} className={`py-3 border-b-2 flex items-center gap-2 transition-all duration-200 ${activeTab === 'alumni' ? 'border-amber-500 text-amber-400 shadow-[0_2px_8px_-2px_rgba(251,191,36,0.5)]' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>
                    <Trophy size={14}/> Alumni Check-in
                </button>
            )}
            <button onClick={() => setActiveTab('admin')} className={`py-3 border-b-2 flex items-center gap-2 transition-all duration-200 ${activeTab === 'admin' ? 'border-indigo-500 text-white shadow-[0_2px_8px_-2px_rgba(99,102,241,0.5)]' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>
                <Briefcase size={14}/> Admin
            </button>
        </div>
      </div>

      {/* 2. SCROLLABLE CONTENT */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8 bg-slate-950/30">
        
        {/* --- OVERVIEW TAB --- */}
        {activeTab === 'overview' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                {isPlaced && (
                    <div className="bg-gradient-to-r from-amber-500/20 to-amber-600/10 border border-amber-500/30 rounded-xl p-4 flex items-center gap-4">
                        <div className="bg-amber-500/20 p-2 rounded-full text-amber-500"><Trophy size={20}/></div>
                        <div>
                            <div className="font-bold text-amber-400">Successfully Placed at {athlete.commitment?.university}</div>
                            <div className="text-xs text-amber-200/70">Start Date: {athlete.placement.season} • Division: {athlete.commitment?.division}</div>
                        </div>
                    </div>
                )}
                
                {/* Highlight Video Focus Input */}
                {initialFocus === 'highlightVideo' && (
                    <div className="bg-indigo-500/10 border border-indigo-500/30 p-4 rounded-xl mb-4 animate-pulse">
                        <div className="text-xs text-indigo-400 uppercase font-bold mb-2">Required: Highlight Video</div>
                        <input 
                            autoFocus
                            type="text"
                            placeholder="Paste YouTube/Vimeo Link..."
                            className="w-full bg-slate-950 border border-indigo-500 text-white p-2 rounded text-sm outline-none"
                            value={formData.links.highlightVideo || ''}
                            onChange={(e) => handleInputChange('links', e.target.value, 'highlightVideo')}
                        />
                    </div>
                )}

                <div className="grid grid-cols-5 gap-6">
                    <div className="col-span-3 space-y-4">
                        
                        {/* SCOUT HERO CARD (Replaces generic Analysis) */}
                        <ScoutHeroCard athlete={formData} />
                        
                         <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
                             <div className="mb-2 flex items-center gap-2">
                                 <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Evaluation & Grading</h4>
                             </div>
                             {/* UPDATED SCORE CARD WITH NEW LOGIC & EYE TEST */}
                             <ScoreCard scores={formData.scores} onChange={handleInputChange} isEditing={true} />
                         </div>
                    </div>

                    <div className="col-span-2 row-span-2 flex flex-col gap-4">
                         <div className="flex-1 min-h-[400px]">
                             <SmartLogWidget athlete={formData} onUpdate={handleSmartLogUpdate} />
                         </div>
                    </div>
                    
                    <div className="col-span-3">
                         <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 h-full">
                             <ComparablesWidget athlete={athlete} allAthletes={allAthletes} />
                         </div>
                    </div>
                </div>

                <div>
                     <div className="flex items-center justify-between mb-3">
                         <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                            <Activity size={14}/> Career Consistency (4 Seasons)
                            <InfoTooltip text="Visualizes games played and minutes across the last 4 seasons to identify consistency and availability." />
                         </h4>
                     </div>
                     <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 h-64">
                         <StatsTimeline history={athlete.history} />
                     </div>
                </div>
            </div>
        )}

        {/* ... (Other Tabs remain the same) ... */}
        {activeTab === 'athletic' && (
             <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                 <div className="grid grid-cols-3 gap-4">
                     <EditableInput label="Sport" value={formData.sport} field="sport" icon={<Trophy size={14}/>} isEditing={isEditing} onChange={handleInputChange} />
                     <EditableInput label="Primary Pos" value={formData.position.primary} field="position" nestedField="primary" isEditing={isEditing} onChange={handleInputChange} autoFocus={initialFocus === 'position'} />
                     <EditableInput label="Secondary Pos" value={formData.position.secondary} field="position" nestedField="secondary" isEditing={isEditing} onChange={handleInputChange} />
                     <EditableInput label="Strong Foot" value={formData.strongFoot} field="strongFoot" isEditing={isEditing} onChange={handleInputChange} autoFocus={initialFocus === 'strongFoot'} />
                     <EditableInput label="Height (cm)" value={formData.heightCm} field="heightCm" type="number" tooltip="Height in centimeters. Verified via medical or combine." isEditing={isEditing} onChange={handleInputChange} autoFocus={initialFocus === 'height'} />
                     <EditableInput label="Weight (kg)" value={formData.weightKg} field="weightKg" type="number" tooltip="Weight in kilograms. Monitored for development." isEditing={isEditing} onChange={handleInputChange} autoFocus={initialFocus === 'weight'} />
                 </div>
                 
                 <div>
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Timer size={14}/> Pro-Level Season History
                        <InfoTooltip text="Detailed statistics from verified leagues. Includes minutes, starts, and performance metrics." />
                    </h4>
                    <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                        {formData.history.length > 0 && <HeaderRow isGK={isGoalkeeper} />}
                        {formData.history.length > 0 ? (
                            <div className="divide-y divide-slate-800/20">
                                {formData.history.map((h, i) => (
                                    <SeasonRow key={i} stat={h} position={athlete.position.primary} />
                                ))}
                            </div>
                        ) : (
                            <div className="p-8 text-center text-slate-500 flex flex-col items-center">
                                <AlertTriangle size={32} className="mb-2 opacity-50"/>
                                <p className="text-sm">No season history logged.</p>
                            </div>
                        )}
                    </div>
                 </div>
             </div>
        )}
        
        {activeTab === 'academic' && (
             <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                 <section>
                    <div className="flex justify-between items-end mb-3">
                        <h3 className="text-sm uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-2">
                            <GraduationCap size={16}/> Admissions & Financials
                        </h3>
                        <div className="text-[10px] text-slate-500 italic">Click any score to edit</div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="md:col-span-3 grid grid-cols-3 gap-4">
                            <AcademicCard label="GPA" value={formData.academic.gpa} field="gpa" max={4.0} tooltip="Core GPA determines eligibility. >2.3 Required for D1." quickEditField={quickEditField} setQuickEditField={setQuickEditField} onChange={handleInputChange} onQuickSave={handleQuickSave} autoFocus={initialFocus === 'gpa'} />
                            <AcademicCard label="SAT" value={formData.academic.sat || 0} field="sat" max={1600} tooltip="Combined Math + Reading. >900 Recommended." quickEditField={quickEditField} setQuickEditField={setQuickEditField} onChange={handleInputChange} onQuickSave={handleQuickSave} autoFocus={initialFocus === 'sat'} />
                            <AcademicCard label="TOEFL" value={formData.academic.toefl || 0} field="toefl" max={120} tooltip="English proficiency. >80 usually required for admission." quickEditField={quickEditField} setQuickEditField={setQuickEditField} onChange={handleInputChange} onQuickSave={handleQuickSave} autoFocus={initialFocus === 'toefl'} />
                        </div>
                        <div className="md:col-span-1 bg-slate-900 rounded-xl border border-slate-800 p-4 flex flex-col justify-between group h-full">
                            <div>
                                <div className="text-xs text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                                    <BookOpen size={14} className="text-indigo-400"/> Degree Focus
                                </div>
                                <div className="font-bold text-white text-sm leading-tight">
                                    {quickEditField === 'major' ? (
                                        <input 
                                            autoFocus
                                            type="text"
                                            className="w-full bg-slate-950 border-b border-indigo-500 focus:outline-none pb-1"
                                            value={formData.academic.major || ''}
                                            onChange={(e) => handleInputChange('academic', e.target.value, 'major')}
                                            onBlur={handleQuickSave}
                                            onKeyDown={(e) => e.key === 'Enter' && handleQuickSave()}
                                        />
                                    ) : (
                                        <div 
                                            className="cursor-pointer hover:text-indigo-400 transition-colors"
                                            onClick={() => setQuickEditField('major')}
                                        >
                                            {formData.academic.major || 'Undecided'}
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="mt-4 pt-3 border-t border-slate-800 text-[10px] text-slate-500">
                                <div className="flex justify-between items-center">
                                    <span>NCAA ID:</span>
                                    <span className="font-mono text-slate-400">Not Listed</span>
                                </div>
                            </div>
                        </div>
                    </div>
                 </section>
                 
                 <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                     <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                         <School size={14}/> Eligibility Status (Estimated)
                     </h3>
                     <div className="grid grid-cols-3 gap-2">
                         <div className={`p-3 rounded-lg border flex flex-col items-center text-center transition-all ${eligibility.d1 ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-slate-950 border-slate-800 opacity-50'}`}>
                             <span className={`text-sm font-black ${eligibility.d1 ? 'text-emerald-400' : 'text-slate-500'}`}>NCAA D1</span>
                             <span className="text-[10px] text-slate-500 mt-1">{eligibility.d1 ? 'Qualifier' : 'At Risk'}</span>
                         </div>
                         <div className={`p-3 rounded-lg border flex flex-col items-center text-center transition-all ${eligibility.d2 ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-slate-950 border-slate-800 opacity-50'}`}>
                             <span className={`text-sm font-black ${eligibility.d2 ? 'text-emerald-400' : 'text-slate-500'}`}>NCAA D2</span>
                             <span className="text-[10px] text-slate-500 mt-1">{eligibility.d2 ? 'Qualifier' : 'At Risk'}</span>
                         </div>
                         <div className={`p-3 rounded-lg border flex flex-col items-center text-center transition-all ${eligibility.naia ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-slate-950 border-slate-800 opacity-50'}`}>
                             <span className={`text-sm font-black ${eligibility.naia ? 'text-emerald-400' : 'text-slate-500'}`}>NAIA</span>
                             <span className="text-[10px] text-slate-500 mt-1">{eligibility.naia ? 'Qualifier' : 'At Risk'}</span>
                         </div>
                     </div>
                 </section>

                 <section>
                    <h3 className="text-sm uppercase tracking-wider text-slate-500 font-semibold mb-3 flex items-center gap-2">
                        <Calculator size={16}/> Financial Viability
                    </h3>
                    {isPlaced ? (
                         <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                             <div className="flex justify-between items-center">
                                 <div>
                                     <div className="text-xs text-slate-500">Scholarship Awarded</div>
                                     <div className="text-xl font-mono text-emerald-400">
                                         ${athlete.commitment?.scholarshipAmount?.toLocaleString() || '0'}
                                     </div>
                                 </div>
                                 <div className="text-right">
                                     <div className="text-xs text-slate-500">Original Budget Max</div>
                                     <div className="text-base font-mono text-slate-400 strike-through decoration-slate-600">
                                         ${athlete.budget.max.toLocaleString()}
                                     </div>
                                 </div>
                             </div>
                             <div className="mt-3 text-xs text-slate-500 italic border-t border-slate-800 pt-2">
                                 Confirmed placement at {athlete.commitment?.university} ({athlete.commitment?.division})
                             </div>
                         </div>
                    ) : (
                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 relative overflow-hidden">
                             <div className="absolute -right-10 -top-10 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>
                             <div className="grid grid-cols-2 gap-8 mb-6 relative z-10">
                                 <div>
                                     <div className="text-xs text-slate-500 uppercase font-bold mb-1">Family Max Budget</div>
                                     <div 
                                        className="text-2xl font-mono text-white border-b border-dashed border-slate-700 pb-1 cursor-pointer hover:border-indigo-500 transition-colors inline-block min-w-[100px]"
                                        onClick={() => setQuickEditField('budget')}
                                     >
                                         {quickEditField === 'budget' ? (
                                             <input 
                                                autoFocus
                                                type="number"
                                                className="bg-transparent w-full outline-none"
                                                value={formData.budget.max || ''}
                                                onChange={(e) => handleInputChange('budget', Number(e.target.value), 'max')}
                                                onBlur={handleQuickSave}
                                                onKeyDown={(e) => e.key === 'Enter' && handleQuickSave()}
                                             />
                                         ) : (
                                             `$${formData.budget.max.toLocaleString()}`
                                         )}
                                     </div>
                                 </div>
                                 <div className="opacity-70">
                                     <div className="text-xs text-emerald-500 uppercase font-bold mb-1 flex items-center gap-1">
                                         Est. Merit Aid <InfoTooltip text="Projected academic scholarship based on current GPA."/>
                                     </div>
                                     <div className="text-2xl font-mono text-emerald-400 border-b border-transparent pb-1">
                                         + ${eligibility.meritAid.toLocaleString()}
                                     </div>
                                 </div>
                             </div>
                             <div className="pt-4 border-t border-slate-800 flex justify-between items-center relative z-10">
                                 <div className="text-sm text-slate-400">Total Buying Power</div>
                                 <div className="text-3xl font-bold text-white">
                                     ${(formData.budget.max + eligibility.meritAid).toLocaleString()}
                                 </div>
                             </div>
                        </div>
                    )}
                 </section>
             </div>
        )}

        {/* ... (Other Tabs like targets, outreach, etc. remain unchanged) */}
        {activeTab === 'targets' && (
            <div className="h-full animate-in fade-in slide-in-from-bottom-2 duration-300">
                <PlacementTargets 
                    athlete={formData} 
                    onDraftEmail={handleDraftEmailFromTarget}
                />
            </div>
        )}

        {activeTab === 'outreach' && (
             <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300 h-full flex flex-col">
                 <div className="flex justify-between items-center mb-2">
                     <div className="flex gap-2">
                         <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800 mr-2">
                             <button
                                onClick={() => setOutreachMode('Email')}
                                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 ${outreachMode === 'Email' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:text-white'}`}
                             >
                                 <Mail size={14}/> Email Pitch
                             </button>
                             <button
                                onClick={() => setOutreachMode('WhatsApp')}
                                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 ${outreachMode === 'WhatsApp' ? 'bg-emerald-600 text-white shadow' : 'text-slate-500 hover:text-white'}`}
                             >
                                 <Smartphone size={14}/> WhatsApp
                             </button>
                         </div>

                         {outreachMode === 'Email' && (
                             <div className="flex gap-2 bg-slate-900 p-1 rounded-lg border border-slate-800">
                                 {['Professional', 'Exciting', 'Academic-Focus'].map((t) => (
                                     <button
                                        key={t}
                                        onClick={() => handleRewritePitch(t as any)}
                                        disabled={isRewritingPitch}
                                        className={`px-2 py-1.5 rounded-md text-[10px] font-medium transition-all ${pitchTone === t ? 'bg-slate-700 text-white shadow' : 'text-slate-500 hover:text-white'}`}
                                     >
                                         {t}
                                     </button>
                                 ))}
                             </div>
                         )}
                     </div>
                     <button 
                        onClick={handleCopyPitch}
                        className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all border border-slate-700"
                    >
                        {pitchCopied ? <Check size={14}/> : <Copy size={14}/>}
                        {pitchCopied ? 'Copied!' : 'Copy'}
                    </button>
                 </div>

                 <div className="flex-1 relative">
                     <textarea 
                        className="w-full h-[400px] bg-slate-950 border border-slate-800 rounded-xl p-5 text-sm text-slate-300 font-mono leading-relaxed focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
                        value={pitchText}
                        onChange={(e) => setPitchText(e.target.value)}
                     />
                     {isRewritingPitch && (
                         <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center rounded-xl">
                             <div className="flex flex-col items-center gap-3">
                                 <Wand2 className="text-indigo-400 animate-pulse" size={32} />
                                 <span className="text-indigo-200 text-sm font-bold">AI is rewriting your pitch...</span>
                             </div>
                         </div>
                     )}
                 </div>
                 
                 {outreachMode === 'WhatsApp' && (
                     <p className="text-center text-[10px] text-slate-500">
                         Tip: Paste this directly into WhatsApp along with the profile link.
                     </p>
                 )}
             </div>
        )}
        
        {activeTab === 'admin' && (
             <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                 
                 {/* Staffing Section */}
                 <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <Briefcase size={14}/> Staff Assignment
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                        <EditableInput label="Lead Scout" value={formData.staff.scoutName} field="staff" nestedField="scoutName" icon={<User size={14}/>} isEditing={isEditing} onChange={handleInputChange} />
                        <EditableInput label="Sales Agent" value={formData.staff.salesAgentName} field="staff" nestedField="salesAgentName" icon={<DollarSign size={14}/>} isEditing={isEditing} onChange={handleInputChange} />
                    </div>
                 </section>

                 {/* Process Section */}
                 <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <Activity size={14}/> Process Management
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs text-slate-500 uppercase font-bold mb-1 block">Pipeline Status</label>
                            <select 
                                disabled={!isEditing}
                                value={formData.status}
                                onChange={(e) => handleInputChange('status', e.target.value)}
                                className="w-full bg-slate-800 border border-slate-700 text-white text-sm rounded-lg px-3 py-2 disabled:opacity-50"
                            >
                                <option>Building Profile</option>
                                <option>Ready to Promote</option>
                                <option>Indecisive</option>
                                <option>Placed</option>
                                <option>Unresponsive</option>
                                <option>Lost</option>
                            </select>
                        </div>
                        <EditableInput label="Transfer Status" value={formData.transferStatus} field="transferStatus" icon={<RefreshCw size={14}/>} isEditing={isEditing} onChange={handleInputChange} />
                    </div>
                 </section>

                 {/* Metadata */}
                 <div className="grid grid-cols-2 gap-4 text-xs text-slate-500 font-mono">
                     <div className="bg-slate-900 p-3 rounded border border-slate-800">
                         <div className="mb-1 uppercase">Created At</div>
                         <div className="text-white">{formData.created_at || '2024-01-01'}</div>
                     </div>
                     <div className="bg-slate-900 p-3 rounded border border-slate-800">
                         <div className="mb-1 uppercase">Internal ID</div>
                         <div className="text-white">{formData.athleteId}</div>
                     </div>
                 </div>
             </div>
        )}

        {activeTab === 'alumni' && (
             <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                 <div className="bg-gradient-to-r from-amber-500/10 to-amber-600/5 border border-amber-500/20 p-6 rounded-xl text-center">
                     <Trophy size={32} className="mx-auto text-amber-500 mb-3" />
                     <h3 className="text-lg font-bold text-white mb-1">Alumni Tracking</h3>
                     <p className="text-slate-400 text-sm">
                         {formData.firstName} is currently playing for <strong className="text-amber-400">{formData.commitment?.university}</strong>.
                     </p>
                 </div>

                 {/* College Stats Input (Mockup for now as we edit history directly usually) */}
                 <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                     <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">College Career Stats</h3>
                     <div className="space-y-4">
                         {formData.collegeCareer ? (
                             <div className="grid grid-cols-2 gap-4">
                                 <div className="bg-slate-800 p-3 rounded text-center">
                                     <div className="text-xs text-slate-500">Freshman Mins</div>
                                     <div className="text-xl font-bold text-white">{formData.collegeCareer.minutesPlayedFreshman}</div>
                                 </div>
                                 <div className="bg-slate-800 p-3 rounded text-center">
                                     <div className="text-xs text-slate-500">Starts</div>
                                     <div className="text-xl font-bold text-white">{formData.collegeCareer.startsFreshman}</div>
                                 </div>
                                 <div className="col-span-2 bg-slate-800 p-3 rounded">
                                     <div className="text-xs text-slate-500 mb-1">Accolades</div>
                                     <div className="flex flex-wrap gap-2">
                                         {formData.collegeCareer.accolades.map(acc => (
                                             <span key={acc} className="text-xs bg-amber-500/20 text-amber-400 px-2 py-1 rounded border border-amber-500/30">{acc}</span>
                                         ))}
                                     </div>
                                 </div>
                             </div>
                         ) : (
                             <div className="text-center text-slate-500 italic py-4">
                                 No college career data logged yet.
                             </div>
                         )}
                     </div>
                 </div>
             </div>
        )}

      </div>
    </div>
    </>
  );
};
