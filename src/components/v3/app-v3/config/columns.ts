/**
 * Column Configuration for AppV3 DataGrid
 *
 * Defines all available columns, their types, and view presets.
 */

import React from 'react';
import {
    User, Trophy, TrendingUp, GraduationCap, Calendar, DollarSign,
    Users, Link, MessageSquarePlus, Clock, Target
} from 'lucide-react';

export const PIPELINE_ORDER = [
    'Building Profile', 'Ready to Promote', 'Indecisive', 'Placed', 'Unresponsive', 'Lost'
];

export type ColumnId =
    | 'match_score'
    // Identity
    | 'athlete_id' | 'gender' | 'age' | 'dob' | 'citizenship' | 'country_residence'
    // Contact
    | 'email' | 'phone' | 'address_city' | 'address_state' | 'address_street'
    // Athletic
    | 'sport' | 'position' | 'position_sec' | 'position_tert' | 'strong_foot' | 'height' | 'weight' | 'sprint10m' | 'sprint30m'
    // Scores
    | 'scores_composite' | 'score_athletic' | 'score_academic' | 'eye_test' | 'eval_notes'
    // Predictions
    | 'pred_d1' | 'pred_d2' | 'pred_d3' | 'pred_naia' | 'pred_njcaa'
    // Academic
    | 'academic_gpa' | 'academic_sat' | 'academic_toefl' | 'major'
    // Status & Process
    | 'status' | 'transfer_status' | 'eligibility' | 'updated_at' | 'created_at' | 'readiness_score'
    // Placement & Commitment
    | 'placement_season' | 'placement_earliest' | 'placement_latest' | 'commitment_uni' | 'commitment_div' | 'commitment_year'
    // Financial
    | 'budget' | 'budget_reported' | 'budget_notes'
    // Staff
    | 'scout' | 'agent'
    // Links
    | 'links' | 'url_instagram' | 'url_transfermarkt' | 'url_stats' | 'url_profile'
    // AI
    | 'ai_summary' | 'ai_strengths' | 'ai_gaps';

export type ColumnCategory = 'Identity' | 'Contact' | 'Athletic' | 'Scores' | 'Predictions' | 'Academic' | 'Status' | 'Placement' | 'Financial' | 'Staff' | 'Links' | 'AI' | 'Meta' | 'Dynamic';

export interface ColumnDef {
    id: ColumnId;
    label: string;
    category: ColumnCategory;
    width: string;
    sortable: boolean;
    type: 'text' | 'number' | 'component' | 'select';
    options?: string[];
    editable?: boolean;
}

