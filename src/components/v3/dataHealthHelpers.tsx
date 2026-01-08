/**
 * DataHealth Helpers - Pure functions for calculating athlete data health
 *
 * Weighted scoring system:
 * - Critical: 40% (Video, GPA, Grad Year, Position)
 * - Important: 35% (Height, Weight, Stats, Strong Foot)
 * - Nice-to-Have: 25% (Instagram, Photo, Budget, Notes)
 */

import { Athlete } from './types';
import {
    Video,
    GraduationCap,
    DollarSign,
    FileText,
    User,
    Scale,
    Hash,
    Instagram,
    Image as ImageIcon,
    ExternalLink,
    Briefcase,
} from 'lucide-react';

// --- Types ---

export interface HealthItem {
    id: string;
    label: string;
    category: 'Critical' | 'Important' | 'Nice-to-Have';
    icon: React.ComponentType<{ size: number }>;
    present: boolean;
    value?: string | number | null;
    // Edit configuration
    editable?: boolean;
    inputType?: 'text' | 'number' | 'select';
    dbField?: string;
    rawValue?: string | number | null;  // Actual value for editing (vs formatted display value)
    options?: string[];
    step?: number;
    min?: number;
    max?: number;
    placeholder?: string;
}

export interface ReadinessData {
    score: number;
    status: 'Ready' | 'Almost' | 'Incomplete';
    colorClass: string;
    missing: HealthItem[];
    completed: HealthItem[];
    blockers: HealthItem[];
}

// --- Helper Components ---

export const CalendarIcon = ({ size }: { size: number }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
        <line x1="16" y1="2" x2="16" y2="6"></line>
        <line x1="8" y1="2" x2="8" y2="6"></line>
        <line x1="3" y1="10" x2="21" y2="10"></line>
    </svg>
);

