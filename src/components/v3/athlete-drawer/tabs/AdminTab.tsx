/**
 * AdminTab - Staff assignment and process management
 *
 * Displays scout/sales assignment, pipeline status, and metadata.
 */

import React from 'react';
import { Briefcase, Activity, User, DollarSign, RefreshCw } from 'lucide-react';
import { Athlete } from '../../types';
import { EditableInput } from '../components';

export interface AdminTabProps {
    formData: Athlete;
    isEditing: boolean;
    onInputChange: (field: string, value: any, nestedField?: string) => void;
}

export const AdminTab: React.FC<AdminTabProps> = ({
    formData,
    isEditing,
    onInputChange,
}) => {
    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {/* Staffing Section */}
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Briefcase size={14}/> Staff Assignment
                </h3>
                <div className="grid grid-cols-2 gap-4">
                    <EditableInput label="Lead Scout" value={formData.staff.scoutName} field="staff" nestedField="scoutName" icon={<User size={14}/>} isEditing={isEditing} onChange={onInputChange} />
                    <EditableInput label="Sales Agent" value={formData.staff.salesAgentName} field="staff" nestedField="salesAgentName" icon={<DollarSign size={14}/>} isEditing={isEditing} onChange={onInputChange} />
                </div>
            </section>

            {/* Process Section */}
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Activity size={14}/> Process Management
                </h3>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs text-slate-500 uppercase font-bold mb-1 block">Pipeline Status</label>
                        <select
                            disabled={!isEditing}
                            value={formData.status}
                            onChange={(e) => onInputChange('status', e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 text-white text-sm rounded-lg px-3 py-2 disabled:opacity-50"
                        >
                            <option>Building Profile</option>
                            <option>Ready to Promote</option>
                            <option>Indecisive</option>
                            <option>Placed</option>
                            <option>Unresponsive</option>
                            <option>Lost</option>
                        </select>
                    </div>
                    <EditableInput label="Transfer Status" value={formData.transferStatus} field="transferStatus" icon={<RefreshCw size={14}/>} isEditing={isEditing} onChange={onInputChange} />
                </div>
            </section>

            {/* Metadata */}
            <div className="grid grid-cols-2 gap-4 text-xs text-slate-500 font-mono">
                <div className="bg-slate-900 p-3 rounded border border-slate-800">
                    <div className="mb-1 uppercase">Created At</div>
                    <div className="text-white">{formData.created_at || '2024-01-01'}</div>
                </div>
                <div className="bg-slate-900 p-3 rounded border border-slate-800">
                    <div className="mb-1 uppercase">Internal ID</div>
                    <div className="text-white">{formData.athleteId}</div>
                </div>
            </div>
        </div>
    );
};
