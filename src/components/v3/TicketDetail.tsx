/**
 * TicketDetail - Single ticket view with comments
 *
 * Shows full ticket details, AI analysis, and threaded comments.
 * Uses BEM naming: .ticket-detail__*
 */
import React, { useState } from 'react';
import { ArrowLeft, Send, ChevronDown, ChevronUp, Bug, Lightbulb, Palette, Loader2, Trash2, Archive, Pencil, X, Check } from 'lucide-react';
import { useTicket, useUpdateTicket, useAddComment, useDeleteTicket } from '../../lib/feedbackQueries';
import { useAuth } from '../../lib/auth';
import type { TicketCategory, TicketStatus, TicketComment } from './types';

interface TicketDetailProps {
  ticketId: string;
  onBack: () => void;
}

const STATUS_OPTIONS: TicketStatus[] = ['Open', 'In Progress', 'Resolved', 'Archived'];

const CATEGORY_ICONS: Record<TicketCategory, React.ReactNode> = {
  Bug: <Bug size={14} />,
  Feature: <Lightbulb size={14} />,
  Design: <Palette size={14} />
};

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Render markdown text as React elements (safe, no innerHTML)
 * Handles: **bold**, bullet points, paragraphs
 */
function MarkdownText({ text }: { text: string }) {
  // Split into paragraphs
  const paragraphs = text.split(/\n\n+/);

  return (
    <>
      {paragraphs.map((para, i) => {
        const lines = para.split('\n');

        // Check if this paragraph is a list
        const isList = lines.every(line => /^\s*[\*\-]\s+/.test(line) || line.trim() === '');

        if (isList) {
          return (
            <ul key={i} className="ai-md-list">
              {lines.filter(line => line.trim()).map((line, j) => (
                <li key={j}>{formatBoldText(line.replace(/^\s*[\*\-]\s+/, ''))}</li>
              ))}
            </ul>
          );
        }

        // Regular paragraph
        return (
          <p key={i} className="ai-md-para">
            {lines.map((line, j) => (
              <React.Fragment key={j}>
                {formatBoldText(line)}
                {j < lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </>
  );
}

/**
 * Format bold text (**text**) as React elements using split
 */
function formatBoldText(text: string): React.ReactNode {
  // Split by **text** pattern
  const parts = text.split(/\*\*([^*]+)\*\*/);
  if (parts.length === 1) return text;

  // Parts alternate: text, bold, text, bold, ...
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i}>{part}</strong> : part
  );
}

export const TicketDetail: React.FC<TicketDetailProps> = ({ ticketId, onBack }) => {
  const { user, isAdmin } = useAuth();
  const { data: ticket, isLoading } = useTicket(ticketId);
  const updateMutation = useUpdateTicket();
  const commentMutation = useAddComment();
  const deleteMutation = useDeleteTicket();

  const [newComment, setNewComment] = useState('');
  const [showAiAnalysis, setShowAiAnalysis] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Check if current user is the ticket owner
  const isOwner = ticket?.created_by === user?.id;

  const handleStatusChange = (status: TicketStatus) => {
    updateMutation.mutate({
      id: ticketId,
      updates: {
        status,
        ...(status === 'Resolved' ? {
          resolved_at: new Date().toISOString(),
          resolved_by: user?.id
        } : {})
      }
    });
  };

  const handleAddComment = () => {
    if (!newComment.trim() || !user) return;
    commentMutation.mutate({
      ticketId,
      content: newComment,
      userId: user.id,
      userEmail: user.email
    });
    setNewComment('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleAddComment();
    }
  };

  // Delete ticket (admin only)
  const handleDelete = () => {
    deleteMutation.mutate(ticketId, {
      onSuccess: () => onBack()
    });
  };

  // Archive ticket (owner can archive their own tickets)
  const handleArchive = () => {
    updateMutation.mutate({
      id: ticketId,
      updates: { status: 'Archived' }
    });
  };

  // Start editing
  const handleStartEdit = () => {
    setEditTitle(ticket?.title || '');
    setEditDescription(ticket?.description || '');
    setIsEditing(true);
  };

  // Save edits
  const handleSaveEdit = () => {
    updateMutation.mutate({
      id: ticketId,
      updates: {
        title: editTitle,
        description: editDescription
      }
    }, {
      onSuccess: () => setIsEditing(false)
    });
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditTitle('');
    setEditDescription('');
  };

  if (isLoading || !ticket) {
    return (
      <div className="ticket-detail__loading">
        <Loader2 size={24} className="animate-spin" />
        <span>Loading ticket...</span>
      </div>
    );
  }

  return (
    <div className="ticket-detail">
      {/* Back Button */}
      <button onClick={onBack} className="ticket-detail__back">
        <ArrowLeft size={16} /> Back to list
      </button>

      {/* Header with Title and Status */}
      <div className="ticket-detail__header">
        <div className="ticket-detail__header-left">
          <span className="ticket-detail__category">
            {CATEGORY_ICONS[ticket.category as TicketCategory]}
            {ticket.category}
          </span>
          {isEditing ? (
            <input
              type="text"
              value={editTitle}
              onChange={e => setEditTitle(e.target.value)}
              className="ticket-detail__edit-title"
              autoFocus
            />
          ) : (
            <h3 className="ticket-detail__title">{ticket.title}</h3>
          )}
          <div className="ticket-detail__meta">
            {ticket.created_by_email?.split('@')[0]} · {formatDate(ticket.created_at)}
          </div>
        </div>
        <div className="ticket-detail__header-right">
          {/* Owner actions: Edit and Archive */}
          {isOwner && !isEditing && ticket.status !== 'Archived' && (
            <>
              <button
                onClick={handleStartEdit}
                className="ticket-detail__action-btn"
                title="Edit ticket"
              >
                <Pencil size={14} />
              </button>
              <button
                onClick={handleArchive}
                className="ticket-detail__action-btn ticket-detail__action-btn--archive"
                title="Archive ticket"
                disabled={updateMutation.isPending}
              >
                <Archive size={14} />
              </button>
            </>
          )}
          {/* Edit mode: Save/Cancel buttons */}
          {isEditing && (
            <>
              <button
                onClick={handleSaveEdit}
                className="ticket-detail__action-btn ticket-detail__action-btn--save"
                title="Save changes"
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              </button>
              <button
                onClick={handleCancelEdit}
                className="ticket-detail__action-btn ticket-detail__action-btn--cancel"
                title="Cancel editing"
              >
                <X size={14} />
              </button>
            </>
          )}
          {/* Admin action: Delete */}
          {isAdmin && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="ticket-detail__action-btn ticket-detail__action-btn--delete"
              title="Delete ticket"
            >
              <Trash2 size={14} />
            </button>
          )}
          <select
            value={ticket.status}
            onChange={e => handleStatusChange(e.target.value as TicketStatus)}
            className={`ticket-detail__status-select ticket-detail__status-select--${ticket.status.toLowerCase().replace(' ', '-')}`}
            disabled={updateMutation.isPending || isEditing}
          >
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="ticket-detail__confirm-dialog">
          <div className="ticket-detail__confirm-content">
            <p>Are you sure you want to delete this ticket?</p>
            <p className="ticket-detail__confirm-warning">This action cannot be undone.</p>
            <div className="ticket-detail__confirm-actions">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="ticket-detail__confirm-btn ticket-detail__confirm-btn--cancel"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="ticket-detail__confirm-btn ticket-detail__confirm-btn--delete"
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Screenshot */}
      {ticket.screenshot_url && (
        <div className="ticket-detail__screenshot">
          <img src={ticket.screenshot_url} alt="Screenshot" />
        </div>
      )}

      {/* Description */}
      <div className="ticket-detail__description">
        {isEditing ? (
          <textarea
            value={editDescription}
            onChange={e => setEditDescription(e.target.value)}
            className="ticket-detail__edit-description"
            rows={5}
          />
        ) : (
          ticket.description
        )}
      </div>

      {/* AI Analysis (collapsible) */}
      {ticket.ai_analysis && (
        <div className="ticket-detail__ai">
          <button
            onClick={() => setShowAiAnalysis(!showAiAnalysis)}
            className="ticket-detail__ai-toggle"
          >
            <span>✨ AI Analysis</span>
            {showAiAnalysis ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {showAiAnalysis && (
            <div className="ticket-detail__ai-content">
              <MarkdownText text={ticket.ai_analysis} />
            </div>
          )}
        </div>
      )}

      {/* Comments Section */}
      <div className="ticket-detail__comments">
        <h4 className="ticket-detail__comments-title">
          Comments ({ticket.comments?.length || 0})
        </h4>

        {ticket.comments?.length === 0 && (
          <div className="ticket-detail__no-comments">
            No comments yet. Start the conversation!
          </div>
        )}

        {ticket.comments?.map((comment: TicketComment) => (
          <div key={comment.id} className="ticket-detail__comment">
            <div className="ticket-detail__comment-header">
              <span className="ticket-detail__comment-author">
                {comment.created_by_email?.split('@')[0]}
              </span>
              <span className="ticket-detail__comment-date">
                {formatDate(comment.created_at)}
              </span>
            </div>
            <div className="ticket-detail__comment-content">
              {comment.content}
            </div>
          </div>
        ))}
      </div>

      {/* Add Comment */}
      <div className="ticket-detail__add-comment">
        <textarea
          value={newComment}
          onChange={e => setNewComment(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add a comment... (⌘+Enter to send)"
          rows={3}
        />
        <button
          onClick={handleAddComment}
          disabled={!newComment.trim() || commentMutation.isPending}
          className="ticket-detail__send-btn"
        >
          {commentMutation.isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Send size={16} />
          )}
        </button>
      </div>
    </div>
  );
};
