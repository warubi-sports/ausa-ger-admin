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
        <div className="layout-stack animate-in fade-in slide-in-from-bottom-2 duration-300">
            {/* Staffing Section */}
            <section className="layout-card">
                <h3 className="layout-section-title layout-row-sm mb-4">
                    <Briefcase size={14}/> Staff Assignment
                </h3>
                <div className="layout-form-row">
                    <EditableInput label="Lead Scout" value={formData.staff.scoutName} field="staff" nestedField="scoutName" icon={<User size={14}/>} isEditing={isEditing} onChange={onInputChange} />
                    <EditableInput label="Sales Agent" value={formData.staff.salesAgentName} field="staff" nestedField="salesAgentName" icon={<DollarSign size={14}/>} isEditing={isEditing} onChange={onInputChange} />
                </div>
            </section>

            {/* Process Section */}
            <section className="layout-card">
                <h3 className="layout-section-title layout-row-sm mb-4">
                    <Activity size={14}/> Process Management
                </h3>
                <div className="layout-form-row">
                    <div className="layout-form-group">
                        <label className="layout-form-label">Pipeline Status</label>
                        <select
                            disabled={!isEditing}
                            value={formData.status}
                            onChange={(e) => onInputChange('status', e.target.value)}
                            className="layout-input disabled:opacity-50"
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
            <div className="layout-form-row text-xs font-mono">
                <div className="layout-card layout-stack-sm">
                    <div className="layout-form-label">Created At</div>
                    <div className="text-white">{formData.created_at || '2024-01-01'}</div>
                </div>
                <div className="layout-card layout-stack-sm">
                    <div className="layout-form-label">Internal ID</div>
                    <div className="text-white">{formData.athleteId}</div>
                </div>
            </div>
        </div>
    );
};
