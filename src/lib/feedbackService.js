/**
 * Feedback Service
 *
 * CRUD operations for feedback tickets and comments.
 * Follows the same pattern as taskService.js
 */
import { supabase } from './supabaseClient'

// ============================================
// TICKETS
// ============================================

/**
 * Get all tickets with optional status filter
 */
export async function getTickets(filters = {}) {
  let query = supabase
    .from('feedback_tickets')
    .select('*')
    .order('created_at', { ascending: false })

  if (filters.status && filters.status !== 'All') {
    query = query.eq('status', filters.status)
  }

  const { data, error } = await query
  if (error) throw error
  return data || []
}

/**
 * Get single ticket with comments
 */
export async function getTicketById(id) {
  const { data: ticket, error } = await supabase
    .from('feedback_tickets')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error

  const { data: comments } = await supabase
    .from('feedback_comments')
    .select('*')
    .eq('ticket_id', id)
    .order('created_at', { ascending: true })

  return { ...ticket, comments: comments || [] }
}

/**
 * Create new ticket
 */
export async function createTicket(ticket) {
  const { data, error } = await supabase
    .from('feedback_tickets')
    .insert({
      title: ticket.title,
      description: ticket.description,
      category: ticket.category,
      screenshot_url: ticket.screenshot_url,
      ai_analysis: ticket.ai_analysis,
      created_by: ticket.created_by,
      created_by_email: ticket.created_by_email
    })
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Update ticket (status, etc.)
 */
export async function updateTicket(id, updates) {
  const { data, error } = await supabase
    .from('feedback_tickets')
    .update({
      ...updates,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Get open ticket count (for badge display)
 */
export async function getOpenTicketCount() {
  const { count, error } = await supabase
    .from('feedback_tickets')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'Open')

  if (error) throw error
  return count || 0
}

// ============================================
// COMMENTS
// ============================================

/**
 * Add comment to ticket
 */
export async function addComment(ticketId, content, userId, userEmail) {
  const { data, error } = await supabase
    .from('feedback_comments')
    .insert({
      ticket_id: ticketId,
      content,
      created_by: userId,
      created_by_email: userEmail
    })
    .select()
    .single()

  if (error) throw error
  return data
}

// ============================================
// STORAGE
// ============================================

/**
 * Upload screenshot to Supabase Storage
 * @param {string} base64Data - Base64 encoded image data
 * @param {string} userId - User ID for path organization
 * @returns {string} Public URL of uploaded image
 */
export async function uploadScreenshot(base64Data, userId) {
  // Convert base64 to blob
  const base64Response = await fetch(base64Data)
  const blob = await base64Response.blob()

  // Generate unique filename: {userId}/{timestamp}-{random}.png
  const filename = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.png`

  const { data, error } = await supabase.storage
    .from('feedback-screenshots')
    .upload(filename, blob, {
      contentType: 'image/png',
      cacheControl: '3600'
    })

  if (error) throw error

  // Get public URL
  const { data: urlData } = supabase.storage
    .from('feedback-screenshots')
    .getPublicUrl(filename)

  return urlData.publicUrl
}
