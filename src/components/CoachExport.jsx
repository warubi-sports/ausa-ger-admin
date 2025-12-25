import { useState } from 'react'
import { generateAthleteProfile } from '../lib/exportUtils'

export function CoachExport({ athlete, onClose }) {
    const [format, setFormat] = useState('text')
    const [copied, setCopied] = useState(false)

    const content = generateAthleteProfile(athlete, format)

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(content)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch (err) {
            console.error('Failed to copy:', err)
        }
    }

    const handleDownload = () => {
        const blob = new Blob([content], { type: 'text/plain' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${athlete.first_name}_${athlete.last_name}_profile.txt`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
    }

    return (
        <div className="coach-export-modal" onClick={onClose}>
            <div className="coach-export-panel" onClick={e => e.stopPropagation()}>
                <div className="export-header">
                    <h3>📤 Export for Coach</h3>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>

                <div className="export-options">
                    <label className={format === 'text' ? 'active' : ''}>
                        <input
                            type="radio"
                            name="format"
                            value="text"
                            checked={format === 'text'}
                            onChange={() => setFormat('text')}
                        />
                        📋 Text Profile
                    </label>
                    <label className={format === 'email' ? 'active' : ''}>
                        <input
                            type="radio"
                            name="format"
                            value="email"
                            checked={format === 'email'}
                            onChange={() => setFormat('email')}
                        />
                        ✉️ Email Template
                    </label>
                </div>

                <div className="export-preview">
                    <pre>{content}</pre>
                </div>

                <div className="export-actions">
                    <button className="btn-copy" onClick={handleCopy}>
                        {copied ? '✅ Copied!' : '📋 Copy to Clipboard'}
                    </button>
                    <button className="btn-download" onClick={handleDownload}>
                        💾 Download .txt
                    </button>
                </div>
            </div>
        </div>
    )
}
