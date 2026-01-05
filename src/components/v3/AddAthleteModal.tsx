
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
    <div className="layout-modal-backdrop z-[80]">
      <div className="layout-modal w-full max-w-4xl animate-in zoom-in-95 duration-200">

        {/* Header */}
        <div className="layout-modal-header">
            <h2 className="text-xl font-bold text-white layout-row">
                <div className="w-8 h-8 rounded-lg bg-[var(--fm-pink)] flex items-center justify-center">
                    <Plus size={20} className="text-white"/>
                </div>
                Add New Athlete
            </h2>
            <button onClick={onClose} className="text-slate-400 hover:text-white p-2 rounded-full hover:bg-[var(--fm-bg-tertiary)] transition-colors">
                <X size={24} />
            </button>
        </div>

        {/* Content */}
        <div className="layout-modal-body bg-[var(--fm-bg-primary)]/50">

            {/* Magic Section */}
            <div className="layout-card-highlight mb-6">
                <div className="layout-row-lg items-start">
                    <div className="p-3 bg-[var(--fm-pink)]/20 rounded-xl border border-[var(--fm-pink)]/30">
                        <Sparkles className="text-[var(--fm-pink)]" size={24} />
                    </div>
                    <div className="flex-1 layout-stack-sm">
                        <h3 className="text-white font-bold">Magic Auto-Fill</h3>
                        <p className="text-slate-400 text-sm">
                            Paste a bio, email summary, Transfermarkt text, or a message from a coach.
                            Our AI will extract details and links automatically.
                        </p>
                        <div className="relative">
                            <textarea
                                className="layout-input min-h-[80px] resize-none"
                                placeholder="e.g. 'John Doe is a 6'2 Center Back. Profile: athletesusa.org/user/john-doe | Pipedrive: pipedrive.com/deal/123'"
                                value={magicText}
                                onChange={(e) => setMagicText(e.target.value)}
                            />
                            {magicText && (
                                <button
                                    onClick={handleMagicFill}
                                    disabled={isProcessing}
                                    className="absolute bottom-3 right-3 layout-btn bg-[var(--fm-pink)] hover:bg-[var(--fm-pink-hover)] text-white text-xs font-bold layout-row-sm shadow-[0_2px_8px_rgba(233,30,99,0.3)]"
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                {/* Identity */}
                <section className="layout-stack">
                    <h4 className="layout-section-title layout-row-sm">
                        <User size={14}/> Core Identity
                    </h4>
                    <div className="layout-form-row">
                        <div className="layout-form-group">
                            <label className="layout-form-label">First Name *</label>
                            <input type="text" value={formData.firstName || ''} onChange={(e) => handleChange('firstName', e.target.value)} className="layout-input" placeholder="First Name"/>
                        </div>
                        <div className="layout-form-group">
                            <label className="layout-form-label">Last Name *</label>
                            <input type="text" value={formData.lastName || ''} onChange={(e) => handleChange('lastName', e.target.value)} className="layout-input" placeholder="Last Name"/>
                        </div>
                    </div>
                    <div className="layout-form-row">
                        <div className="layout-form-group">
                            <label className="layout-form-label">Date of Birth</label>
                            <input type="date" value={formData.dob || ''} onChange={(e) => handleChange('dob', e.target.value)} className="layout-input"/>
                        </div>
                        <div className="layout-form-group">
                            <label className="layout-form-label">Gender</label>
                            <select value={formData.gender} onChange={(e) => handleChange('gender', e.target.value)} className="layout-input">
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                            </select>
                        </div>
                    </div>
                    <div className="layout-form-group">
                        <label className="layout-form-label">Citizenship</label>
                        <input type="text" value={formData.citizenship || ''} onChange={(e) => handleChange('citizenship', e.target.value)} className="layout-input" placeholder="e.g. Germany"/>
                    </div>
                </section>

                {/* Athletic */}
                <section className="layout-stack">
                    <h4 className="layout-section-title layout-row-sm">
                        <Trophy size={14}/> Athletic Profile
                    </h4>
                    <div className="layout-form-row">
                        <div className="layout-form-group">
                            <label className="layout-form-label">Sport</label>
                            <select value={formData.sport} onChange={(e) => handleChange('sport', e.target.value)} className="layout-input">
                                <option value="Soccer">Soccer</option>
                                <option value="Golf">Golf</option>
                                <option value="Tennis">Tennis</option>
                                <option value="Track & Field">Track & Field</option>
                            </select>
                        </div>
                        <div className="layout-form-group">
                            <label className="layout-form-label">Position</label>
                            <input type="text" value={formData.position?.primary || ''} onChange={(e) => handleChange('position', e.target.value, 'primary')} className="layout-input" placeholder="e.g. Striker"/>
                        </div>
                    </div>
                    <div className="layout-form-row">
                        <div className="layout-form-group">
                            <label className="layout-form-label">Height (cm)</label>
                            <input type="number" value={formData.heightCm || ''} onChange={(e) => handleChange('heightCm', Number(e.target.value))} className="layout-input" placeholder="180"/>
                        </div>
                        <div className="layout-form-group">
                            <label className="layout-form-label">Weight (kg)</label>
                            <input type="number" value={formData.weightKg || ''} onChange={(e) => handleChange('weightKg', Number(e.target.value))} className="layout-input" placeholder="75"/>
                        </div>
                    </div>
                </section>

                {/* Academic */}
                <section className="layout-stack">
                    <h4 className="layout-section-title layout-row-sm">
                        <GraduationCap size={14}/> Academic & Admin
                    </h4>
                    <div className="layout-form-row-3">
                        <div className="layout-form-group">
                            <label className="layout-form-label">GPA</label>
                            <input type="number" step="0.01" value={formData.academic?.gpa || ''} onChange={(e) => handleChange('academic', Number(e.target.value), 'gpa')} className="layout-input" placeholder="3.0"/>
                        </div>
                        <div className="layout-form-group">
                            <label className="layout-form-label">SAT</label>
                            <input type="number" value={formData.academic?.sat || ''} onChange={(e) => handleChange('academic', Number(e.target.value), 'sat')} className="layout-input" placeholder="1200"/>
                        </div>
                        <div className="layout-form-group">
                            <label className="layout-form-label">Cohort</label>
                            <select value={formData.cohort} onChange={(e) => handleChange('cohort', e.target.value)} className="layout-input">
                                <option value="2026">2026</option>
                                <option value="2025">2025</option>
                                <option value="Historic">Historic</option>
                            </select>
                        </div>
                    </div>
                    <div className="layout-form-group">
                        <label className="layout-form-label">Internal Status</label>
                        <select value={formData.status} onChange={(e) => handleChange('status', e.target.value)} className="layout-input">
                            <option value="Building Profile">Building Profile</option>
                            <option value="Ready to Promote">Ready to Promote</option>
                            <option value="Indecisive">Indecisive</option>
                        </select>
                    </div>
                </section>

                {/* Contact */}
                <section className="layout-stack">
                    <h4 className="layout-section-title layout-row-sm">
                        <AlertCircle size={14}/> Contact
                    </h4>
                    <div className="layout-form-group">
                        <label className="layout-form-label">Email</label>
                        <input type="email" value={formData.email || ''} onChange={(e) => handleChange('email', e.target.value)} className="layout-input" placeholder="athlete@example.com"/>
                    </div>
                    <div className="layout-form-group">
                        <label className="layout-form-label">Phone</label>
                        <input type="text" value={formData.phone || ''} onChange={(e) => handleChange('phone', e.target.value)} className="layout-input" placeholder="+49 ..."/>
                    </div>
                </section>

                {/* External Links - Full Width */}
                <section className="layout-stack md:col-span-2 pt-4 border-t border-[var(--fm-border)]">
                    <h4 className="layout-section-title layout-row-sm">
                        <Link size={14}/> External Profiles
                    </h4>
                    <div className="layout-form-row">
                        <div className="layout-form-group">
                            <label className="layout-form-label">Pipedrive URL</label>
                            <input
                                type="text"
                                value={formData.links?.pipedrive || ''}
                                onChange={(e) => handleChange('links', e.target.value, 'pipedrive')}
                                className="layout-input"
                                placeholder="https://company.pipedrive.com/deal/..."
                            />
                        </div>
                        <div className="layout-form-group">
                            <label className="layout-form-label">Athletes USA Profile URL</label>
                            <input
                                type="text"
                                value={formData.links?.profile || ''}
                                onChange={(e) => handleChange('links', e.target.value, 'profile')}
                                className="layout-input"
                                placeholder="https://athletesusa.org/user/..."
                            />
                        </div>
                    </div>
                </section>

            </div>
        </div>

        {/* Footer */}
        <div className="layout-modal-footer">
            <div className="text-xs text-slate-500 mr-auto">
                All mandatory fields marked with *
            </div>
            <button onClick={onClose} className="layout-btn">Cancel</button>
            <button
                onClick={handleSave}
                className="layout-btn bg-[var(--fm-pink)] hover:bg-[var(--fm-pink-hover)] text-white font-bold layout-row-sm shadow-[0_2px_8px_rgba(233,30,99,0.3)]"
            >
                <Check size={18} /> Create Athlete
            </button>
        </div>
      </div>
    </div>
  );
};
