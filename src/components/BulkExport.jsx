import { useState } from 'react'
import { Button, IconButton, Icon, useToast, useConfirmDialog } from './ui'
import { generateAthleteProfile } from '../lib/exportUtils'

// Bulk export modal component
export function BulkExport({ athletes, onClose }) {
    const { toast } = useToast()
    const { confirm, ConfirmDialogComponent } = useConfirmDialog()
    const [downloading, setDownloading] = useState(false)
    const [downloaded, setDownloaded] = useState(0)

    const handleDownloadAll = async () => {
        // Confirm bulk download
        const confirmed = await confirm({
            title: `Download ${athletes.length} Files?`,
            message: `This will download ${athletes.length} text files with athlete profiles. Your browser may ask for permission to download multiple files.`,
            confirmText: 'Download All',
            cancelText: 'Cancel',
            variant: 'default'
        })
        if (!confirmed) return

        setDownloading(true)
        setDownloaded(0)

        for (const athlete of athletes) {
            const content = generateAthleteProfile(athlete)
            const filename = `${athlete.first_name}_${athlete.last_name}_profile.txt`
                .toLowerCase()
                .replace(/\s+/g, '_')

            // Create and download file
            const blob = new Blob([content], { type: 'text/plain' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = filename
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            URL.revokeObjectURL(url)

            setDownloaded(prev => prev + 1)

            // Small delay between downloads
            await new Promise(r => setTimeout(r, 300))
        }

        setDownloading(false)
    }

    const handleCopyAll = async () => {
        const allContent = athletes.map(a => generateAthleteProfile(a)).join('\n\n\n')
        await navigator.clipboard.writeText(allContent)
        toast.success(`All ${athletes.length} profiles copied to clipboard!`)
    }

    return (
        <div className="bulk-export-overlay" onClick={onClose} role="presentation">
            <div
                className="bulk-export-modal"
                onClick={e => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="bulk-export-title"
            >
                <div className="bulk-export-header">
                    <Icon name="FileDown" size="lg" color="amber" />
                    <h3 id="bulk-export-title">Export {athletes.length} Athletes</h3>
                    <IconButton
                        icon="X"
                        label="Close"
                        size="md"
                        onClick={onClose}
                    />
                </div>

                <div className="bulk-export-list">
                    {athletes.map(athlete => (
                        <div key={athlete.id} className="export-item">
                            <Icon name="User" size="sm" color="muted" />
                            <span className="export-name">
                                {athlete.first_name} {athlete.last_name}
                            </span>
                            <span className="export-meta">
                                {athlete.sport} • {athlete.position_primary || 'N/A'}
                            </span>
                        </div>
                    ))}
                </div>

                {downloading && (
                    <div className="download-progress">
                        <Icon name="Loader2" size="sm" className="spinner" color="amber" />
                        Downloading {downloaded}/{athletes.length}...
                    </div>
                )}

                <div className="bulk-export-actions">
                    <Button
                        variant="primary"
                        onClick={handleDownloadAll}
                        disabled={downloading}
                        loading={downloading}
                        leftIcon={downloading ? 'Loader2' : 'Download'}
                    >
                        {downloading ? `${downloaded}/${athletes.length}` : 'Download All Files'}
                    </Button>
                    <Button
                        variant="secondary"
                        onClick={handleCopyAll}
                        disabled={downloading}
                        leftIcon="Clipboard"
                    >
                        Copy All to Clipboard
                    </Button>
                </div>

                {/* Confirm dialog for bulk download */}
                {ConfirmDialogComponent}
            </div>
        </div>
    )
}