export const ALL_COLUMNS: ColumnDef[] = [
    // Dynamic
    { id: 'match_score', label: 'Match %', category: 'Dynamic', width: 'min-w-[100px]', sortable: true, type: 'component' },

    // Status
    { id: 'status', label: 'Status', category: 'Status', width: 'min-w-[140px]', sortable: true, type: 'select', options: PIPELINE_ORDER, editable: true },
    { id: 'readiness_score', label: 'Readiness', category: 'Status', width: 'min-w-[100px]', sortable: true, type: 'component' },
    { id: 'eligibility', label: 'Eligibility', category: 'Status', width: 'min-w-[110px]', sortable: true, type: 'component' },
    { id: 'transfer_status', label: 'Transfer Status', category: 'Status', width: 'min-w-[130px]', sortable: true, type: 'text', editable: true },

    // Identity
    { id: 'athlete_id', label: 'ID', category: 'Identity', width: 'min-w-[90px]', sortable: true, type: 'text' },
    { id: 'age', label: 'Age', category: 'Identity', width: 'min-w-[70px]', sortable: true, type: 'number' },
    { id: 'gender', label: 'Gender', category: 'Identity', width: 'min-w-[90px]', sortable: true, type: 'text', editable: true },
    { id: 'citizenship', label: 'Citizenship', category: 'Identity', width: 'min-w-[110px]', sortable: true, type: 'text', editable: true },
    { id: 'country_residence', label: 'Residence', category: 'Identity', width: 'min-w-[110px]', sortable: true, type: 'text', editable: true },
    { id: 'dob', label: 'Date of Birth', category: 'Identity', width: 'min-w-[110px]', sortable: true, type: 'text', editable: true },

    // Contact
    { id: 'email', label: 'Email', category: 'Contact', width: 'min-w-[180px]', sortable: true, type: 'text', editable: true },
    { id: 'phone', label: 'Phone', category: 'Contact', width: 'min-w-[130px]', sortable: true, type: 'text', editable: true },
    { id: 'address_city', label: 'City', category: 'Contact', width: 'min-w-[110px]', sortable: true, type: 'text', editable: true },
    { id: 'address_state', label: 'State', category: 'Contact', width: 'min-w-[80px]', sortable: true, type: 'text', editable: true },
    { id: 'address_street', label: 'Street Address', category: 'Contact', width: 'min-w-[180px]', sortable: true, type: 'text', editable: true },

    // Athletic
    { id: 'sport', label: 'Sport', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'text', editable: true },
    { id: 'position', label: 'Prim. Pos', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'text', editable: true },
    { id: 'position_sec', label: 'Sec. Pos', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'text', editable: true },
    { id: 'position_tert', label: 'Tert. Pos', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'text', editable: true },
    { id: 'strong_foot', label: 'Strong Foot', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'text', editable: true },
    { id: 'height', label: 'Height (cm)', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'number', editable: true },
    { id: 'weight', label: 'Weight (kg)', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'number', editable: true },
    { id: 'sprint10m', label: '10m Sprint', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'number', editable: true },
    { id: 'sprint30m', label: '30m Sprint', category: 'Athletic', width: 'min-w-[100px]', sortable: true, type: 'number', editable: true },

    // Scores
    { id: 'scores_composite', label: 'All Scores', category: 'Scores', width: 'min-w-[180px]', sortable: true, type: 'component' },
    { id: 'eye_test', label: 'Eye Test', category: 'Scores', width: 'min-w-[100px]', sortable: true, type: 'number', editable: true },
    { id: 'score_athletic', label: 'Algo Score', category: 'Scores', width: 'min-w-[110px]', sortable: true, type: 'number' },
    { id: 'score_academic', label: 'Academic Score', category: 'Scores', width: 'min-w-[110px]', sortable: true, type: 'number', editable: true },
    { id: 'eval_notes', label: 'Evaluation Notes', category: 'Scores', width: 'min-w-[250px]', sortable: true, type: 'text', editable: true },

    // Predictions
    { id: 'pred_d1', label: 'D1 Fit', category: 'Predictions', width: 'min-w-[90px]', sortable: true, type: 'component' },
    { id: 'pred_d2', label: 'D2 Fit', category: 'Predictions', width: 'min-w-[90px]', sortable: true, type: 'component' },
    { id: 'pred_d3', label: 'D3 Fit', category: 'Predictions', width: 'min-w-[90px]', sortable: true, type: 'component' },
    { id: 'pred_naia', label: 'NAIA Fit', category: 'Predictions', width: 'min-w-[90px]', sortable: true, type: 'component' },
    { id: 'pred_njcaa', label: 'NJCAA Fit', category: 'Predictions', width: 'min-w-[90px]', sortable: true, type: 'component' },

    // Academic
    { id: 'academic_gpa', label: 'GPA', category: 'Academic', width: 'min-w-[80px]', sortable: true, type: 'number', editable: true },
    { id: 'academic_sat', label: 'SAT', category: 'Academic', width: 'min-w-[80px]', sortable: true, type: 'number', editable: true },
    { id: 'academic_toefl', label: 'TOEFL', category: 'Academic', width: 'min-w-[80px]', sortable: true, type: 'number', editable: true },
    { id: 'major', label: 'Intended Major', category: 'Academic', width: 'min-w-[160px]', sortable: true, type: 'text', editable: true },

    // Placement
    { id: 'placement_season', label: 'Target Season', category: 'Placement', width: 'min-w-[120px]', sortable: true, type: 'text', editable: true },
    { id: 'placement_earliest', label: 'Earliest Start', category: 'Placement', width: 'min-w-[120px]', sortable: true, type: 'text', editable: true },
    { id: 'placement_latest', label: 'Latest Start', category: 'Placement', width: 'min-w-[120px]', sortable: true, type: 'text', editable: true },
    { id: 'commitment_uni', label: 'University', category: 'Placement', width: 'min-w-[160px]', sortable: true, type: 'text', editable: true },
    { id: 'commitment_div', label: 'Division', category: 'Placement', width: 'min-w-[100px]', sortable: true, type: 'text', editable: true },
    { id: 'commitment_year', label: 'Commit Year', category: 'Placement', width: 'min-w-[100px]', sortable: true, type: 'number', editable: true },

    // Financial
    { id: 'budget', label: 'Target Budget', category: 'Financial', width: 'min-w-[130px]', sortable: true, type: 'component' },
    { id: 'budget_reported', label: 'Self Reported', category: 'Financial', width: 'min-w-[130px]', sortable: true, type: 'number', editable: true },
    { id: 'budget_notes', label: 'Budget Notes', category: 'Financial', width: 'min-w-[200px]', sortable: true, type: 'text', editable: true },

    // Staff
    { id: 'scout', label: 'Assigned Scout', category: 'Staff', width: 'min-w-[130px]', sortable: true, type: 'text', editable: true },
    { id: 'agent', label: 'Sales Agent', category: 'Staff', width: 'min-w-[130px]', sortable: true, type: 'text', editable: true },

    // Links
    { id: 'links', label: 'Quick Links', category: 'Links', width: 'min-w-[100px]', sortable: false, type: 'component' },
    { id: 'url_instagram', label: 'Instagram', category: 'Links', width: 'min-w-[130px]', sortable: false, type: 'component', editable: true },
    { id: 'url_transfermarkt', label: 'Transfermarkt', category: 'Links', width: 'min-w-[130px]', sortable: false, type: 'component', editable: true },
    { id: 'url_stats', label: 'Stats Profile', category: 'Links', width: 'min-w-[130px]', sortable: false, type: 'component', editable: true },
    { id: 'url_profile', label: 'Full Profile', category: 'Links', width: 'min-w-[130px]', sortable: false, type: 'component', editable: true },

    // AI
    { id: 'ai_summary', label: 'AI Summary', category: 'AI', width: 'min-w-[250px]', sortable: false, type: 'text' },
    { id: 'ai_strengths', label: 'Strengths', category: 'AI', width: 'min-w-[180px]', sortable: false, type: 'text' },
    { id: 'ai_gaps', label: 'Gaps', category: 'AI', width: 'min-w-[180px]', sortable: false, type: 'text' },

    // Meta
    { id: 'updated_at', label: 'Last Updated', category: 'Meta', width: 'min-w-[120px]', sortable: true, type: 'text' },
    { id: 'created_at', label: 'Created At', category: 'Meta', width: 'min-w-[120px]', sortable: true, type: 'text' },
];

