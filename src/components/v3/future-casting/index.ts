/**
 * Future-Casting Components & Utilities
 */

// Sub-components
export { AthleteAvatar, MatchScoreRing, TrendBadge } from './FutureCastingComponents';
export { StatItem, StatRow } from './FutureCastingStats';
export { FormGuideRow } from './FormGuideRow';

// Section components
export {
    FaceOffCard,
    FormGuideSection,
    ProjectionSection,
    HistorySection
} from './sections';

// State hook
export { useFutureCastingState } from './useFutureCastingState';
export type { FormGuideData, AggregateStats, HistoriesData } from './useFutureCastingState';
