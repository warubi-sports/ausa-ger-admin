
import React, { useState } from 'react';
import { X, ArrowRight, Database, CheckCircle, FileSpreadsheet } from 'lucide-react';
import { ImportedRow, parsePasteData, guessColumnMapping, cleanValue } from './utils/importHelpers';
import { Athlete } from './types';

interface DataImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    onImport: (athletes: Athlete[]) => void;
}

const APP_FIELDS = [
    { id: 'firstName', label: 'First Name' },
    { id: 'lastName', label: 'Last Name' },
    { id: 'fullName', label: 'Full Name' },
    { id: 'email', label: 'Email' },
    { id: 'sport', label: 'Sport' },
    { id: 'position', label: 'Position' },
    { id: 'status', label: 'Status' },
    { id: 'cohort', label: 'Cohort (Year)' },
    { id: 'dob', label: 'Date of Birth' },
    { id: 'citizenship', label: 'Citizenship' },
    { id: 'height', label: 'Height' },
    { id: 'weight', label: 'Weight' },
    { id: 'gpa', label: 'GPA' },
    { id: 'sat', label: 'SAT' },
    { id: 'budget', label: 'Budget' },
    { id: 'highlightVideo', label: 'Highlight URL' },
];

export const DataImportModal: React.FC<DataImportModalProps> = ({ isOpen, onClose, onImport }) => {
    const [step, setStep] = useState<'paste' | 'map' | 'preview'>('paste');
    const [rawText, setRawText] = useState('');
    const [parsedData, setParsedData] = useState<ImportedRow[]>([]);
    const [headers, setHeaders] = useState<string[]>([]);
    const [columnMap, setColumnMap] = useState<Record<string, string>>({});
    const [targetCohort, setTargetCohort] = useState<string>('Auto');

    const handleParse = () => {
        if (!rawText.trim()) return;
        const data = parsePasteData(rawText);
        if (data.length === 0) {
            alert("Could not parse data. Ensure it is copied from a spreadsheet.");
            return;
        }

        const detectedHeaders = Object.keys(data[0]);
        setHeaders(detectedHeaders);
        setParsedData(data);
        setColumnMap(guessColumnMapping(detectedHeaders));
        setStep('map');
    };

    const handleImportExecution = () => {
        const newAthletes: Athlete[] = parsedData.map((row, idx) => {
            const getVal = (fieldId: string) => {
                const header = Object.keys(columnMap).find(key => columnMap[key] === fieldId);
                if (!header) return null;
                return cleanValue(fieldId, row[header]);
            };

            const fName = getVal('firstName') || '';
            const lName = getVal('lastName') || '';
            const fullName = getVal('fullName') || (fName && lName ? `${fName} ${lName}` : `Athlete ${idx}`);

            let cohortVal = targetCohort;
            if (targetCohort === 'Auto') {
                const csvCohort = getVal('cohort');
                cohortVal = csvCohort ? csvCohort.toString() : '2026';
            }

            return {
                id: Math.random().toString(36).substr(2, 9),
                athleteId: `IMP-${Math.floor(Math.random() * 10000)}`,
                fullName,
                firstName: fName || fullName.split(' ')[0],
                lastName: lName || fullName.split(' ').slice(1).join(' '),
                email: getVal('email') || '',
                sport: getVal('sport') || 'Soccer',
                position: { primary: getVal('position') || 'Unknown' },
                status: getVal('status') || 'Building Profile',
                cohort: cohortVal as any,
                dob: getVal('dob') || '',
                citizenship: getVal('citizenship') || '',
                heightCm: getVal('height') || 0,
                weightKg: getVal('weight') || 0,
                academic: {
                    gpa: getVal('gpa') || 0,
                    sat: getVal('sat') || 0,
                },
                budget: {
                    min: getVal('budget') || 0,
                    max: 0,
                    selfReported: getVal('budget') || 0,
                    currency: 'USD'
                },
                links: {
                    highlightVideo: getVal('highlightVideo') || ''
                },
                scores: { athletic: 5, academic: 5, eyeTest: 5, notes: 'Imported' },
                photoUrl: `https://ui-avatars.com/api/?name=${fullName.replace(' ', '+')}&background=random`,
                phone: '',
                countryResidence: '',
                address: { street: '', city: '', state: '' },
                strongFoot: 'Right',
                gender: 'Male',
                placement: { season: '', earliest: '', latest: '', year: new Date().getFullYear() },
                predictions: { d1: 'Medium', d2: 'Medium', d3: 'Medium', naia: 'Medium', njcaa: 'Medium' },
                history: [],
                ai: { quickSummary: 'Imported Profile', strengths: [], gaps: [] },
                staff: {},
                tasks: [],
                eligibility: { status: 'Yellow', notes: 'Review Imported Data' }
            } as Athlete;
        });

        onImport(newAthletes);
        onClose();
        setStep('paste');
        setRawText('');
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[80] flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-900">
                    <div>
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            <Database className="text-emerald-500" size={20} />
                            Import Data Wizard
                        </h2>
                        <div className="text-xs text-slate-400 mt-1">Step {step === 'paste' ? 1 : step === 'map' ? 2 : 3} of 3</div>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={24} /></button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-slate-950/50">
                    {step === 'paste' && (
                        <div className="space-y-4">
                             <div className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-lg flex gap-3">
                                <FileSpreadsheet className="text-indigo-400 shrink-0" size={24} />
                                <div>
                                    <h3 className="text-sm font-bold text-indigo-300">How to use</h3>
                                    <p className="text-xs text-slate-400 mt-1">
                                        Open your Google Sheet or Excel file. Select the rows you want to import (including headers), copy them (Ctrl+C), and paste them below.
                                    </p>
                                </div>
                             </div>
                             <textarea 
                                className="w-full h-64 bg-slate-800 border border-slate-700 rounded-lg p-4 text-xs font-mono text-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                placeholder={`Name\tPosition\tGrad Year\tGPA\nJohn Doe\tStriker\t2026\t3.5...`}
                                value={rawText}
                                onChange={(e) => setRawText(e.target.value)}
                             />
                             <div className="flex justify-end">
                                 <button onClick={handleParse} disabled={!rawText.trim()} className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-6 py-2.5 rounded-lg font-bold flex items-center gap-2 transition-all">
                                     Next: Map Columns <ArrowRight size={16} />
                                 </button>
                             </div>
                        </div>
                    )}

                    {step === 'map' && (
                        <div className="space-y-6">
                            <div className="flex justify-between items-center">
                                <h3 className="text-white font-bold">Map Your Columns</h3>
                                <div className="flex items-center gap-2">
                                    <label className="text-xs text-slate-400">Target Cohort:</label>
                                    <select className="bg-slate-800 border border-slate-700 text-white text-xs rounded px-2 py-1" value={targetCohort} onChange={(e) => setTargetCohort(e.target.value)}>
                                        <option value="Auto">Auto-Detect from CSV</option>
                                        <option value="2026">Force 2026</option>
                                        <option value="2025">Force 2025</option>
                                        <option value="Historic">Force Historic</option>
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                {headers.map(header => (
                                    <div key={header} className="bg-slate-800 p-3 rounded-lg border border-slate-700 flex items-center justify-between">
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <div className="w-6 h-6 rounded-full bg-slate-700 flex items-center justify-center text-xs font-mono text-slate-400 shrink-0">{header.charAt(0).toUpperCase()}</div>
                                            <span className="text-sm text-white truncate" title={header}>{header}</span>
                                        </div>
                                        <ArrowRight size={14} className="text-slate-500 mx-2" />
                                        <select 
                                            className="bg-slate-900 border border-slate-600 text-indigo-300 text-xs rounded px-2 py-1.5 w-40 focus:border-indigo-500 outline-none"
                                            value={columnMap[header] || ''}
                                            onChange={(e) => setColumnMap(prev => ({ ...prev, [header]: e.target.value }))}
                                        >
                                            <option value="">Do Not Import</option>
                                            {APP_FIELDS.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
                                        </select>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-between pt-4 border-t border-slate-800">
                                <button onClick={() => setStep('paste')} className="text-slate-400 hover:text-white text-sm">Back</button>
                                <button onClick={() => setStep('preview')} className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2.5 rounded-lg font-bold flex items-center gap-2">Preview Import <ArrowRight size={16} /></button>
                            </div>
                        </div>
                    )}

                    {step === 'preview' && (
                        <div className="space-y-6">
                            <div className="text-center py-6">
                                <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-4"><Database size={32} /></div>
                                <h3 className="text-xl font-bold text-white">Ready to Import</h3>
                                <p className="text-slate-400 mt-2">We are ready to create <strong className="text-white">{parsedData.length}</strong> new athlete profiles.</p>
                            </div>
                            <div className="flex justify-between pt-4">
                                <button onClick={() => setStep('map')} className="text-slate-400 hover:text-white text-sm">Back</button>
                                <button onClick={handleImportExecution} className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 rounded-lg font-bold flex items-center gap-2 shadow-lg shadow-emerald-900/20"><CheckCircle size={18} /> Confirm Import</button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
