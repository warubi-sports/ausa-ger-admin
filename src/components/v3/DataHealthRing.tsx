
import React, { useState, useRef, useEffect } from 'react';
import { Athlete } from './types';
import { Check, X, AlertTriangle, Video, GraduationCap, DollarSign, FileText, ChevronRight, User, Scale, Hash, Instagram, Image as ImageIcon, ChevronDown, ChevronUp } from 'lucide-react';

interface DataHealthRingProps {
    athlete: Athlete;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    interactive?: boolean;
    className?: string;
    onFix?: (field: string) => void;
}

export interface HealthItem {
    id: string;
    label: string;
    category: 'Critical' | 'Important' | 'Nice-to-Have';
    icon: any;
    present: boolean;
    value?: string | number | null;
}

export interface ReadinessData {
    score: number;
    status: 'Ready' | 'Almost' | 'Incomplete';
    colorClass: string;
    missing: HealthItem[];
    completed: HealthItem[];
    blockers: HealthItem[]; 
}

export const calculateDataHealth = (athlete: Athlete): ReadinessData => {
    // 1. Define Fields with Value Extraction
    const items: HealthItem[] = [
        // CRITICAL (40% Total)
        { 
            id: 'highlightVideo', 
            label: 'Highlight Video', 
            category: 'Critical', 
            icon: Video, 
            present: !!athlete.links.highlightVideo,
            value: athlete.links.highlightVideo ? 'Linked' : null
        },
        { 
            id: 'gpa', 
            label: 'GPA', 
            category: 'Critical', 
            icon: GraduationCap, 
            present: (athlete.academic.gpa || 0) > 0,
            value: athlete.academic.gpa?.toFixed(2)
        },
        { 
            id: 'cohort', 
            label: 'Grad Year', 
            category: 'Critical', 
            icon: CalendarIcon, 
            present: !!athlete.cohort && athlete.cohort !== 'Historic',
            value: athlete.cohort
        },
        { 
            id: 'position', 
            label: 'Position', 
            category: 'Critical', 
            icon: User, 
            present: !!athlete.position.primary,
            value: athlete.position.primary
        },

        // IMPORTANT (35% Total)
        { 
            id: 'height', 
            label: 'Height', 
            category: 'Important', 
            icon: Scale, 
            present: (athlete.heightCm || 0) > 0,
            value: athlete.heightCm ? `${athlete.heightCm}cm` : null
        },
        { 
            id: 'weight', 
            label: 'Weight', 
            category: 'Important', 
            icon: Scale, 
            present: (athlete.weightKg || 0) > 0,
            value: athlete.weightKg ? `${athlete.weightKg}kg` : null
        },
        { 
            id: 'history', 
            label: 'Season Stats', 
            category: 'Important', 
            icon: Hash, 
            present: athlete.history.length > 0,
            value: athlete.history.length > 0 ? `${athlete.history.length} Seasons` : null
        },
        { 
            id: 'strongFoot', 
            label: 'Strong Foot', 
            category: 'Important', 
            icon: User, 
            present: !!athlete.strongFoot,
            value: athlete.strongFoot
        },

        // NICE TO HAVE (25% Total)
        { 
            id: 'instagram', 
            label: 'Instagram', 
            category: 'Nice-to-Have', 
            icon: Instagram, 
            present: !!athlete.links.instagram,
            value: athlete.links.instagram ? 'Linked' : null
        },
        { 
            id: 'photo', 
            label: 'Headshot', 
            category: 'Nice-to-Have', 
            icon: ImageIcon, 
            present: !!athlete.photoUrl && !athlete.photoUrl.includes('ui-avatars'),
            value: (!!athlete.photoUrl && !athlete.photoUrl.includes('ui-avatars')) ? 'Uploaded' : null
        },
        { 
            id: 'budget', 
            label: 'Budget', 
            category: 'Nice-to-Have', 
            icon: DollarSign, 
            present: (athlete.budget.max || 0) > 0,
            value: athlete.budget.max ? `$${(athlete.budget.max/1000).toFixed(0)}k` : null
        },
        { 
            id: 'notes', 
            label: 'Scout Notes', 
            category: 'Nice-to-Have', 
            icon: FileText, 
            present: !!athlete.scores.notes,
            value: athlete.scores.notes ? 'Added' : null
        }
    ];

    // 2. Calculate Weights
    const criticalTotal = 40;
    const importantTotal = 35;
    const niceTotal = 25;

    const countCategory = (cat: string) => items.filter(i => i.category === cat).length;
    const countPresent = (cat: string) => items.filter(i => i.category === cat && i.present).length;

    const critScore = (countPresent('Critical') / countCategory('Critical')) * criticalTotal;
    const impScore = (countPresent('Important') / countCategory('Important')) * importantTotal;
    const niceScore = (countPresent('Nice-to-Have') / countCategory('Nice-to-Have')) * niceTotal;

    let rawScore = Math.round(critScore + impScore + niceScore);

    // 3. Apply Blockers (Cap at 50% if any Critical missing)
    const blockers = items.filter(i => i.category === 'Critical' && !i.present);
    if (blockers.length > 0) {
        rawScore = Math.min(rawScore, 50);
    }

    // 4. Determine Status
    let status: 'Ready' | 'Almost' | 'Incomplete' = 'Incomplete';
    let colorClass = 'text-red-500';

    if (rawScore >= 80) {
        status = 'Ready';
        colorClass = 'text-emerald-400';
    } else if (rawScore >= 50) {
        status = 'Almost';
        colorClass = 'text-amber-400';
    }

    return {
        score: rawScore,
        status,
        colorClass,
        missing: items.filter(i => !i.present),
        completed: items.filter(i => i.present),
        blockers
    };
};

