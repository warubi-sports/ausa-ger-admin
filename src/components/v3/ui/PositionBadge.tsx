/**
 * PositionBadge - FM-style color-coded position indicator
 * Colors based on position type: GK, DEF, MID, FWD
 */

import React from 'react';

interface PositionBadgeProps {
  position: string;
  variant?: 'primary' | 'secondary';
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

// Map positions to their type for coloring
const getPositionType = (pos: string): 'gk' | 'def' | 'mid' | 'fwd' | 'wing' => {
  const normalized = pos?.toUpperCase()?.trim() || '';

  // Goalkeeper
  if (['GK', 'GOALKEEPER', 'TW', 'TORWART'].includes(normalized)) return 'gk';

  // Defenders
  if (['CB', 'LB', 'RB', 'SW', 'LWB', 'RWB', 'DEF', 'DEFENDER',
       'CENTER BACK', 'LEFT BACK', 'RIGHT BACK', 'SWEEPER',
       'IV', 'LV', 'RV', 'INNENVERTEIDIGER', 'VERTEIDIGER'].includes(normalized)) return 'def';

  // Midfielders
  if (['CM', 'CDM', 'CAM', 'DM', 'AM', 'MID', 'MIDFIELDER',
       'CENTRAL MIDFIELDER', 'DEFENSIVE MIDFIELDER', 'ATTACKING MIDFIELDER',
       'ZM', 'ZDM', 'ZOM', 'MITTELFELD'].includes(normalized)) return 'mid';

  // Wingers
  if (['LW', 'RW', 'LM', 'RM', 'WINGER', 'LEFT WINGER', 'RIGHT WINGER',
       'LEFT MID', 'RIGHT MID', 'FLÜGEL', 'LA', 'RA'].includes(normalized)) return 'wing';

  // Forwards
  if (['ST', 'CF', 'SS', 'FW', 'STRIKER', 'FORWARD', 'CENTER FORWARD',
       'STÜRMER', 'MITTELSTÜRMER', 'MS'].includes(normalized)) return 'fwd';

  // Default to midfielder for unknown
  return 'mid';
};

const positionColors: Record<string, { bg: string; text: string; border: string }> = {
  gk: {
    bg: 'rgba(255, 202, 40, 0.15)',
    text: 'var(--fm-pos-gk)',
    border: 'rgba(255, 202, 40, 0.3)'
  },
  def: {
    bg: 'rgba(33, 150, 243, 0.15)',
    text: 'var(--fm-pos-def)',
    border: 'rgba(33, 150, 243, 0.3)'
  },
  mid: {
    bg: 'rgba(76, 175, 80, 0.15)',
    text: 'var(--fm-pos-mid)',
    border: 'rgba(76, 175, 80, 0.3)'
  },
  fwd: {
    bg: 'rgba(255, 152, 0, 0.15)',
    text: 'var(--fm-pos-fwd)',
    border: 'rgba(255, 152, 0, 0.3)'
  },
  wing: {
    bg: 'rgba(156, 39, 176, 0.15)',
    text: 'var(--fm-pos-wing)',
    border: 'rgba(156, 39, 176, 0.3)'
  }
};

export const PositionBadge: React.FC<PositionBadgeProps> = ({
  position,
  variant = 'primary',
  size = 'sm',
  className = ''
}) => {
  if (!position) return null;

  const posType = getPositionType(position);
  const colors = positionColors[posType];

  const sizeClasses = {
    xs: 'px-1.5 py-0.5 text-[9px]',
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-1 text-xs'
  };

  // Secondary variant is more subtle
  const variantStyles = variant === 'secondary'
    ? {
        backgroundColor: 'rgba(255,255,255,0.05)',
        color: 'var(--fm-text-secondary)',
        borderColor: 'rgba(255,255,255,0.1)'
      }
    : {
        backgroundColor: colors.bg,
        color: colors.text,
        borderColor: colors.border
      };

  return (
    <span
      className={`
        inline-flex items-center justify-center
        ${sizeClasses[size]}
        font-bold uppercase tracking-wider
        rounded border
        transition-all duration-150
        ${className}
      `}
      style={variantStyles}
    >
      {position}
    </span>
  );
};

export default PositionBadge;
