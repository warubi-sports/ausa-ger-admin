/**
 * InfoTooltip - FM-Style Information Tooltip
 *
 * Premium hover tooltip with pink accent styling.
 * Uses info__* CSS classes for consistent FM design.
 */

import React from 'react';
import { Info } from 'lucide-react';

interface InfoTooltipProps {
    text: string;
    title?: string;
    side?: 'top' | 'bottom';
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({
    text,
    title,
    side = 'top',
}) => {
    const positionClass = side === 'top' ? 'info__tooltip--top' : 'info__tooltip--bottom';

    return (
        <div className="info__container">
            {/* Trigger Icon */}
            <div className="info__trigger">
                <Info strokeWidth={2.5} />
            </div>

            {/* Tooltip Popup */}
            <div className={`info__tooltip ${positionClass}`}>
                {title && <div className="info__title">{title}</div>}
                <div className="info__text">{text}</div>
                <div className="info__arrow" />
            </div>
        </div>
    );
};
