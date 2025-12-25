/**
 * Task Service
 *
 * Handles athlete tasks (smart checklists) and AI qualification.
 */

import { supabase } from './supabaseClient'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL

/**
 * Fetch all tasks for an athlete
 */
export async function getAthleteTasks(athleteId) {
    const { data, error } = await supabase
        .from('athlete_tasks')
        .select('*')
        .eq('athlete_id', athleteId)
        .order('priority', { ascending: true })
        .order('created_at', { ascending: true })

    if (error) throw error
    return data || []
}

/**
 * Fetch pending (incomplete) tasks for an athlete
 */
export async function getPendingTasks(athleteId) {
    const { data, error } = await supabase
        .from('athlete_tasks')
        .select('*')
        .eq('athlete_id', athleteId)
        .is('completed_at', null)
        .order('priority', { ascending: true })

    if (error) throw error
    return data || []
}

/**
 * Get task counts for multiple athletes (for DataGrid badges)
 */
export async function getTaskCounts(athleteIds) {
    if (!athleteIds?.length) return {}

    const { data, error } = await supabase
        .from('athlete_tasks')
        .select('athlete_id')
        .in('athlete_id', athleteIds)
        .is('completed_at', null)

    if (error) throw error

    // Count tasks per athlete
    const counts = {}
    for (const task of data || []) {
        counts[task.athlete_id] = (counts[task.athlete_id] || 0) + 1
    }
    return counts
}

/**
 * Create a new task
 */
export async function createTask(task) {
    const { data, error } = await supabase
        .from('athlete_tasks')
        .insert({
            athlete_id: task.athleteId,
            task_type: task.taskType || 'action',
            title: task.title,
            description: task.description,
            field_key: task.fieldKey,
            priority: task.priority || 'medium',
            due_date: task.dueDate,
            source: task.source || 'manual'
        })
        .select()
        .single()

    if (error) throw error
    return data
}

/**
 * Complete a task
 */
export async function completeTask(taskId, userId) {
    const { data, error } = await supabase
        .from('athlete_tasks')
        .update({
            completed_at: new Date().toISOString(),
            completed_by: userId
        })
        .eq('id', taskId)
        .select()
        .single()

    if (error) throw error
    return data
}

/**
 * Uncomplete a task (reopen)
 */
export async function reopenTask(taskId) {
    const { data, error } = await supabase
        .from('athlete_tasks')
        .update({
            completed_at: null,
            completed_by: null
        })
        .eq('id', taskId)
        .select()
        .single()

    if (error) throw error
    return data
}

/**
 * Delete a task
 */
export async function deleteTask(taskId) {
    const { error } = await supabase
        .from('athlete_tasks')
        .delete()
        .eq('id', taskId)

    if (error) throw error
}

/**
 * Run AI qualification for an athlete
 * Calls Edge Function, saves assessment, creates tasks
 */
export async function runAIQualification(athlete) {
    // Call Edge Function
    const response = await fetch(`${SUPABASE_URL}/functions/v1/ai-qualify`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        },
        body: JSON.stringify({ athlete })
    })

    const result = await response.json()

    if (!result.success) {
        throw new Error(result.error || 'AI qualification failed')
    }

    // Save assessment to athlete record
    const { error: updateError } = await supabase
        .from('athletes')
        .update({ ai_assessment: result.assessment })
        .eq('id', athlete.id)

    if (updateError) throw updateError

    // Clear existing AI-generated tasks for this athlete
    await supabase
        .from('athlete_tasks')
        .delete()
        .eq('athlete_id', athlete.id)
        .eq('source', 'ai')

    // Insert new tasks
    if (result.tasks?.length > 0) {
        const tasksToInsert = result.tasks.map(task => ({
            athlete_id: athlete.id,
            task_type: task.task_type,
            title: task.title,
            field_key: task.field_key,
            priority: task.priority,
            source: 'ai'
        }))

        const { error: taskError } = await supabase
            .from('athlete_tasks')
            .insert(tasksToInsert)

        if (taskError) throw taskError
    }

    return {
        assessment: result.assessment,
        tasksCreated: result.tasks?.length || 0
    }
}

/**
 * Get aggregated task stats across all athletes
 */
export async function getTaskStats() {
    // Get all pending tasks with athlete info
    const { data, error } = await supabase
        .from('athlete_tasks')
        .select(`
            task_type,
            priority,
            field_key,
            athlete_id
        `)
        .is('completed_at', null)

    if (error) throw error

    const stats = {
        total: data?.length || 0,
        byPriority: { high: 0, medium: 0, low: 0 },
        byType: {},
        byField: {},
        athletesWithTasks: new Set()
    }

    for (const task of data || []) {
        stats.byPriority[task.priority] = (stats.byPriority[task.priority] || 0) + 1
        stats.byType[task.task_type] = (stats.byType[task.task_type] || 0) + 1
        if (task.field_key) {
            stats.byField[task.field_key] = (stats.byField[task.field_key] || 0) + 1
        }
        stats.athletesWithTasks.add(task.athlete_id)
    }

    stats.athleteCount = stats.athletesWithTasks.size
    delete stats.athletesWithTasks // Don't send Set to UI

    return stats
}
