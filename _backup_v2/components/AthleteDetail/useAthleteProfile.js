/**
 * useAthleteProfile Hook
 *
 * Manages all state and business logic for the AthleteDetail component.
 * Extracted to follow Single Responsibility Principle.
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useUpdateAthlete } from '../../lib/athleteQueries'
import { callGemini, hasApiKey } from '../../lib/geminiClient'
import { createAthleteContext } from '../../lib/athleteContext'
import { AI_PROMPTS } from '../../lib/promptTemplates'
import { useConfirmDialog, useToast } from '../ui'

/**
 * Hook for managing athlete profile state and operations
 * @param {Object} athlete - Initial athlete data
 * @param {Function} onClose - Callback when profile should close
 * @param {Function} onUpdate - Callback when athlete is updated
 */
export function useAthleteProfile(athlete, onClose, onUpdate) {
    // Core state
    const [data, setData] = useState(athlete)
    const [academics, setAcademics] = useState(null)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState('profile')

    // Track original data snapshot for dirty checking
    const originalData = useRef(JSON.stringify(athlete))
    const { confirm, ConfirmDialogComponent } = useConfirmDialog()
    const { toast } = useToast()

    // AI state
    const [aiLoading, setAiLoading] = useState(null)
    const [aiResult, setAiResult] = useState(null)
    const [showExport, setShowExport] = useState(false)

    // TanStack Query mutation for optimistic updates
    const updateMutation = useUpdateAthlete()

    // Check if data has changed from original
    const isDirty = useCallback(() => {
        return JSON.stringify(data) !== originalData.current
    }, [data])

    // Handle close with unsaved changes warning
    const handleClose = useCallback(async () => {
        if (isDirty()) {
            const confirmed = await confirm({
                title: 'Close Profile?',
                message: 'You have made changes to this profile. All changes have been saved automatically.',
                confirmText: 'Close',
                cancelText: 'Keep Editing',
                variant: 'default'
            })
            if (!confirmed) return
        }
        onClose()
    }, [isDirty, confirm, onClose])

    // Handle Escape key to close
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault()
                handleClose()
            }
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [handleClose])

    // Load full data on mount or athlete change
    useEffect(() => {
        loadFullData()
    }, [athlete.id])

    const loadFullData = async () => {
        setLoading(true)
        try {
            // Fetch fresh athlete data from database (fixes stale data issue)
            const { data: freshAthlete } = await supabase
                .from('athletes')
                .select('*')
                .eq('id', athlete.id)
                .single()
            if (freshAthlete) {
                setData(freshAthlete)
                originalData.current = JSON.stringify(freshAthlete)
            }

            // Fetch academic data
            const { data: academicData } = await supabase
                .from('athlete_academics')
                .select('*')
                .eq('athlete_id', athlete.id)
                .single()
            setAcademics(academicData)
        } catch {
            console.log('No academic data found')
        }
        setLoading(false)
    }

    // Update athlete field with optimistic update
    const handleUpdate = async (field, value) => {
        const previousValue = data[field]

        // Optimistically update local state
        const optimisticData = { ...data, [field]: value }
        setData(optimisticData)

        try {
            await updateMutation.mutateAsync({ id: athlete.id, updates: { [field]: value } })
            toast.success('Saved', { duration: 2000 })
            if (onUpdate) onUpdate(optimisticData)
        } catch (err) {
            console.error('Update failed:', err)
            toast.error('Save failed', {
                duration: 0,
                action: {
                    label: 'Retry',
                    onClick: () => handleUpdate(field, value)
                }
            })
            // Rollback only the failed field
            setData(prev => ({ ...prev, [field]: previousValue }))
        }
    }

    // Update academic record
    const handleAcademicUpdate = async (field, value) => {
        try {
            if (academics) {
                await supabase
                    .from('athlete_academics')
                    .update({ [field]: value })
                    .eq('id', academics.id)
                setAcademics(prev => ({ ...prev, [field]: value }))
            } else {
                const { data: newAcademic } = await supabase
                    .from('athlete_academics')
                    .insert({ athlete_id: athlete.id, [field]: value })
                    .select()
                    .single()
                setAcademics(newAcademic)
            }
            toast.success('Saved', { duration: 2000 })
        } catch (err) {
            console.error('Academic update failed:', err)
            toast.error('Save failed', {
                duration: 0,
                action: {
                    label: 'Retry',
                    onClick: () => handleAcademicUpdate(field, value)
                }
            })
        }
    }

    // Execute AI quick action
    const handleQuickAction = async (actionKey) => {
        const action = AI_PROMPTS[actionKey]
        if (!action) return

        setAiLoading(actionKey)
        try {
            const context = createAthleteContext(data, academics)
            const result = await callGemini(action.prompt, context, {
                temperature: action.temperature
            })
            setAiResult({ title: action.label, content: result })
        } catch (err) {
            console.error('AI error:', err)
        } finally {
            setAiLoading(null)
        }
    }

    // Refresh data from database (used after restore)
    const refreshData = async () => {
        const { data: refreshed } = await supabase
            .from('athletes')
            .select('*')
            .eq('id', athlete.id)
            .single()
        setData(refreshed)
        if (onUpdate) onUpdate(refreshed)
    }

    // Close AI result modal
    const closeAiResult = () => setAiResult(null)

    // Toggle export modal
    const toggleExport = (show) => setShowExport(show)

    return {
        // State
        data,
        setData,
        academics,
        loading,
        activeTab,
        setActiveTab,
        aiLoading,
        aiResult,
        showExport,

        // Handlers
        handleClose,
        handleUpdate,
        handleAcademicUpdate,
        handleQuickAction,
        refreshData,
        closeAiResult,
        toggleExport,

        // Utilities
        hasApiKey,
        ConfirmDialogComponent
    }
}
