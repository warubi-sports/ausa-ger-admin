/**
 * OutputModal - Improved AI output display with editing and markdown
 *
 * Features:
 * - Markdown rendering (bold, bullets, headers)
 * - Editable mode for tweaking output
 * - Regenerate button
 * - Copy to clipboard
 */
import { useState, useMemo } from 'react'
import { Button, IconButton, Icon } from '../ui'

/**
 * Parse markdown text into React-safe segments
 * Returns array of { type, content } objects
 */
function parseMarkdown(text) {
    if (!text) return []

    const lines = text.split('\n')
    const segments = []

    for (const line of lines) {
        // Empty line = paragraph break
        if (!line.trim()) {
            segments.push({ type: 'break' })
            continue
        }

        // Headers
        if (line.startsWith('## ')) {
            segments.push({ type: 'h2', content: line.slice(3) })
            continue
        }
        if (line.startsWith('### ')) {
            segments.push({ type: 'h3', content: line.slice(4) })
            continue
        }

        // Horizontal rule
        if (/^[-*]{3,}$/.test(line.trim())) {
            segments.push({ type: 'hr' })
            continue
        }

        // Bullet points
        if (/^[•\-\*] /.test(line)) {
            segments.push({ type: 'li', content: line.slice(2) })
            continue
        }

        // Regular paragraph
        segments.push({ type: 'p', content: line })
    }

    return segments
}

/**
 * Render inline formatting (bold, italic) within text
 */
function renderInline(text) {
    if (!text) return null

    // Split by bold markers first
    const parts = text.split(/(\*\*[^*]+\*\*|__[^_]+__)/g)

    return parts.map((part, i) => {
        // Bold
        if (/^\*\*(.+)\*\*$/.test(part)) {
            return <strong key={i}>{part.slice(2, -2)}</strong>
        }
        if (/^__(.+)__$/.test(part)) {
            return <strong key={i}>{part.slice(2, -2)}</strong>
        }
        // Plain text
        return <span key={i}>{part}</span>
    })
}

/**
 * Render parsed markdown segments as React elements
 */
function MarkdownContent({ segments }) {
    const elements = []
    let currentList = []

    const flushList = () => {
        if (currentList.length > 0) {
            elements.push(
                <ul key={`ul-${elements.length}`} className="md-list">
                    {currentList.map((item, i) => (
                        <li key={i}>{renderInline(item)}</li>
                    ))}
                </ul>
            )
            currentList = []
        }
    }

    for (let i = 0; i < segments.length; i++) {
        const seg = segments[i]

        if (seg.type === 'li') {
            currentList.push(seg.content)
            continue
        }

        // Flush any pending list items
        flushList()

        switch (seg.type) {
            case 'h2':
                elements.push(<h4 key={i} className="md-h2">{renderInline(seg.content)}</h4>)
                break
            case 'h3':
                elements.push(<h5 key={i} className="md-h3">{renderInline(seg.content)}</h5>)
                break
            case 'hr':
                elements.push(<hr key={i} className="md-hr" />)
                break
            case 'break':
                elements.push(<div key={i} className="md-break" />)
                break
            case 'p':
            default:
                elements.push(<p key={i} className="md-p">{renderInline(seg.content)}</p>)
        }
    }

    // Flush any remaining list items
    flushList()

    return <>{elements}</>
}

export function OutputModal({
    title,
    content,
    onClose,
    onRegenerate,
    isRegenerating = false
}) {
    const [editMode, setEditMode] = useState(false)
    const [editedContent, setEditedContent] = useState(content)
    const [copied, setCopied] = useState(false)

    // Re-sync edited content when new content comes in
    useMemo(() => {
        setEditedContent(content)
    }, [content])

    const displayContent = editMode ? editedContent : content
    const segments = useMemo(() => parseMarkdown(displayContent), [displayContent])

    const handleCopy = async () => {
        const textToCopy = editMode ? editedContent : content
        await navigator.clipboard.writeText(textToCopy)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    const toggleEdit = () => {
        if (editMode) {
            // Exiting edit mode - keep changes
            setEditMode(false)
        } else {
            // Entering edit mode
            setEditedContent(content)
            setEditMode(true)
        }
    }

    return (
        <div className="output-modal-overlay" onClick={onClose}>
            <div className="output-modal" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="output-modal-header">
                    <div className="output-modal-title">
                        <Icon name="Sparkles" size="md" color="amber" />
                        <h3>{title}</h3>
                    </div>
                    <div className="output-modal-header-actions">
                        <IconButton
                            icon={editMode ? 'Eye' : 'Edit2'}
                            label={editMode ? 'Preview' : 'Edit'}
                            onClick={toggleEdit}
                            size="sm"
                        />
                        <IconButton icon="X" label="Close" onClick={onClose} />
                    </div>
                </div>

                {/* Content */}
                <div className="output-modal-content">
                    {editMode ? (
                        <textarea
                            className="output-edit-area"
                            value={editedContent}
                            onChange={e => setEditedContent(e.target.value)}
                            spellCheck={false}
                        />
                    ) : (
                        <div className="output-preview">
                            <MarkdownContent segments={segments} />
                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="output-modal-actions">
                    {onRegenerate && (
                        <Button
                            variant="ghost"
                            leftIcon={isRegenerating ? 'Loader2' : 'RefreshCw'}
                            onClick={onRegenerate}
                            disabled={isRegenerating}
                        >
                            {isRegenerating ? 'Regenerating...' : 'Regenerate'}
                        </Button>
                    )}
                    <div className="output-modal-actions-right">
                        <Button
                            variant={copied ? 'primary' : 'secondary'}
                            leftIcon={copied ? 'Check' : 'Copy'}
                            onClick={handleCopy}
                        >
                            {copied ? 'Copied!' : 'Copy'}
                        </Button>
                        <Button variant="ghost" onClick={onClose}>
                            Close
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    )
}
