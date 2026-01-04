/**
 * AppV3 Utility Helpers
 *
 * Pure utility functions used across the AppV3 component.
 */

/**
 * Returns status color classes for pipeline status badges
 */
export const getStatusColor = (status: string): string => {
    switch (status) {
        case 'Building Profile':
            return 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10';
        case 'Ready to Promote':
            return 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10';
        case 'Indecisive':
            return 'text-amber-300 border-amber-500/20 bg-amber-500/10';
        case 'Placed':
            return 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10';
        case 'Unresponsive':
            return 'text-red-400 border-red-500/20 bg-red-500/10';
        case 'Lost':
            return 'text-red-400 border-red-500/20 bg-red-500/10';
        default:
            return 'text-slate-400 border-slate-800 bg-slate-900';
    }
};

/**
 * Calculates age from date of birth string
 */
export const getAge = (dob: string): string | number => {
    if (!dob) return '-';
    const year = parseInt(dob.split('-')[0]);
    return new Date().getFullYear() - year;
};

/**
 * Returns color class based on score value
 */
export const getScoreColor = (score: number): string => {
    if (score >= 8) return 'text-emerald-400';
    if (score >= 5) return 'text-slate-300';
    return 'text-slate-500';
};

/**
 * Maps column ID to actual object path for updates
 */
export const getEditPath = (columnId: string): string => {
    const pathMap: Record<string, string> = {
        sport: 'sport',
        position: 'position.primary',
        position_sec: 'position.secondary',
        height: 'heightCm',
        weight: 'weightKg',
        sprint10m: 'sprint10m',
        sprint30m: 'sprint30m',
        academic_gpa: 'academic.gpa',
        academic_sat: 'academic.sat',
        score_academic: 'scores.academic',
        eye_test: 'scores.eyeTest',
        individual_rating: 'scores.eyeTest',
        budget_reported: 'budget.selfReported',
        email: 'email',
        phone: 'phone',
        citizenship: 'citizenship',
        status: 'status',
    };
    return pathMap[columnId] || columnId;
};

/**
 * Extracts initial value for edit mode based on column ID
 */
export const getInitialEditValue = (athlete: any, columnId: string): any => {
    const valueMap: Record<string, () => any> = {
        sport: () => athlete.sport,
        position: () => athlete.position.primary,
        position_sec: () => athlete.position.secondary,
        height: () => athlete.heightCm,
        weight: () => athlete.weightKg,
        academic_gpa: () => athlete.academic.gpa,
        academic_sat: () => athlete.academic.sat,
        score_academic: () => athlete.scores.academic,
        eye_test: () => athlete.scores.eyeTest,
        budget_reported: () => athlete.budget.selfReported,
        email: () => athlete.email,
        phone: () => athlete.phone,
        citizenship: () => athlete.citizenship,
        status: () => athlete.status,
    };

    const getter = valueMap[columnId];
    return getter ? getter() : '';
};
