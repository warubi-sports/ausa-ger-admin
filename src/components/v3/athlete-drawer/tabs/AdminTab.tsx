/**
 * AdminTab - Staff assignment and process management
 *
 * Uses drawer__* CSS classes for consistent spacing.
 * Displays scout/sales assignment, pipeline status, and metadata.
 * All fields are click-to-edit with auto-save on blur.
 */

import React from 'react';
import { Briefcase, Activity, User, DollarSign, RefreshCw } from 'lucide-react';
import { Athlete } from '../../types';
import { InlineEdit } from '../components';

export interface AdminTabProps {
    formData: Athlete;
    onQuickSave: (field: string, value: any, nestedField?: string) => Promise<void>;
}

const PIPELINE_STATUS_OPTIONS = [
    { value: 'Building Profile', label: 'Building Profile' },
    { value: 'Ready to Promote', label: 'Ready to Promote' },
    { value: 'Indecisive', label: 'Indecisive' },
    { value: 'Placed', label: 'Placed' },
    { value: 'Unresponsive', label: 'Unresponsive' },
    { value: 'Lost', label: 'Lost' },
];

const TRANSFER_STATUS_OPTIONS = [
    { value: 'New', label: 'New' },
    { value: 'Transfer (Junior)', label: 'Transfer (Junior)' },
    { value: 'Transfer (Senior)', label: 'Transfer (Senior)' },
    { value: 'Graduate Transfer', label: 'Graduate Transfer' },
];

export const AdminTab: React.FC<AdminTabProps> = ({
    formData,
    onQuickSave,
}) => {
    const staff = formData?.staff || { scoutName: '', salesAgentName: '' };
    const budget = formData?.budget || { min: 0, max: 0, selfReported: 0 };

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
                        <InlineEdit
                            label="Lead Scout"
                            value={staff.scoutName}
                            field="staff"
                            nestedField="scoutName"
                            icon={<User size={14}/>}
                            placeholder="Assign scout..."
                            onSave={onQuickSave}
                        />
                        <InlineEdit
                            label="Sales Agent"
                            value={staff.salesAgentName}
                            field="staff"
                            nestedField="salesAgentName"
                            icon={<DollarSign size={14}/>}
                            placeholder="Assign agent..."
                            onSave={onQuickSave}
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
                        <InlineEdit
                            label="Pipeline Status"
                            value={formData.status}
                            field="status"
                            type="select"
                            options={PIPELINE_STATUS_OPTIONS}
                            onSave={onQuickSave}
                        />
                        <InlineEdit
                            label="Transfer Status"
                            value={formData.transferStatus}
                            field="transfer_status"
                            type="select"
                            options={TRANSFER_STATUS_OPTIONS}
                            icon={<RefreshCw size={14}/>}
                            onSave={onQuickSave}
                        />
                    </div>
                </div>
            </section>

            {/* Budget Assessment Section */}
            <section className="drawer__card">
                <div className="drawer__card-header">
                    <h3 className="drawer__section-title">
                        <DollarSign size={14}/> Budget Assessment (AUSA)
                    </h3>
                </div>
                <div className="drawer__card-body">
                    <p className="drawer__helper-text">
                        Internal assessment of athlete's budget range. Shown in Overview tab for comparison with client-reported value.
                    </p>
                    <div className="drawer__form-grid drawer__form-grid--2">
                        <InlineEdit
                            label="Budget Min"
                            value={budget.min}
                            field="budget_min"
                            type="number"
                            icon={<DollarSign size={14}/>}
                            placeholder="0"
                            suffix="k/yr"
                            onSave={onQuickSave}
                        />
                        <InlineEdit
                            label="Budget Max"
                            value={budget.max}
                            field="budget_max"
                            type="number"
                            icon={<DollarSign size={14}/>}
                            placeholder="0"
                            suffix="k/yr"
                            onSave={onQuickSave}
                        />
                    </div>
                </div>
            </section>

            {/* Metadata - Read Only */}
            <div className="drawer__form-grid drawer__form-grid--2">
                <div className="drawer__field">
                    <div className="drawer__field-label">Created At</div>
                    <div className="drawer__field-value drawer__field-value--mono">
                        {formData.created_at ? new Date(formData.created_at).toLocaleDateString() : 'Unknown'}
                    </div>
                </div>
                <div className="drawer__field">
                    <div className="drawer__field-label">Internal ID</div>
                    <div className="drawer__field-value drawer__field-value--mono">
                        {formData.athleteId || formData.id?.slice(0, 8)}
                    </div>
                </div>
            </div>
        </div>
    );
};
