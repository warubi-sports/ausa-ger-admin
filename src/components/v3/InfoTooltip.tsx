/**
 * InfoTooltip - Premium FM-Style Information Tooltip
 *
 * World-class hover tooltip with glassmorphism and pink accent glow.
 * Features smooth animations, clear typography, and mobile-friendly sizing.
 */

import React, { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

interface InfoTooltipProps {
    text: string;
    title?: string;
    side?: 'top' | 'bottom' | 'left' | 'right';
    size?: 'sm' | 'md' | 'lg';
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({
    text,
    title,
    side = 'top',
    size = 'sm',
}) => {
    const [isOpen, setIsOpen] = useState(false);

    const sizeClasses = {
        sm: 'info-tooltip__trigger--sm',
        md: 'info-tooltip__trigger--md',
        lg: 'info-tooltip__trigger--lg',
    };

    const positionClasses = {
        top: 'info-tooltip__popup--top',
        bottom: 'info-tooltip__popup--bottom',
        left: 'info-tooltip__popup--left',
        right: 'info-tooltip__popup--right',
    };

    return (
        <div
            className="info-tooltip"
            onMouseEnter={() => setIsOpen(true)}
            onMouseLeave={() => setIsOpen(false)}
        >
            {/* Trigger Button */}
            <button
                type="button"
                className={`info-tooltip__trigger ${sizeClasses[size]}`}
                onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen(!isOpen);
                }}
                aria-label="More information"
            >
                <HelpCircle strokeWidth={2} />
            </button>

            {/* Popup */}
            <div className={`info-tooltip__popup ${positionClasses[side]} ${isOpen ? 'info-tooltip__popup--visible' : ''}`}>
                {/* Close button for mobile */}
                <button
                    type="button"
                    className="info-tooltip__close"
                    onClick={(e) => {
                        e.stopPropagation();
                        setIsOpen(false);
                    }}
                >
                    <X size={14} />
                </button>

                {/* Content */}
                <div className="info-tooltip__content">
                    {title && (
                        <div className="info-tooltip__title">{title}</div>
                    )}
                    <div className="info-tooltip__text">{text}</div>
                </div>

                {/* Decorative elements */}
                <div className="info-tooltip__glow" />
                <div className="info-tooltip__arrow" />
            </div>
        </div>
    );
};
