/**
 * AI Result Modal
 * Displays AI-generated content with copy functionality
 */
import { useState } from 'react'
import { Button, IconButton, Icon } from '../ui'

export function AIResultModal({ title, content, onClose }) {
    const [copied, setCopied] = useState(false)

    const handleCopy = async () => {
        await navigator.clipboard.writeText(content)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    return (
        <div className="ai-modal-overlay" onClick={onClose}>
            <div className="ai-modal" onClick={e => e.stopPropagation()}>
                <div className="ai-modal-header">
                    <div className="ai-modal-title">
                        <Icon name="Sparkles" size="md" color="amber" />
                        <h3>{title}</h3>
                    </div>
                    <IconButton icon="X" label="Close" onClick={onClose} />
                </div>
                <div className="ai-modal-content">
                    <pre>{content}</pre>
                </div>
                <div className="ai-modal-actions">
                    <Button
                        variant={copied ? 'primary' : 'secondary'}
                        leftIcon={copied ? 'Check' : 'Copy'}
                        onClick={handleCopy}
                    >
                        {copied ? 'Copied!' : 'Copy to Clipboard'}
                    </Button>
                    <Button variant="ghost" onClick={onClose}>Close</Button>
                </div>
            </div>
        </div>
    )
}