// --- Health Calculation ---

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
            value: athlete.links.highlightVideo ? 'Linked' : null,
            editable: true,
            inputType: 'text',
            dbField: 'highlight_video_url',
            rawValue: athlete.links.highlightVideo || '',
            placeholder: 'https://youtube.com/...',
        },
        {
            id: 'gpa',
            label: 'GPA',
            category: 'Critical',
            icon: GraduationCap,
            present: (athlete.academic.gpa || 0) > 0,
            value: athlete.academic.gpa?.toFixed(2),
            editable: true,
            inputType: 'number',
            dbField: 'gpa_overall',
            rawValue: athlete.academic.gpa || null,
            step: 0.01,
            min: 0,
            max: 4,
            placeholder: '3.50',
        },
        {
            id: 'cohort',
            label: 'Grad Year',
            category: 'Critical',
            icon: CalendarIcon,
            present: !!athlete.cohort && athlete.cohort !== 'Historic',
            value: athlete.cohort,
            editable: true,
            inputType: 'select',
            dbField: 'recruiting_class',
            rawValue: athlete.cohort,
            options: ['2025', '2026', '2027', '2028'],
        },
        {
            id: 'position',
            label: 'Position',
            category: 'Critical',
            icon: User,
            present: !!athlete.position.primary,
            value: athlete.position.primary,
            editable: true,
            inputType: 'select',
            dbField: 'position_primary',
            rawValue: athlete.position.primary,
            options: ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST', 'CF'],
        },

        // IMPORTANT (35% Total)
        {
            id: 'height',
            label: 'Height',
            category: 'Important',
            icon: Scale,
            present: (athlete.heightCm || 0) > 0,
            value: athlete.heightCm ? `${athlete.heightCm}cm` : null,
            editable: true,
            inputType: 'number',
            dbField: 'height_cm',
            rawValue: athlete.heightCm || null,
            step: 1,
            min: 150,
            max: 210,
            placeholder: '180',
        },
        {
            id: 'weight',
            label: 'Weight',
            category: 'Important',
            icon: Scale,
            present: (athlete.weightKg || 0) > 0,
            value: athlete.weightKg ? `${athlete.weightKg}kg` : null,
            editable: false,  // User said not needed
        },
        {
            id: 'history',
            label: 'Season Stats',
            category: 'Important',
            icon: Hash,
            present: athlete.history.length > 0,
            value: athlete.history.length > 0 ? `${athlete.history.length} Seasons` : null,
            editable: false,  // Scraped data, read-only
        },
        {
            id: 'strongFoot',
            label: 'Strong Foot',
            category: 'Important',
            icon: User,
            present: !!athlete.strongFoot,
            value: athlete.strongFoot,
            editable: true,
            inputType: 'select',
            dbField: 'strong_foot',
            rawValue: athlete.strongFoot,
            options: ['Left', 'Right', 'Both'],
        },
        {
            id: 'profileUrl',
            label: 'AUSA Profile',
            category: 'Important',
            icon: ExternalLink,
            present: !!athlete.links.profile,
            value: athlete.links.profile ? 'Linked' : null,
            editable: true,
            inputType: 'text',
            dbField: 'profile_url',
            rawValue: athlete.links.profile || '',
            placeholder: 'https://athletesusa.org/user/...',
        },
        {
            id: 'pipedriveUrl',
            label: 'Pipedrive Deal',
            category: 'Important',
            icon: Briefcase,
            present: !!athlete.links.pipedrive,
            value: athlete.links.pipedrive ? 'Linked' : null,
            editable: true,
            inputType: 'text',
            dbField: 'pipedrive_deal_url',
            rawValue: athlete.links.pipedrive || '',
            placeholder: 'https://athletesusa2.pipedrive.com/deal/...',
        },

        // NICE TO HAVE (25% Total)
        {
            id: 'instagram',
            label: 'Instagram',
            category: 'Nice-to-Have',
            icon: Instagram,
            present: !!athlete.links.instagram,
            value: athlete.links.instagram ? 'Linked' : null,
            editable: true,
            inputType: 'text',
            dbField: 'instagram_url',
            rawValue: athlete.links.instagram || '',
            placeholder: 'https://instagram.com/...',
        },
        {
            id: 'photo',
            label: 'Headshot',
            category: 'Nice-to-Have',
            icon: ImageIcon,
            present: !!athlete.photoUrl && !athlete.photoUrl.includes('ui-avatars'),
            value: !!athlete.photoUrl && !athlete.photoUrl.includes('ui-avatars') ? 'Uploaded' : null,
            editable: false,  // Requires file upload, too complex for inline
        },
        {
            id: 'budget',
            label: 'Budget',
            category: 'Nice-to-Have',
            icon: DollarSign,
            present: (athlete.budget.max || 0) > 0,
            value: athlete.budget.max ? `$${(athlete.budget.max / 1000).toFixed(0)}k` : null,
            editable: true,
            inputType: 'number',
            dbField: 'budget_max',
            rawValue: athlete.budget.max || null,
            step: 1000,
            min: 0,
            max: 100000,
            placeholder: '15000',
        },
        {
            id: 'notes',
            label: 'Scout Notes',
            category: 'Nice-to-Have',
            icon: FileText,
            present: !!athlete.scores.notes,
            value: athlete.scores.notes ? 'Added' : null,
            editable: false,  // Multiline text, better in drawer
        },
    ];

    // 2. Calculate Weights
    const criticalTotal = 40;
    const importantTotal = 35;
    const niceTotal = 25;

    const countCategory = (cat: string) => items.filter((i) => i.category === cat).length;
    const countPresent = (cat: string) => items.filter((i) => i.category === cat && i.present).length;

    const critScore = (countPresent('Critical') / countCategory('Critical')) * criticalTotal;
    const impScore = (countPresent('Important') / countCategory('Important')) * importantTotal;
    const niceScore = (countPresent('Nice-to-Have') / countCategory('Nice-to-Have')) * niceTotal;

    let rawScore = Math.round(critScore + impScore + niceScore);

    // 3. Apply Blockers (Cap at 50% if any Critical missing)
    const blockers = items.filter((i) => i.category === 'Critical' && !i.present);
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
        missing: items.filter((i) => !i.present),
        completed: items.filter((i) => i.present),
        blockers,
    };
};
