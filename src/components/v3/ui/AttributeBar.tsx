/**
 * AttributeBar - FM-style horizontal attribute bar
 * Shows value as filled bar with number overlay (like FM's 1-20 attributes)
 */

import React from 'react';

interface AttributeBarProps {
  label?: string;
  value: number;           // 0-10 scale
  maxValue?: number;       // Default: 10
  size?: 'sm' | 'md' | 'lg';
  color?: 'auto' | 'cyan' | 'green' | 'yellow' | 'red' | 'pink';
  showLabel?: boolean;
  className?: string;
}

const getAutoColor = (value: number, max: number): string => {
  const pct = (value / max) * 100;
  if (pct >= 80) return 'var(--fm-score-high)';   // Cyan
  if (pct >= 60) return 'var(--fm-score-good)';   // Green
  if (pct >= 40) return 'var(--fm-score-mid)';    // Yellow
  return 'var(--fm-score-low)';                    // Red
};

const colorMap: Record<string, string> = {
  cyan: 'var(--fm-cyan)',
  green: 'var(--fm-score-good)',
  yellow: 'var(--fm-score-mid)',
  red: 'var(--fm-score-low)',
  pink: 'var(--fm-pink)'
};

export const AttributeBar: React.FC<AttributeBarProps> = ({
  label,
  value,
  maxValue = 10,
  size = 'md',
  color = 'auto',
  showLabel = true,
  className = ''
}) => {
  const percentage = Math.min((value / maxValue) * 100, 100);
  const barColor = color === 'auto' ? getAutoColor(value, maxValue) : colorMap[color];

  const sizeConfig = {
    sm: {
      height: 'h-1.5',
      text: 'text-[10px]',
      value: 'text-xs',
      padding: 'py-1'
    },
    md: {
      height: 'h-2',
      text: 'text-xs',
      value: 'text-sm',
      padding: 'py-1.5'
    },
    lg: {
      height: 'h-2.5',
      text: 'text-sm',
      value: 'text-base',
      padding: 'py-2'
    }
  };

  const config = sizeConfig[size];

  return (
    <div className={`w-full ${config.padding} ${className}`}>
      <div className="flex items-center justify-between gap-3">
        {showLabel && label && (
          <span className={`${config.text} text-[var(--fm-text-secondary)] font-medium min-w-[60px]`}>
            {label}
          </span>
        )}

        {/* Bar container */}
        <div className="flex-1 flex items-center gap-2">
          <div
            className={`flex-1 ${config.height} bg-[var(--fm-bg-tertiary)] rounded-full overflow-hidden`}
          >
            <div
              className={`${config.height} rounded-full transition-all duration-300 ease-out relative`}
              style={{
                width: `${percentage}%`,
                backgroundColor: barColor
              }}
            >
              {/* Shimmer effect */}
              <div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                style={{ transform: 'skewX(-20deg)' }}
              />
            </div>
          </div>

          {/* Value */}
          <span
            className={`${config.value} font-mono font-bold tabular-nums min-w-[28px] text-right`}
            style={{ color: barColor }}
          >
            {value.toFixed(1)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default AttributeBar;
