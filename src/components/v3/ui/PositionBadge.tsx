/**
 * PositionBadge - FM-style color-coded position indicator
 *
 * Features:
 * - Auto-abbreviates long position names (e.g., "RIGHT BACK" → "RB")
 * - Color-coded by position type: GK, DEF, MID, FWD, WING
 * - Uses table__position-badge CSS classes
 */

import React from 'react';

interface PositionBadgeProps {
  position: string;
  variant?: 'primary' | 'secondary';
  className?: string;
}

// Abbreviation map for common long position names
const POSITION_ABBREVIATIONS: Record<string, string> = {
  // Full names to abbreviations
  'GOALKEEPER': 'GK',
  'TORWART': 'GK',
  'CENTER BACK': 'CB',
  'CENTRE BACK': 'CB',
  'LEFT BACK': 'LB',
  'RIGHT BACK': 'RB',
  'SWEEPER': 'SW',
  'DEFENDER': 'DEF',
  'INNENVERTEIDIGER': 'IV',
  'VERTEIDIGER': 'DEF',
  'CENTRAL MIDFIELDER': 'CM',
  'DEFENSIVE MIDFIELDER': 'CDM',
  'ATTACKING MIDFIELDER': 'CAM',
  'MIDFIELDER': 'MID',
  'MITTELFELD': 'MID',
  'OUTSIDE MID': 'OM',
  'LEFT WINGER': 'LW',
  'RIGHT WINGER': 'RW',
  'LEFT MID': 'LM',
  'RIGHT MID': 'RM',
  'WINGER': 'W',
  'STRIKER': 'ST',
  'FORWARD': 'FW',
  'CENTER FORWARD': 'CF',
  'CENTRE FORWARD': 'CF',
  'STÜRMER': 'ST',
  'MITTELSTÜRMER': 'ST',
};

// Get abbreviated position name
const abbreviatePosition = (pos: string): string => {
  if (!pos) return '';
  const normalized = pos.toUpperCase().trim();

  // Check if already abbreviated (2-3 chars)
  if (normalized.length <= 3) return normalized;

  // Check abbreviation map
  if (POSITION_ABBREVIATIONS[normalized]) {
    return POSITION_ABBREVIATIONS[normalized];
  }

  // For compound positions like "DM" just return as-is
  if (normalized.length <= 4) return normalized;

  // Last resort: take first 3 characters
  return normalized.slice(0, 3);
};

// Map positions to their type for coloring
const getPositionType = (pos: string): 'gk' | 'def' | 'mid' | 'fwd' | 'wing' => {
  const normalized = pos?.toUpperCase()?.trim() || '';
  const abbrev = abbreviatePosition(normalized);

  // Goalkeeper
  if (['GK', 'TW'].includes(abbrev) || normalized.includes('GOALKEEPER') || normalized.includes('TORWART')) {
    return 'gk';
  }

  // Defenders
  if (['CB', 'LB', 'RB', 'SW', 'LWB', 'RWB', 'DEF', 'IV', 'LV', 'RV'].includes(abbrev) ||
      normalized.includes('BACK') || normalized.includes('DEFENDER') || normalized.includes('VERTEIDIGER')) {
    return 'def';
  }

  // Wingers (check before midfielders since LM/RM could be ambiguous)
  if (['LW', 'RW', 'LM', 'RM', 'W', 'LA', 'RA'].includes(abbrev) ||
      normalized.includes('WINGER') || normalized.includes('FLÜGEL')) {
    return 'wing';
  }

  // Midfielders
  if (['CM', 'CDM', 'CAM', 'DM', 'AM', 'MID', 'ZM', 'ZDM', 'ZOM', 'OM'].includes(abbrev) ||
      normalized.includes('MIDFIELDER') || normalized.includes('MITTELFELD')) {
    return 'mid';
  }

  // Forwards
  if (['ST', 'CF', 'SS', 'FW', 'MS'].includes(abbrev) ||
      normalized.includes('STRIKER') || normalized.includes('FORWARD') || normalized.includes('STÜRMER')) {
    return 'fwd';
  }

  // Default to midfielder for unknown
  return 'mid';
};

export const PositionBadge: React.FC<PositionBadgeProps> = ({
  position,
  variant = 'primary',
  className = ''
}) => {
  if (!position) return null;

  const abbrev = abbreviatePosition(position);
  const posType = getPositionType(position);

  // Build class names
  const baseClass = 'table__position-badge';
  const colorClass = variant === 'primary'
    ? `table__position-badge--${posType}`
    : 'table__position-badge--secondary';

  return (
    <span className={`${baseClass} ${colorClass} ${className}`}>
      {abbrev}
    </span>
  );
};

export default PositionBadge;
