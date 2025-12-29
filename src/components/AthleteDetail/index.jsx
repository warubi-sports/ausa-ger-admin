/**
 * AthleteDetail - Full athlete profile panel
 *
 * Orchestrates the athlete detail view by composing:
 * - useAthleteProfile hook for state management
 * - Header and tab navigation
 * - Profile sections for form data
 * - AI Command Center (unified AI section)
 */
import { useState, useEffect } from 'react'
import { ChangeHistory } from '../ChangeHistory'
import { CoachExport } from '../CoachExport'
import { AICommandCenter } from '../AICommandCenter'

// Local components
import { useAthleteProfile } from './useAthleteProfile'
import { TasksPanel } from './TasksPanel'
import { getPendingTasks } from '../../lib/taskService'
import { AthleteDetailHeader, TabNavigation } from './AthleteDetailHeader'
import {
    PipelineSection,
    PersonalSection,
    ContactSection,
    LocationSection,
    SportSection,
    PhysicalSection,
    ScoresSection,
    DivisionsSection
} from './ProfileSections'
import { AcademicSection } from './AcademicSection'
import {
    MediaSection,
    CareerSection,
    StatsSection,
    PlacementSection,
    BudgetSection,
    RecordSection
} from './PlacementSections'

export function AthleteDetail({ athlete, onClose, onUpdate }) {
    const profile = useAthleteProfile(athlete, onClose, onUpdate)
    const [taskCount, setTaskCount] = useState(0)

    const {
        data,
        setData,
        academics,
        loading,
        activeTab,
        setActiveTab,
        showExport,
        handleClose,
        handleUpdate,
        handleAcademicUpdate,
        refreshData,
        toggleExport,
        ConfirmDialogComponent
    } = profile

    // Load task count for badge
    useEffect(() => {
        async function loadTaskCount() {
            try {
                const tasks = await getPendingTasks(athlete.id)
                setTaskCount(tasks.length)
            } catch {
                // Ignore errors
            }
        }
        loadTaskCount()
    }, [athlete.id, activeTab]) // Refresh when switching tabs

    // Handler for updating data and notifying parent
    const handleDataUpdate = (updated) => {
        setData(updated)
        if (onUpdate) onUpdate(updated)
    }

    return (
        <div
            className="detail-overlay"
            onClick={handleClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="athlete-detail-title"
        >
            <div className="detail-panel" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <AthleteDetailHeader
                    data={data}
                    onClose={handleClose}
                    onExport={() => toggleExport(true)}
                />

                {/* Tab Navigation */}
                <TabNavigation
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                    taskCount={taskCount}
                />

                {/* Tab Content */}
                {activeTab === 'history' ? (
                    <ChangeHistory
                        athleteId={athlete.id}
                        onRestore={refreshData}
                    />
                ) : activeTab === 'tasks' ? (
                    <TasksPanel
                        athlete={data}
                        onUpdate={handleDataUpdate}
                    />
                ) : (
                    <>
                        {/* AI Command Center - Unified AI section */}
                        <AICommandCenter
                            athlete={data}
                            academics={academics}
                            onUpdate={handleDataUpdate}
                        />

                        {/* Profile Form Sections */}
                        <div className="detail-content">
                            <PipelineSection data={data} onUpdate={handleUpdate} />
                            <PersonalSection data={data} onUpdate={handleUpdate} />
                            <ContactSection data={data} onUpdate={handleUpdate} />
                            <LocationSection data={data} onUpdate={handleUpdate} />
                            <SportSection data={data} onUpdate={handleUpdate} />
                            <PhysicalSection data={data} onUpdate={handleUpdate} />
                            <ScoresSection data={data} onUpdate={handleUpdate} />
                            <DivisionsSection data={data} onUpdate={handleUpdate} />
                            <AcademicSection
                                academics={academics}
                                loading={loading}
                                onAcademicUpdate={handleAcademicUpdate}
                            />
                            <MediaSection data={data} onUpdate={handleUpdate} />
                            <CareerSection data={data} />
                            <StatsSection data={data} onDataUpdate={handleDataUpdate} />
                            <PlacementSection data={data} onUpdate={handleUpdate} />
                            <BudgetSection data={data} onUpdate={handleUpdate} />
                            <RecordSection data={data} />
                        </div>
                    </>
                )}

                {/* Coach Export Modal */}
                {showExport && (
                    <CoachExport
                        athlete={data}
                        onClose={() => toggleExport(false)}
                    />
                )}

                {/* Confirm dialog for unsaved changes */}
                {ConfirmDialogComponent}
            </div>
        </div>
    )
}
