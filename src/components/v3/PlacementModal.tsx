/**
 * PlacementModal - FM-Style Celebratory Placement Success Modal
 *
 * Premium modal for confirming athlete placement details.
 * Uses placement__* CSS classes for gold/amber celebration theme.
 */

import React, { useState } from 'react';
import { Athlete } from './types';
import { Trophy, Award, Calendar, DollarSign, Check, ArrowRight } from 'lucide-react';

interface PlacementModalProps {
    isOpen: boolean;
    athlete: Athlete | null;
    onClose: () => void;
    onConfirm: (data: {
        university: string;
        division: string;
        year: number;
        scholarshipAmount: number;
        moveToHistoric: boolean;
    }) => void;
}

export const PlacementModal: React.FC<PlacementModalProps> = ({
    isOpen,
    athlete,
    onClose,
    onConfirm,
}) => {
    const [university, setUniversity] = useState('');
    const [division, setDivision] = useState('NCAA D1');
    const [year, setYear] = useState(new Date().getFullYear());
    const [scholarshipAmount, setScholarshipAmount] = useState<number>(0);
    const [moveToHistoric, setMoveToHistoric] = useState(true);

    if (!isOpen || !athlete) return null;

    const handleConfirm = () => {
        onConfirm({
            university,
            division,
            year,
            scholarshipAmount,
            moveToHistoric,
        });
    };

    return (
        <div className="placement__backdrop">
            <div className="placement__modal">
                {/* Celebratory Header */}
                <div className="placement__header">
                    <div className="placement__trophy">
                        <Trophy size={28} />
                    </div>
                    <h2 className="placement__title">Placement Success!</h2>
                    <p className="placement__subtitle">
                        Confirm details for {athlete.firstName}'s commitment
                    </p>
                </div>

                {/* Form Body */}
                <div className="placement__body">
                    {/* University Input */}
                    <div className="placement__group">
                        <label className="placement__label">
                            <Award size={14} />
                            University / College
                        </label>
                        <input
                            type="text"
                            autoFocus
                            value={university}
                            onChange={(e) => setUniversity(e.target.value)}
                            className="placement__input placement__input--highlight"
                            placeholder="e.g. UNC Chapel Hill"
                        />
                    </div>

                    {/* Division & Year Row */}
                    <div className="placement__row">
                        <div className="placement__group">
                            <label className="placement__label">Division</label>
                            <select
                                value={division}
                                onChange={(e) => setDivision(e.target.value)}
                                className="placement__select"
                            >
                                <option value="NCAA D1">NCAA D1</option>
                                <option value="NCAA D2">NCAA D2</option>
                                <option value="NCAA D3">NCAA D3</option>
                                <option value="NAIA">NAIA</option>
                                <option value="NJCAA">NJCAA</option>
                            </select>
                        </div>
                        <div className="placement__group">
                            <label className="placement__label">
                                <Calendar size={14} />
                                Start Year
                            </label>
                            <input
                                type="number"
                                value={year}
                                onChange={(e) => setYear(Number(e.target.value))}
                                className="placement__input"
                            />
                        </div>
                    </div>

                    {/* Scholarship Amount */}
                    <div className="placement__group">
                        <label className="placement__label">
                            <DollarSign size={14} />
                            Scholarship Package (Annual)
                        </label>
                        <input
                            type="number"
                            value={scholarshipAmount}
                            onChange={(e) => setScholarshipAmount(Number(e.target.value))}
                            className="placement__input placement__input--money"
                            placeholder="0"
                        />
                    </div>

                    {/* Move to Historic Checkbox Card */}
                    <div
                        className={`placement__checkbox-card ${moveToHistoric ? 'placement__checkbox-card--active' : ''}`}
                        onClick={() => setMoveToHistoric(!moveToHistoric)}
                    >
                        <div className={`placement__checkbox ${moveToHistoric ? 'placement__checkbox--checked' : ''}`}>
                            {moveToHistoric && <Check size={14} strokeWidth={3} />}
                        </div>
                        <div className="placement__checkbox-text">
                            <h4>Graduate to "Historic" Cohort</h4>
                            <p>
                                Removes athlete from the active recruiting pipeline and moves them
                                to the Alumni database.
                            </p>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="placement__actions">
                        <button onClick={onClose} className="placement__btn">
                            Cancel
                        </button>
                        <button
                            onClick={handleConfirm}
                            disabled={!university}
                            className="placement__btn placement__btn--confirm"
                        >
                            Confirm Placement
                            <ArrowRight size={16} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