// Helper Icon for Cohort
const CalendarIcon = ({size}: {size:number}) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
)

export const DataHealthRing: React.FC<DataHealthRingProps> = ({ athlete, size = 'md', interactive = false, className = '', onFix }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [showCompleted, setShowCompleted] = useState(false);
    const popoverRef = useRef<HTMLDivElement>(null);
    const { score, status, colorClass, missing, completed, blockers } = calculateDataHealth(athlete);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        if (isOpen) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    const sizeConfig = {
        sm: { dim: 32, stroke: 3, fontSize: 'text-[8px]' },
        md: { dim: 48, stroke: 4, fontSize: 'text-[10px]' },
        lg: { dim: 64, stroke: 5, fontSize: 'text-xs' },
        xl: { dim: 80, stroke: 6, fontSize: 'text-sm' }
    };
    
    const { dim, stroke, fontSize } = sizeConfig[size];
    const radius = (dim - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 100) * circumference;
    
    // Status Colors - emerald for ready, amber for almost, red for incomplete
    const ringColor = status === 'Ready' ? 'text-emerald-400' : status === 'Almost' ? 'text-amber-400' : 'text-red-400';

    return (
        <div className={`relative inline-flex items-center justify-center ${className}`} ref={popoverRef}>
            {/* The Ring Wrapper */}
            <div 
                className={`relative cursor-pointer group ${interactive ? 'hover:scale-105 transition-transform' : ''}`}
                style={{ width: dim, height: dim }}
                onClick={(e) => {
                    if (interactive) {
                        e.stopPropagation();
                        setIsOpen(!isOpen);
                    }
                }}
            >
                {/* Background Ring */}
                <svg className="transform -rotate-90 w-full h-full">
                    <circle
                        cx={dim / 2}
                        cy={dim / 2}
                        r={radius}
                        stroke="currentColor"
                        strokeWidth={stroke}
                        fill="transparent"
                        className="text-slate-800"
                    />
                    {/* Progress Ring */}
                    <circle
                        cx={dim / 2}
                        cy={dim / 2}
                        r={radius}
                        stroke="currentColor"
                        strokeWidth={stroke}
                        fill="transparent"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        className={`${ringColor} transition-all duration-1000 ease-out`}
                    />
                </svg>
                
                {/* Center Content */}
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className={`font-bold ${ringColor} ${fontSize}`}>{score}%</span>
                </div>

                {/* Blocker Indicator (Exclamation Mark) */}
                {blockers.length > 0 && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center border-2 border-slate-900 z-10 shadow-sm animate-pulse">
                         <AlertTriangle size={8} className="text-white fill-white" />
                    </div>
                )}
            </div>

            {/* Completeness Popover Checklist */}
            {isOpen && interactive && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-72 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-[60] overflow-hidden animate-in fade-in zoom-in-95 origin-top" onClick={(e) => e.stopPropagation()}>
                    {/* Arrow */}
                    <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-slate-900 border-t border-l border-slate-700 transform rotate-45"></div>
                    
                    {/* Header */}
                    <div className={`px-4 py-3 border-b border-slate-800 flex justify-between items-center ${status === 'Ready' ? 'bg-emerald-500/10' : status === 'Incomplete' ? 'bg-red-500/10' : 'bg-yellow-500/10'}`}>
                        <div>
                            <div className={`text-[10px] font-bold uppercase tracking-wider ${ringColor}`}>Profile Health</div>
                            <div className="text-white font-bold text-sm">{status} ({score}%)</div>
                        </div>
                        <div className="text-[10px] text-slate-400">
                             {missing.length} missing
                        </div>
                    </div>

                    {/* Scrollable Content */}
                    <div className="max-h-80 overflow-y-auto custom-scrollbar">
                        
                        {/* MISSING ITEMS (Priority) */}
                        <div className="p-1">
                            {missing.length === 0 ? (
                                <div className="p-4 text-center text-slate-400 text-xs">
                                    <div className="bg-emerald-500/20 w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-2 text-emerald-400">
                                        <Check size={20} />
                                    </div>
                                    <div className="font-medium text-emerald-400">All data points collected!</div>
                                    <div className="mt-1">Great job keeping this profile updated.</div>
                                </div>
                            ) : (
                                missing.map(item => (
                                    <div key={item.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-800 transition-colors group">
                                        <div className="flex items-center gap-3">
                                            <div className={`p-1.5 rounded-md ${item.category === 'Critical' ? 'bg-red-500/20 text-red-400' : 'bg-slate-700 text-slate-400'}`}>
                                                <item.icon size={12} />
                                            </div>
                                            <div className="flex flex-col">
                                                <span className={`text-xs font-medium ${item.category === 'Critical' ? 'text-red-300' : 'text-slate-300'}`}>
                                                    {item.label}
                                                </span>
                                                {item.category === 'Critical' && <span className="text-[8px] text-red-500 font-bold uppercase tracking-wider">Blocker</span>}
                                            </div>
                                        </div>
                                        
                                        <button 
                                            onClick={() => {
                                                setIsOpen(false);
                                                if (onFix) onFix(item.id);
                                            }}
                                            className="text-[10px] bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-1 rounded transition-colors flex items-center gap-1 shadow-sm"
                                        >
                                            Fix Now <ChevronRight size={10} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* COMPLETED ITEMS (Accordion) */}
                        {completed.length > 0 && (
                            <div className="border-t border-slate-800">
                                <button 
                                    onClick={() => setShowCompleted(!showCompleted)}
                                    className="w-full flex items-center justify-between px-4 py-2 bg-slate-900/50 hover:bg-slate-800 text-xs text-slate-500 font-medium transition-colors"
                                >
                                    <span>View {completed.length} Completed Checks</span>
                                    {showCompleted ? <ChevronUp size={12}/> : <ChevronDown size={12}/>}
                                </button>
                                
                                {showCompleted && (
                                    <div className="p-1 bg-slate-900/30">
                                        {completed.map(item => (
                                            <div key={item.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-800/50 transition-colors">
                                                <div className="flex items-center gap-3 opacity-70">
                                                    <div className="p-1.5 rounded-md bg-emerald-500/10 text-emerald-500">
                                                        <Check size={10} strokeWidth={3} />
                                                    </div>
                                                    <span className="text-xs text-slate-400">{item.label}</span>
                                                </div>
                                                {item.value && (
                                                    <span className="text-xs font-bold text-slate-300 bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">
                                                        {item.value}
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
