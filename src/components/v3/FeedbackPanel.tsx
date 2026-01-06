/**
 * FeedbackPanel - Team ticket list view
 *
 * Slide-out panel showing all feedback tickets with status filtering.
 * Uses BEM naming: .tickets-panel__*
 */
import React, { useState } from 'react';
import { X, Plus, Bug, Lightbulb, Palette, Clock, CheckCircle, Loader2, AlertCircle, Archive } from 'lucide-react';
import { useTickets } from '../../lib/feedbackQueries';
import { TicketDetail } from './TicketDetail';
import type { FeedbackTicket, TicketCategory, TicketStatus } from './types';

interface FeedbackPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onNewTicket: () => void;
}

const STATUS_FILTERS = ['All', 'Open', 'In Progress', 'Resolved', 'Archived'] as const;

const CATEGORY_ICONS: Record<TicketCategory, React.ReactNode> = {
  Bug: <Bug size={14} />,
  Feature: <Lightbulb size={14} />,
  Design: <Palette size={14} />
};

const STATUS_COLORS: Record<TicketStatus, string> = {
  'Open': 'var(--fm-amber)',
  'In Progress': 'var(--fm-cyan)',
  'Resolved': 'var(--fm-green)',
  'Archived': 'var(--fm-text-muted)'
};

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

export const FeedbackPanel: React.FC<FeedbackPanelProps> = ({ isOpen, onClose, onNewTicket }) => {
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  const { data: tickets, isLoading, error } = useTickets({ status: statusFilter });

  if (!isOpen) return null;

  return (
    <div className="tickets-panel__backdrop" onClick={onClose}>
      <div className="tickets-panel" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="tickets-panel__header">
          <h2>Team Tickets</h2>
          <div className="tickets-panel__actions">
            <button onClick={onNewTicket} className="tickets-panel__new-btn">
              <Plus size={16} /> New
            </button>
            <button onClick={onClose} className="tickets-panel__close">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        {!selectedTicketId && (
          <div className="tickets-panel__filters">
            {STATUS_FILTERS.map(status => (
              <button
                key={status}
                className={`tickets-panel__filter ${statusFilter === status ? 'tickets-panel__filter--active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>
        )}

        {/* Ticket List or Detail View */}
        {selectedTicketId ? (
          <TicketDetail
            ticketId={selectedTicketId}
            onBack={() => setSelectedTicketId(null)}
          />
        ) : (
          <div className="tickets-panel__list">
            {isLoading && (
              <div className="tickets-panel__loading">
                <Loader2 size={24} className="animate-spin" />
                <span>Loading tickets...</span>
              </div>
            )}

            {error && (
              <div className="tickets-panel__error">
                <AlertCircle size={20} />
                <span>Failed to load tickets</span>
              </div>
            )}

            {!isLoading && !error && tickets?.map((ticket: FeedbackTicket) => (
              <div
                key={ticket.id}
                className={`tickets-panel__item tickets-panel__item--${ticket.status.toLowerCase().replace(' ', '-')}`}
                onClick={() => setSelectedTicketId(ticket.id)}
              >
                <div className="tickets-panel__item-icon">
                  {CATEGORY_ICONS[ticket.category]}
                </div>
                <div className="tickets-panel__item-content">
                  <div className="tickets-panel__item-title">{ticket.title}</div>
                  <div className="tickets-panel__item-meta">
                    {ticket.created_by_email?.split('@')[0]} · {formatDate(ticket.created_at)}
                  </div>
                </div>
                <div
                  className="tickets-panel__item-status"
                  style={{ color: STATUS_COLORS[ticket.status] }}
                >
                  {ticket.status === 'Resolved' ? <CheckCircle size={14} /> :
                   ticket.status === 'Archived' ? <Archive size={14} /> : <Clock size={14} />}
                </div>
              </div>
            ))}

            {!isLoading && !error && tickets?.length === 0 && (
              <div className="tickets-panel__empty">
                <div className="tickets-panel__empty-icon">📋</div>
                <div className="tickets-panel__empty-title">No tickets found</div>
                <div className="tickets-panel__empty-text">
                  {statusFilter === 'All'
                    ? 'Create your first ticket using the Feedback button'
                    : `No ${statusFilter.toLowerCase()} tickets`}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
