/**
 * Pulse Service - Feedback system CRUD operations
 *
 * Handles creating, reading, updating pulses (feedback items),
 * voting, and notification management.
 */
import { supabase } from './supabaseClient'

/**
 * Create a new pulse (feedback item)
 */
export async function createPulse({ type, message, pageContext, user }) {
    const { data, error } = await supabase
        .from('pulses')
        .insert({
            type,
            message,
            page_context: pageContext,
            user_id: user.id,
            user_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
            user_email: user.email
        })
        .select()
        .single()

    if (error) throw error
    return data
}

/**
 * Get all pulses with vote counts (uses view)
 */
export async function getPulses({ status, sortBy = 'created_at' } = {}) {
    let query = supabase
        .from('pulses_with_votes')
        .select('*')

    if (status) {
        query = query.eq('status', status)
    }

    // Sort options
    if (sortBy === 'votes') {
        query = query.order('vote_count', { ascending: false })
    } else if (sortBy === 'created_at') {
        query = query.order('created_at', { ascending: false })
    }

    const { data, error } = await query
    if (error) throw error
    return data
}

/**
 * Get recently shipped pulses (for "Recently Shipped" section)
 */
export async function getShippedPulses(limit = 5) {
    const { data, error } = await supabase
        .from('pulses_with_votes')
        .select('*')
        .eq('status', 'shipped')
        .order('shipped_at', { ascending: false })
        .limit(limit)

    if (error) throw error
    return data
}

/**
 * Get pulses by status for admin dashboard
 */
export async function getPulsesByStatus() {
    const { data, error } = await supabase
        .from('pulses_with_votes')
        .select('*')
        .order('created_at', { ascending: false })

    if (error) throw error

    // Group by status
    return {
        new: data.filter(p => p.status === 'new'),
        planned: data.filter(p => p.status === 'planned'),
        in_progress: data.filter(p => p.status === 'in_progress'),
        shipped: data.filter(p => p.status === 'shipped'),
        wont_do: data.filter(p => p.status === 'wont_do')
    }
}

/**
 * Update pulse status (admin only)
 */
export async function updatePulseStatus(pulseId, status, adminNotes = null) {
    const updates = { status }
    if (adminNotes !== null) {
        updates.admin_notes = adminNotes
    }

    const { data, error } = await supabase
        .from('pulses')
        .update(updates)
        .eq('id', pulseId)
        .select()
        .single()

    if (error) throw error
    return data
}

/**
 * Toggle vote on a pulse
 */
export async function toggleVote(pulseId, userId) {
    // Check if already voted
    const { data: existing } = await supabase
        .from('pulse_votes')
        .select('id')
        .eq('pulse_id', pulseId)
        .eq('user_id', userId)
        .single()

    if (existing) {
        // Remove vote
        const { error } = await supabase
            .from('pulse_votes')
            .delete()
            .eq('id', existing.id)

        if (error) throw error
        return { voted: false }
    } else {
        // Add vote
        const { error } = await supabase
            .from('pulse_votes')
            .insert({ pulse_id: pulseId, user_id: userId })

        if (error) throw error
        return { voted: true }
    }
}

/**
 * Get unread notifications for current user
 */
export async function getUnreadNotifications() {
    const { data, error } = await supabase
        .from('pulse_notifications')
        .select(`
            *,
            pulse:pulses(id, type, message)
        `)
        .is('read_at', null)
        .order('created_at', { ascending: false })

    if (error) throw error
    return data
}

/**
 * Mark notification as read
 */
export async function markNotificationRead(notificationId) {
    const { error } = await supabase
        .from('pulse_notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', notificationId)

    if (error) throw error
}

/**
 * Mark all notifications as read
 */
export async function markAllNotificationsRead(userId) {
    const { error } = await supabase
        .from('pulse_notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', userId)
        .is('read_at', null)

    if (error) throw error
}

/**
 * Get notification count for badge
 */
export async function getUnreadCount() {
    const { count, error } = await supabase
        .from('pulse_notifications')
        .select('*', { count: 'exact', head: true })
        .is('read_at', null)

    if (error) throw error
    return count || 0
}
