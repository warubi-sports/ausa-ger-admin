
import React, { useState } from 'react';
import { Athlete } from './types';
import { Trophy, Award, Calendar, DollarSign, CheckCircle, ArrowRight } from 'lucide-react';

interface PlacementModalProps {
    isOpen: boolean;
    athlete: Athlete | null;
    onClose: () => void;
    onConfirm: (data: { university: string; division: string; year: number; scholarshipAmount: number; moveToHistoric: boolean }) => void;
}

export const PlacementModal: React.FC<PlacementModalProps> = ({ isOpen, athlete, onClose, onConfirm }) => {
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
            moveToHistoric
        });
    };

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[90] flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                
                {/* Header */}
                <div className="bg-gradient-to-r from-yellow-600 to-amber-600 p-6 text-white text-center relative overflow-hidden">
                    <Trophy className="absolute -top-6 -right-6 text-white/20 w-32 h-32 rotate-12" />
                    <Trophy className="w-12 h-12 mx-auto mb-3 text-white drop-shadow-md" />
                    <h2 className="text-2xl font-bold">Placement Success!</h2>
                    <p className="text-amber-100 text-sm mt-1">Confirm details for {athlete.firstName}'s commitment.</p>
                </div>

                <div className="p-6 space-y-6">
                    
                    {/* Form */}
                    <div className="space-y-4">
                        <div>
                            <label className="text-xs text-slate-400 mb-1 block flex items-center gap-1.5">
                                <Award size={14} /> University / College
                            </label>
                            <input 
                                type="text" 
                                autoFocus
                                value={university}
                                onChange={(e) => setUniversity(e.target.value)}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-amber-500 outline-none font-bold"
                                placeholder="e.g. UNC Chapel Hill"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Division</label>
                                <select 
                                    value={division} 
                                    onChange={(e) => setDivision(e.target.value)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-amber-500 outline-none"
                                >
                                    <option value="NCAA D1">NCAA D1</option>
                                    <option value="NCAA D2">NCAA D2</option>
                                    <option value="NCAA D3">NCAA D3</option>
                                    <option value="NAIA">NAIA</option>
                                    <option value="NJCAA">NJCAA</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-xs text-slate-400 mb-1 block flex items-center gap-1.5">
                                    <Calendar size={14} /> Start Year
                                </label>
                                <input 
                                    type="number" 
                                    value={year}
                                    onChange={(e) => setYear(Number(e.target.value))}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-amber-500 outline-none"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-xs text-slate-400 mb-1 block flex items-center gap-1.5">
                                <DollarSign size={14} /> Scholarship Package (Annual)
                            </label>
                            <input 
                                type="number" 
                                value={scholarshipAmount}
                                onChange={(e) => setScholarshipAmount(Number(e.target.value))}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-amber-500 outline-none font-mono text-emerald-400"
                                placeholder="0"
                            />
                        </div>
                    </div>

                    {/* Archive Logic */}
                    <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-800 flex items-start gap-3 cursor-pointer" onClick={() => setMoveToHistoric(!moveToHistoric)}>
                        <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors ${moveToHistoric ? 'bg-amber-500 border-amber-500' : 'border-slate-600'}`}>
                            {moveToHistoric && <CheckCircle size={14} className="text-white" />}
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-slate-200">Graduate to "Historic" Cohort</h4>
                            <p className="text-xs text-slate-500 mt-1">
                                Removes athlete from the active recruiting pipeline and moves them to the Alumni database.
                            </p>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-2">
                        <button onClick={onClose} className="flex-1 px-4 py-2 text-slate-400 hover:text-white transition-all hover:bg-slate-800 rounded-lg">Cancel</button>
                        <button
                            onClick={handleConfirm}
                            disabled={!university}
                            className="flex-1 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-amber-900/20 flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 active:scale-[0.98]"
                        >
                            Confirm Placement <ArrowRight size={16} />
                        </button>
                    </div>

                </div>
            </div>
        </div>
    );
};
