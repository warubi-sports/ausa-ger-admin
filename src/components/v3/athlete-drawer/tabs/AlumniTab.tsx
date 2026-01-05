/**
 * AlumniTab - Alumni tracking for placed athletes
 *
 * Uses drawer__* CSS classes for consistent spacing.
 * Shows college career stats and placement details.
 */

import React from 'react';
import { Trophy } from 'lucide-react';
import { Athlete } from '../../types';

export interface AlumniTabProps {
    formData: Athlete;
}

export const AlumniTab: React.FC<AlumniTabProps> = ({ formData }) => {
    return (
        <div className="drawer__tab-content">
            {/* Alumni Banner */}
            <div className="drawer__banner drawer__banner--amber">
                <div className="drawer__banner-icon drawer__banner-icon--amber">
                    <Trophy size={24} />
                </div>
                <div className="drawer__banner-content">
                    <h3>Alumni Tracking</h3>
                    <p>
                        {formData.firstName} is currently playing for{' '}
                        <strong style={{ color: 'var(--fm-amber)' }}>
                            {formData.commitment?.university}
                        </strong>.
                    </p>
                </div>
            </div>

            {/* College Career Stats */}
            <section className="drawer__card">
                <div className="drawer__card-header">
                    <h3 className="drawer__section-title">College Career Stats</h3>
                </div>
                <div className="drawer__card-body">
                    {formData.collegeCareer ? (
                        <div className="drawer__stat-grid">
                            <div className="drawer__stat-block">
                                <div className="drawer__stat-label">Freshman Minutes</div>
                                <div className="drawer__stat-value">
                                    {formData.collegeCareer.minutesPlayedFreshman}
                                </div>
                            </div>
                            <div className="drawer__stat-block">
                                <div className="drawer__stat-label">Starts (Freshman)</div>
                                <div className="drawer__stat-value">
                                    {formData.collegeCareer.startsFreshman}
                                </div>
                            </div>
                            {formData.collegeCareer.accolades?.length > 0 && (
                                <div className="drawer__stat-block drawer__stat-block--wide">
                                    <div className="drawer__stat-label">Accolades</div>
                                    <div className="drawer__accolades-row">
                                        {formData.collegeCareer.accolades.map((acc: string) => (
                                            <span key={acc} className="drawer__accolade-badge">
                                                {acc}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="drawer__empty-state">
                            <p>No college career data logged yet.</p>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};
