/**
 * ThemeToggle - Dark/Light mode toggle button
 *
 * Shows sun/moon icon with smooth animation.
 * Accessible with keyboard support.
 */

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../lib/theme';

interface ThemeToggleProps {
    className?: string;
    size?: 'sm' | 'md' | 'lg';
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
    className = '',
    size = 'md',
}) => {
    const { theme, toggleTheme } = useTheme();
    const isDark = theme === 'dark';

    const sizes = {
        sm: { button: 32, icon: 14 },
        md: { button: 40, icon: 18 },
        lg: { button: 48, icon: 22 },
    };

    const { button: buttonSize, icon: iconSize } = sizes[size];

    return (
        <button
            onClick={toggleTheme}
            className={`theme-toggle ${className}`}
            style={{
                width: buttonSize,
                height: buttonSize,
            }}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
            <span className="theme-toggle__icon theme-toggle__icon--sun" aria-hidden="true">
                <Sun size={iconSize} />
            </span>
            <span className="theme-toggle__icon theme-toggle__icon--moon" aria-hidden="true">
                <Moon size={iconSize} />
            </span>
        </button>
    );
};
