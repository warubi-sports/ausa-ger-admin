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

/**
 * Delete a ticket (admin only)
 */
export async function deleteTicket(id) {
  const { error } = await supabase
    .from('feedback_tickets')
    .delete()
    .eq('id', id)

  if (error) throw error
  return true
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
 * Convert base64 data URL to Blob (reliable cross-browser method)
 */
function base64ToBlob(base64Data) {
  // Extract the base64 content (remove "data:image/png;base64," prefix)
  const parts = base64Data.split(',')
  const contentType = parts[0].match(/:(.*?);/)?.[1] || 'image/png'
  const base64Content = parts[1]

  // Decode base64 to binary
  const byteCharacters = atob(base64Content)
  const byteArrays = []

  // Process in chunks for better performance
  for (let offset = 0; offset < byteCharacters.length; offset += 512) {
    const slice = byteCharacters.slice(offset, offset + 512)
    const byteNumbers = new Array(slice.length)
    for (let i = 0; i < slice.length; i++) {
      byteNumbers[i] = slice.charCodeAt(i)
    }
    byteArrays.push(new Uint8Array(byteNumbers))
  }

  return new Blob(byteArrays, { type: contentType })
}

/**
 * Upload screenshot to Supabase Storage
 * @param {string} base64Data - Base64 encoded image data
 * @param {string} userId - User ID for path organization
 * @returns {string} Public URL of uploaded image
 */
export async function uploadScreenshot(base64Data, userId) {
  // Convert base64 to blob using reliable method
  const blob = base64ToBlob(base64Data)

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
