/**
 * Feedback Queries
 *
 * TanStack Query hooks for feedback tickets.
 * Follows the same pattern as athleteQueries.js
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getTickets,
  getTicketById,
  createTicket,
  updateTicket,
  deleteTicket,
  addComment,
  getOpenTicketCount
} from './feedbackService'

// Query key factory
export const feedbackKeys = {
  all: ['feedback'],
  tickets: (filters) => ['feedback', 'tickets', filters],
  ticket: (id) => ['feedback', 'ticket', id],
  openCount: ['feedback', 'openCount']
}

// ============================================
// QUERIES
// ============================================

/**
 * Fetch all tickets with optional status filter
 */
export function useTickets(filters = {}) {
  return useQuery({
    queryKey: feedbackKeys.tickets(filters),
    queryFn: () => getTickets(filters),
    staleTime: 30 * 1000 // 30 seconds
  })
}

/**
 * Fetch single ticket with comments
 */
export function useTicket(id) {
  return useQuery({
    queryKey: feedbackKeys.ticket(id),
    queryFn: () => getTicketById(id),
    enabled: !!id,
    staleTime: 30 * 1000
  })
}

/**
 * Fetch open ticket count (for badge)
 */
export function useOpenTicketCount() {
  return useQuery({
    queryKey: feedbackKeys.openCount,
    queryFn: getOpenTicketCount,
    staleTime: 60 * 1000 // 1 minute
  })
}

// ============================================
// MUTATIONS
// ============================================

/**
 * Create ticket mutation
 */
export function useCreateTicket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: feedbackKeys.all })
    }
  })
}

/**
 * Update ticket mutation
 */
export function useUpdateTicket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, updates }) => updateTicket(id, updates),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: feedbackKeys.all })
    }
  })
}

/**
 * Add comment mutation
 */
export function useAddComment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ ticketId, content, userId, userEmail }) =>
      addComment(ticketId, content, userId, userEmail),
    onSuccess: (data) => {
      // Invalidate the specific ticket to refetch with new comment
      queryClient.invalidateQueries({ queryKey: feedbackKeys.ticket(data.ticket_id) })
    }
  })
}

/**
 * Delete ticket mutation (admin only)
 */
export function useDeleteTicket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: feedbackKeys.all })
    }
  })
}
