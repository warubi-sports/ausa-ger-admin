
import React, { useState } from 'react';
import { X, Sparkles, User, Trophy, GraduationCap, Check, Plus, AlertCircle, Loader2, Link } from 'lucide-react';
import { Athlete, Cohort } from './types';
import { parseAthleteFromText } from './geminiService';

interface AddAthleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (athlete: Athlete) => void;
}

const DEFAULT_ATHLETE: Partial<Athlete> = {
    status: 'Building Profile',
    cohort: '2026',
    sport: 'Soccer',
    gender: 'Male',
    eligibility: { status: 'Green', notes: 'New entry' },
    scores: { athletic: 5.0, academic: 5.0, eyeTest: 5.0, notes: 'Initial Entry' },
    budget: { min: 0, max: 20000, selfReported: 0, currency: 'USD' },
    academic: { gpa: 0, sat: 0 },
    position: { primary: '' },
    address: { street: '', city: '', state: '' },
    staff: {},
    tasks: [],
    history: [],
    predictions: { d1: 'Medium', d2: 'High', d3: 'Medium', naia: 'High', njcaa: 'Low' },
    links: { pipedrive: '', profile: '' },
    ai: { quickSummary: '', strengths: [], gaps: [] }
};

export const AddAthleteModal: React.FC<AddAthleteModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [step, setStep] = useState<'magic' | 'form'>('form');
  const [magicText, setMagicText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [formData, setFormData] = useState<Partial<Athlete>>(DEFAULT_ATHLETE);

  if (!isOpen) return null;

  const handleMagicFill = async () => {
      if (!magicText) return;
      setIsProcessing(true);
      try {
          const extracted = await parseAthleteFromText(magicText);
          setFormData(prev => ({
              ...prev,
              ...extracted,
              academic: { ...prev.academic, ...extracted.academic },
              position: { ...prev.position, ...extracted.position },
              budget: { ...prev.budget, ...extracted.budget },
              links: { ...prev.links, ...extracted.links }
          }));
          setStep('form');
      } catch (e) {
          console.error("Failed to parse", e);
      } finally {
          setIsProcessing(false);
      }
  };

  const handleSave = () => {
      if (!formData.firstName || !formData.lastName) {
          alert("Name is required");
          return;
      }

      const newAthlete: Athlete = {
          ...DEFAULT_ATHLETE,
          ...formData,
          id: Math.random().toString(36).substr(2, 9),
          athleteId: `NEW-${Math.floor(Math.random() * 1000)}`,
          fullName: `${formData.firstName} ${formData.lastName}`,
          photoUrl: `https://ui-avatars.com/api/?name=${formData.firstName}+${formData.lastName}&background=random`,
          created_at: new Date().toISOString()
      } as Athlete;

      onAdd(newAthlete);
      onClose();
  };

  const handleChange = (field: string, value: any, nested?: string) => {
      if (nested) {
          setFormData(prev => ({
              ...prev,
              [field]: { ...(prev as any)[field], [nested]: value }
          }));
      } else {
          setFormData(prev => ({ ...prev, [field]: value }));
      }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[80] flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-900">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                    <Plus size={20} className="text-white"/>
                </div>
                Add New Athlete
            </h2>
            <button onClick={onClose} className="text-slate-400 hover:text-white p-2 rounded-full hover:bg-slate-800 transition-colors">
                <X size={24} />
            </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-950/50">
            
            {/* Magic Section */}
            <div className="p-6 bg-gradient-to-b from-indigo-900/20 to-transparent border-b border-slate-800/50">
                <div className="flex items-start gap-4">
                    <div className="p-3 bg-indigo-500/20 rounded-xl border border-indigo-500/30">
                        <Sparkles className="text-indigo-400" size={24} />
                    </div>
                    <div className="flex-1">
                        <h3 className="text-white font-bold mb-1">Magic Auto-Fill</h3>
                        <p className="text-slate-400 text-sm mb-3">
                            Paste a bio, email summary, Transfermarkt text, or a message from a coach. 
                            Our AI will extract details and links automatically.
                        </p>
                        <div className="relative">
                            <textarea 
                                className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none min-h-[80px]"
                                placeholder="e.g. 'John Doe is a 6'2 Center Back. Profile: athletesusa.org/user/john-doe | Pipedrive: pipedrive.com/deal/123'"
                                value={magicText}
                                onChange={(e) => setMagicText(e.target.value)}
                            />
                            {magicText && (
                                <button 
                                    onClick={handleMagicFill}
                                    disabled={isProcessing}
                                    className="absolute bottom-3 right-3 bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-md text-xs font-bold shadow-lg flex items-center gap-2 transition-all"
                                >
                                    {isProcessing ? <Loader2 className="animate-spin" size={14}/> : <Sparkles size={14}/>}
                                    {isProcessing ? 'Analyzing...' : 'Auto-Fill Form'}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Form Grid */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* Identity */}
                <section className="space-y-4">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-4">
                        <User size={14}/> Core Identity
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs text-slate-400 mb-1 block">First Name *</label>
                            <input type="text" value={formData.firstName || ''} onChange={(e) => handleChange('firstName', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none" placeholder="First Name"/>
                        </div>
                        <div>
                            <label className="text-xs text-slate-400 mb-1 block">Last Name *</label>
                            <input type="text" value={formData.lastName || ''} onChange={(e) => handleChange('lastName', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none" placeholder="Last Name"/>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs text-slate-400 mb-1 block">Date of Birth</label>
                            <input type="date" value={formData.dob || ''} onChange={(e) => handleChange('dob', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none"/>
                        </div>
                        <div>
                            <label className="text-xs text-slate-400 mb-1 block">Gender</label>
                            <select value={formData.gender} onChange={(e) => handleChange('gender', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none">
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label className="text-xs text-slate-400 mb-1 block">Citizenship</label>
                        <input type="text" value={formData.citizenship || ''} onChange={(e) => handleChange('citizenship', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none" placeholder="e.g. Germany"/>
                    </div>
                </section>

                {/* Athletic */}
                <section className="space-y-4">
                     <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-4">
                        <Trophy size={14}/> Athletic Profile
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs text-slate-400 mb-1 block">Sport</label>
                            <select value={formData.sport} onChange={(e) => handleChange('sport', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none">
                                <option value="Soccer">Soccer</option>
                                <option value="Golf">Golf</option>
                                <option value="Tennis">Tennis</option>
                                <option value="Track & Field">Track & Field</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-slate-400 mb-1 block">Position</label>
                            <input type="text" value={formData.position?.primary || ''} onChange={(e) => handleChange('position', e.target.value, 'primary')} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none" placeholder="e.g. Striker"/>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label className="text-xs text-slate-400 mb-1 block">Height (cm)</label>
                            <input type="number" value={formData.heightCm || ''} onChange={(e) => handleChange('heightCm', Number(e.target.value))} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none" placeholder="180"/>
                        </div>
                        <div>
                            <label className="text-xs text-slate-400 mb-1 block">Weight (kg)</label>
                            <input type="number" value={formData.weightKg || ''} onChange={(e) => handleChange('weightKg', Number(e.target.value))} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none" placeholder="75"/>
                        </div>
                    </div>
                </section>

                {/* Academic */}
                <section className="space-y-4">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-4">
                        <GraduationCap size={14}/> Academic & Admin
                    </h4>
                    <div className="grid grid-cols-3 gap-4">
                         <div>
                            <label className="text-xs text-slate-400 mb-1 block">GPA</label>
                            <input type="number" step="0.01" value={formData.academic?.gpa || ''} onChange={(e) => handleChange('academic', Number(e.target.value), 'gpa')} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none" placeholder="3.0"/>
                        </div>
                        <div>
                            <label className="text-xs text-slate-400 mb-1 block">SAT</label>
                            <input type="number" value={formData.academic?.sat || ''} onChange={(e) => handleChange('academic', Number(e.target.value), 'sat')} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none" placeholder="1200"/>
                        </div>
                        <div>
                            <label className="text-xs text-slate-400 mb-1 block">Cohort</label>
                            <select value={formData.cohort} onChange={(e) => handleChange('cohort', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none">
                                <option value="2026">2026</option>
                                <option value="2025">2025</option>
                                <option value="Historic">Historic</option>
                            </select>
                        </div>
                    </div>
                    <div>
                         <label className="text-xs text-slate-400 mb-1 block">Internal Status</label>
                         <select value={formData.status} onChange={(e) => handleChange('status', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none">
                                <option value="Building Profile">Building Profile</option>
                                <option value="Ready to Promote">Ready to Promote</option>
                                <option value="Indecisive">Indecisive</option>
                         </select>
                    </div>
                </section>

                {/* Contact */}
                <section className="space-y-4">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-4">
                        <AlertCircle size={14}/> Contact
                    </h4>
                    <div>
                        <label className="text-xs text-slate-400 mb-1 block">Email</label>
                        <input type="email" value={formData.email || ''} onChange={(e) => handleChange('email', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none" placeholder="athlete@example.com"/>
                    </div>
                    <div>
                        <label className="text-xs text-slate-400 mb-1 block">Phone</label>
                        <input type="text" value={formData.phone || ''} onChange={(e) => handleChange('phone', e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none" placeholder="+49 ..."/>
                    </div>
                </section>

                {/* External Links - Full Width */}
                <section className="space-y-4 md:col-span-2 pt-2 border-t border-slate-800">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-4">
                        <Link size={14}/> External Profiles
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs text-slate-400 mb-1 block">Pipedrive URL</label>
                            <input 
                                type="text" 
                                value={formData.links?.pipedrive || ''} 
                                onChange={(e) => handleChange('links', e.target.value, 'pipedrive')} 
                                className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none" 
                                placeholder="https://company.pipedrive.com/deal/..."
                            />
                        </div>
                        <div>
                            <label className="text-xs text-slate-400 mb-1 block">Athletes USA Profile URL</label>
                            <input 
                                type="text" 
                                value={formData.links?.profile || ''} 
                                onChange={(e) => handleChange('links', e.target.value, 'profile')} 
                                className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white focus:border-indigo-500 outline-none" 
                                placeholder="https://athletesusa.org/user/..."
                            />
                        </div>
                    </div>
                </section>

            </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-800 bg-slate-900 flex justify-between items-center">
            <div className="text-xs text-slate-500">
                All mandatory fields marked with *
            </div>
            <div className="flex gap-3">
                <button onClick={onClose} className="px-4 py-2 text-slate-300 hover:text-white transition-colors">Cancel</button>
                <button 
                    onClick={handleSave}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-2"
                >
                    <Check size={18} /> Create Athlete
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};
