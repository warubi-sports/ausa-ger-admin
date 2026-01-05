/**
 * AdminTab - Staff assignment and process management
 *
 * Uses drawer__* CSS classes for consistent spacing.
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
        <div className="drawer__tab-content">
            {/* Staffing Section */}
            <section className="drawer__card">
                <div className="drawer__card-header">
                    <h3 className="drawer__section-title">
                        <Briefcase size={14}/> Staff Assignment
                    </h3>
                </div>
                <div className="drawer__card-body">
                    <div className="drawer__form-grid drawer__form-grid--2">
                        <EditableInput
                            label="Lead Scout"
                            value={formData.staff.scoutName}
                            field="staff"
                            nestedField="scoutName"
                            icon={<User size={14}/>}
                            isEditing={isEditing}
                            onChange={onInputChange}
                        />
                        <EditableInput
                            label="Sales Agent"
                            value={formData.staff.salesAgentName}
                            field="staff"
                            nestedField="salesAgentName"
                            icon={<DollarSign size={14}/>}
                            isEditing={isEditing}
                            onChange={onInputChange}
                        />
                    </div>
                </div>
            </section>

            {/* Process Section */}
            <section className="drawer__card">
                <div className="drawer__card-header">
                    <h3 className="drawer__section-title">
                        <Activity size={14}/> Process Management
                    </h3>
                </div>
                <div className="drawer__card-body">
                    <div className="drawer__form-grid drawer__form-grid--2">
                        <div className="drawer__field">
                            <label className="drawer__field-label">Pipeline Status</label>
                            <select
                                disabled={!isEditing}
                                value={formData.status}
                                onChange={(e) => onInputChange('status', e.target.value)}
                                className="drawer__field-select"
                            >
                                <option>Building Profile</option>
                                <option>Ready to Promote</option>
                                <option>Indecisive</option>
                                <option>Placed</option>
                                <option>Unresponsive</option>
                                <option>Lost</option>
                            </select>
                        </div>
                        <EditableInput
                            label="Transfer Status"
                            value={formData.transferStatus}
                            field="transferStatus"
                            icon={<RefreshCw size={14}/>}
                            isEditing={isEditing}
                            onChange={onInputChange}
                        />
                    </div>
                </div>
            </section>

            {/* Metadata */}
            <div className="drawer__form-grid drawer__form-grid--2">
                <div className="drawer__field">
                    <div className="drawer__field-label">Created At</div>
                    <div className="drawer__field-value drawer__field-value--mono">
                        {formData.created_at || '2024-01-01'}
                    </div>
                </div>
                <div className="drawer__field">
                    <div className="drawer__field-label">Internal ID</div>
                    <div className="drawer__field-value drawer__field-value--mono">
                        {formData.athleteId}
                    </div>
                </div>
            </div>
        </div>
    );
};
