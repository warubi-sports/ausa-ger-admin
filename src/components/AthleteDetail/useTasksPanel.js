/**
 * useTasksPanel - State and handlers for TasksPanel
 *
 * Manages:
 * - Task loading, completion, deletion
 * - AI qualification
 * - Manual task creation
 */
import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../../lib/auth'
import {
    getAthleteTasks,
    completeTask,
    reopenTask,
    deleteTask,
    createTask,
    runAIQualification
} from '../../lib/taskService'

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }

export function useTasksPanel(athlete, onUpdate) {
    const { user } = useAuth()
    const [tasks, setTasks] = useState([])
    const [loading, setLoading] = useState(true)
    const [qualifying, setQualifying] = useState(false)
    const [newTaskTitle, setNewTaskTitle] = useState('')
    const [showAddTask, setShowAddTask] = useState(false)

    // Get structured assessment (qualification data)
    const assessment = athlete.ai_assessment

    const loadTasks = useCallback(async () => {
        try {
            const data = await getAthleteTasks(athlete.id)
            // Sort by completion, then priority
            data.sort((a, b) => {
                if (a.completed_at && !b.completed_at) return 1
                if (!a.completed_at && b.completed_at) return -1
                return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
            })
            setTasks(data)
        } catch (err) {
            console.error('Failed to load tasks:', err)
        } finally {
            setLoading(false)
        }
    }, [athlete.id])

    useEffect(() => {
        loadTasks()
    }, [loadTasks])

    async function handleRunQualification() {
        setQualifying(true)
        try {
            const result = await runAIQualification(athlete)
            // Update parent with new assessment
            if (onUpdate) {
                onUpdate({ ...athlete, ai_assessment: result.assessment })
            }
            await loadTasks()
        } catch (err) {
            console.error('Qualification failed:', err)
            alert('AI qualification failed: ' + err.message)
        } finally {
            setQualifying(false)
        }
    }

    async function handleToggleTask(task) {
        try {
            if (task.completed_at) {
                await reopenTask(task.id)
            } else {
                await completeTask(task.id, user?.id)
            }
            await loadTasks()
        } catch (err) {
            console.error('Failed to toggle task:', err)
        }
    }

    async function handleDeleteTask(taskId) {
        try {
            await deleteTask(taskId)
            await loadTasks()
        } catch (err) {
            console.error('Failed to delete task:', err)
        }
    }

    async function handleAddTask(e) {
        e.preventDefault()
        if (!newTaskTitle.trim()) return

        try {
            await createTask({
                athleteId: athlete.id,
                title: newTaskTitle.trim(),
                taskType: 'action',
                priority: 'medium',
                source: 'manual'
            })
            setNewTaskTitle('')
            setShowAddTask(false)
            await loadTasks()
        } catch (err) {
            console.error('Failed to add task:', err)
        }
    }

    const pendingTasks = tasks.filter(t => !t.completed_at)
    const completedTasks = tasks.filter(t => t.completed_at)

    return {
        // State
        tasks,
        loading,
        qualifying,
        assessment,
        newTaskTitle,
        showAddTask,
        pendingTasks,
        completedTasks,

        // Setters
        setNewTaskTitle,
        setShowAddTask,

        // Handlers
        handleRunQualification,
        handleToggleTask,
        handleDeleteTask,
        handleAddTask
    }
}