// View presets
export const RECRUITING_COLUMNS: ColumnId[] = ['status', 'readiness_score', 'sport', 'position', 'eye_test', 'scores_composite', 'eligibility', 'scout', 'links'];
export const ALUMNI_COLUMNS: ColumnId[] = ['commitment_uni', 'commitment_div', 'sport', 'position', 'placement_season', 'url_stats', 'url_transfermarkt'];

export const VIEW_PRESETS: Record<string, ColumnId[]> = {
    'Pipeline': RECRUITING_COLUMNS,
    'Alumni View': ALUMNI_COLUMNS,
    'Scout View': ['sport', 'position', 'position_sec', 'height', 'weight', 'eye_test', 'score_athletic', 'score_academic', 'pred_d1', 'links'],
    'Academic & Budget': ['academic_gpa', 'academic_sat', 'budget', 'budget_reported', 'major', 'eligibility', 'status'],
    'Staffing': ['scout', 'agent', 'status', 'transfer_status'],
    'All Data': ALL_COLUMNS.map(c => c.id)
};

export const CATEGORY_ICONS: Record<string, React.ReactNode> = {
    'Dynamic': React.createElement(Target, { size: 14, className: 'text-pink-500' }),
    'Identity': React.createElement(User, { size: 14 }),
    'Contact': React.createElement(User, { size: 14 }),
    'Athletic': React.createElement(Trophy, { size: 14 }),
    'Scores': React.createElement(TrendingUp, { size: 14 }),
    'Predictions': React.createElement(TrendingUp, { size: 14 }),
    'Academic': React.createElement(GraduationCap, { size: 14 }),
    'Status': React.createElement(Calendar, { size: 14 }),
    'Placement': React.createElement(Calendar, { size: 14 }),
    'Financial': React.createElement(DollarSign, { size: 14 }),
    'Staff': React.createElement(Users, { size: 14 }),
    'Links': React.createElement(Link, { size: 14 }),
    'AI': React.createElement(MessageSquarePlus, { size: 14 }),
    'Meta': React.createElement(Clock, { size: 14 }),
};

export const COLUMN_CATEGORIES: ColumnCategory[] = [
    'Dynamic', 'Identity', 'Contact', 'Athletic', 'Scores', 'Predictions',
    'Academic', 'Status', 'Placement', 'Financial', 'Staff', 'Links', 'AI', 'Meta'
];

// Sort types
export type SortDirection = 'asc' | 'desc';

export interface SortConfig {
    key: string;
    direction: SortDirection;
}
