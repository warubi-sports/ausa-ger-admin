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
} from 'lucide-react';

// --- Types ---

export interface HealthItem {
    id: string;
    label: string;
    category: 'Critical' | 'Important' | 'Nice-to-Have';
    icon: React.ComponentType<{ size: number }>;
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
        },
        {
            id: 'gpa',
            label: 'GPA',
            category: 'Critical',
            icon: GraduationCap,
            present: (athlete.academic.gpa || 0) > 0,
            value: athlete.academic.gpa?.toFixed(2),
        },
        {
            id: 'cohort',
            label: 'Grad Year',
            category: 'Critical',
            icon: CalendarIcon,
            present: !!athlete.cohort && athlete.cohort !== 'Historic',
            value: athlete.cohort,
        },
        {
            id: 'position',
            label: 'Position',
            category: 'Critical',
            icon: User,
            present: !!athlete.position.primary,
            value: athlete.position.primary,
        },

        // IMPORTANT (35% Total)
        {
            id: 'height',
            label: 'Height',
            category: 'Important',
            icon: Scale,
            present: (athlete.heightCm || 0) > 0,
            value: athlete.heightCm ? `${athlete.heightCm}cm` : null,
        },
        {
            id: 'weight',
            label: 'Weight',
            category: 'Important',
            icon: Scale,
            present: (athlete.weightKg || 0) > 0,
            value: athlete.weightKg ? `${athlete.weightKg}kg` : null,
        },
        {
            id: 'history',
            label: 'Season Stats',
            category: 'Important',
            icon: Hash,
            present: athlete.history.length > 0,
            value: athlete.history.length > 0 ? `${athlete.history.length} Seasons` : null,
        },
        {
            id: 'strongFoot',
            label: 'Strong Foot',
            category: 'Important',
            icon: User,
            present: !!athlete.strongFoot,
            value: athlete.strongFoot,
        },

        // NICE TO HAVE (25% Total)
        {
            id: 'instagram',
            label: 'Instagram',
            category: 'Nice-to-Have',
            icon: Instagram,
            present: !!athlete.links.instagram,
            value: athlete.links.instagram ? 'Linked' : null,
        },
        {
            id: 'photo',
            label: 'Headshot',
            category: 'Nice-to-Have',
            icon: ImageIcon,
            present: !!athlete.photoUrl && !athlete.photoUrl.includes('ui-avatars'),
            value: !!athlete.photoUrl && !athlete.photoUrl.includes('ui-avatars') ? 'Uploaded' : null,
        },
        {
            id: 'budget',
            label: 'Budget',
            category: 'Nice-to-Have',
            icon: DollarSign,
            present: (athlete.budget.max || 0) > 0,
            value: athlete.budget.max ? `$${(athlete.budget.max / 1000).toFixed(0)}k` : null,
        },
        {
            id: 'notes',
            label: 'Scout Notes',
            category: 'Nice-to-Have',
            icon: FileText,
            present: !!athlete.scores.notes,
            value: athlete.scores.notes ? 'Added' : null,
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
