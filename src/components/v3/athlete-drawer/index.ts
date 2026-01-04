/**
 * AthleteDrawer - Barrel Export
 *
 * Main export for the athlete drawer module.
 */

// Helpers
export { generatePitchText, generateWhatsAppText, generateSpecificCoachPitch } from './helpers';

// Components
export { AcademicCard, EditableInput } from './components';
export type { AcademicCardProps, EditableInputProps } from './components';

// Tabs
export {
    OverviewTab,
    AthleticTab,
    AcademicTab,
    OutreachTab,
    AdminTab,
    AlumniTab,
} from './tabs';

export type {
    OverviewTabProps,
    AthleticTabProps,
    AcademicTabProps,
    OutreachTabProps,
    AdminTabProps,
    AlumniTabProps,
} from './tabs';
