/**
 * AI Output Modal Component
 * Display AI-generated content with edit/copy/regenerate
 */

import { useState, useEffect, memo } from 'react'
import { Icon } from '../../ui'

/**
 * Render inline bold text safely
 */
function renderBoldText(text) {
  if (!text) return null
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    if (/^\*\*(.+)\*\*$/.test(part)) {
      return <strong key={i}>{part.slice(2, -2)}</strong>
    }
    return <span key={i}>{part}</span>
  })
}

/**
 * AI Output Modal - Display AI-generated content
 */
export const AIOutputModal = memo(function AIOutputModal({
  title,
  content,
  onClose,
  onRegenerate,
  isRegenerating
}) {
  const [editMode, setEditMode] = useState(false)
  const [editedContent, setEditedContent] = useState(content)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setEditedContent(content)
  }, [content])

  const handleCopy = async () => {
    await navigator.clipboard.writeText(editMode ? editedContent : content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const renderContent = (text) => {
    if (!text) return null
    return text.split('\n').map((line, i) => {
      if (!line.trim()) return <div key={i} className="md-break" />
      if (line.startsWith('## ')) return <h4 key={i} className="md-h2">{line.slice(3)}</h4>
      if (line.startsWith('### ')) return <h5 key={i} className="md-h3">{line.slice(4)}</h5>
      if (/^[•\-\*] /.test(line)) return <li key={i}>{renderBoldText(line.slice(2))}</li>
      return <p key={i}>{renderBoldText(line)}</p>
    })
  }

  return (
    <div className="ai-output-modal-overlay" onClick={onClose}>
      <div className="ai-output-modal" onClick={e => e.stopPropagation()}>
        <div className="ai-output-header">
          <div className="ai-output-title">
            <Icon name="Sparkles" size="md" color="amber" />
            <h3>{title}</h3>
          </div>
          <div className="ai-output-header-actions">
            <button
              className="ai-output-icon-btn"
              onClick={() => setEditMode(!editMode)}
              title={editMode ? 'Preview' : 'Edit'}
            >
              <Icon name={editMode ? 'Eye' : 'Edit2'} size="sm" />
            </button>
            <button className="ai-output-icon-btn" onClick={onClose}>
              <Icon name="X" size="sm" />
            </button>
          </div>
        </div>

        <div className="ai-output-content">
          {editMode ? (
            <textarea
              className="ai-output-textarea"
              value={editedContent}
              onChange={e => setEditedContent(e.target.value)}
              spellCheck={false}
            />
          ) : (
            <div className="ai-output-preview">
              {renderContent(editMode ? editedContent : content)}
            </div>
          )}
        </div>

        <div className="ai-output-actions">
          {onRegenerate && (
            <button
              className={`ai-output-btn secondary ${isRegenerating ? 'loading' : ''}`}
              onClick={onRegenerate}
              disabled={isRegenerating}
            >
              <Icon name={isRegenerating ? 'Loader2' : 'RefreshCw'} size="sm" />
              <span>{isRegenerating ? 'Regenerating...' : 'Regenerate'}</span>
            </button>
          )}
          <div className="ai-output-actions-right">
            <button
              className={`ai-output-btn ${copied ? 'primary' : 'secondary'}`}
              onClick={handleCopy}
            >
              <Icon name={copied ? 'Check' : 'Copy'} size="sm" />
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
            <button className="ai-output-btn ghost" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
})
