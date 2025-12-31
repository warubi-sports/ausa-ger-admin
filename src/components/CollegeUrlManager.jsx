/**
 * CollegeUrlManager Component
 * Manages multiple college athletics URLs for transfer players.
 * Allows adding/removing school URLs and triggers scraping for each.
 */
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Button, IconButton, Icon } from './ui'

// Division badge colors
const DIVISION_COLORS = {
    'NCAA Division I': { bg: '#1e40af', text: '#dbeafe' },
    'NCAA D1': { bg: '#1e40af', text: '#dbeafe' },
    'NCAA Division II': { bg: '#166534', text: '#dcfce7' },
    'NCAA D2': { bg: '#166534', text: '#dcfce7' },
    'NCAA Division III': { bg: '#7c3aed', text: '#ede9fe' },
    'NCAA D3': { bg: '#7c3aed', text: '#ede9fe' },
    'NAIA': { bg: '#b45309', text: '#fef3c7' },
    'NJCAA': { bg: '#0d9488', text: '#ccfbf1' },
    'JUCO': { bg: '#0d9488', text: '#ccfbf1' }
}

function DivisionBadge({ division }) {
    if (!division) return null
    const colors = DIVISION_COLORS[division] || { bg: '#475569', text: '#f1f5f9' }
    return (
        <span
            className="division-badge"
            style={{ backgroundColor: colors.bg, color: colors.text }}
        >
            {division.replace('NCAA ', '')}
        </span>
    )
}

export function CollegeUrlManager({ athleteId, onUrlsChange, onScrape }) {
    const [urls, setUrls] = useState([])
    const [loading, setLoading] = useState(true)
    const [adding, setAdding] = useState(false)
    const [newUrl, setNewUrl] = useState('')
    const [newSchool, setNewSchool] = useState('')

    // Load existing college URLs
    useEffect(() => {
        loadUrls()
    }, [athleteId])

    const loadUrls = async () => {
        setLoading(true)
        const { data, error } = await supabase
            .from('athlete_college_urls')
            .select('*')
            .eq('athlete_id', athleteId)
            .order('display_order', { ascending: true })

        if (!error && data) {
            setUrls(data)
            onUrlsChange?.(data)
        }
        setLoading(false)
    }

    const handleAddUrl = async () => {
        if (!newUrl.trim()) return

        const { data, error } = await supabase
            .from('athlete_college_urls')
            .insert({
                athlete_id: athleteId,
                stats_url: newUrl.trim(),
                school_name: newSchool.trim() || extractSchoolFromUrl(newUrl),
                display_order: urls.length,
                is_current: urls.length === 0
            })
            .select()
            .single()

        if (!error && data) {
            setUrls([...urls, data])
            onUrlsChange?.([...urls, data])
            setNewUrl('')
            setNewSchool('')
            setAdding(false)
        }
    }

    const handleRemoveUrl = async (urlId) => {
        const { error } = await supabase
            .from('athlete_college_urls')
            .delete()
            .eq('id', urlId)

        if (!error) {
            const updated = urls.filter(u => u.id !== urlId)
            setUrls(updated)
            onUrlsChange?.(updated)
        }
    }

    const handleUpdateUrl = async (urlId, updates) => {
        const { data, error } = await supabase
            .from('athlete_college_urls')
            .update(updates)
            .eq('id', urlId)
            .select()
            .single()

        if (!error && data) {
            const updated = urls.map(u => u.id === urlId ? data : u)
            setUrls(updated)
            onUrlsChange?.(updated)
        }
    }

    const handleSetCurrent = async (urlId) => {
        // First, unset all current flags
        await supabase
            .from('athlete_college_urls')
            .update({ is_current: false })
            .eq('athlete_id', athleteId)

        // Then set the selected one as current
        await handleUpdateUrl(urlId, { is_current: true })
    }

    // Extract school name from URL
    const extractSchoolFromUrl = (url) => {
        try {
            const hostname = new URL(url).hostname.replace('www.', '')
            // Common patterns: gohofstra.com, scarletknights.com, etc.
            const name = hostname.split('.')[0].replace(/^go/, '')
            return name.charAt(0).toUpperCase() + name.slice(1)
        } catch {
            return 'Unknown School'
        }
    }

    if (loading) {
        return <div className="college-url-manager loading">Loading...</div>
    }

    return (
        <div className="college-url-manager">
            <div className="college-url-header">
                <span className="college-url-title">
                    <Icon name="GraduationCap" size="sm" />
                    College Programs ({urls.length})
                </span>
                {urls.length > 1 && (
                    <span className="transfer-badge">Transfer</span>
                )}
            </div>

            {urls.length === 0 && !adding ? (
                <div className="college-url-empty">
                    <p>No college URLs added yet</p>
                    <Button
                        variant="ghost"
                        size="sm"
                        leftIcon="Plus"
                        onClick={() => setAdding(true)}
                    >
                        Add College URL
                    </Button>
                </div>
            ) : (
                <div className="college-url-list">
                    {urls.map((url, index) => (
                        <div
                            key={url.id}
                            className={`college-url-item ${url.is_current ? 'current' : ''}`}
                        >
                            <div className="college-url-item-header">
                                <span className="school-order">{index + 1}</span>
                                <input
                                    className="school-name-input"
                                    value={url.school_name || ''}
                                    onChange={(e) => handleUpdateUrl(url.id, { school_name: e.target.value })}
                                    placeholder="School name"
                                />
                                <DivisionBadge division={url.division} />
                                {url.is_current && (
                                    <span className="current-badge">Current</span>
                                )}
                            </div>
                            <div className="college-url-item-url">
                                <input
                                    className="url-input"
                                    value={url.stats_url || ''}
                                    onChange={(e) => handleUpdateUrl(url.id, { stats_url: e.target.value })}
                                    placeholder="https://..."
                                />
                            </div>
                            <div className="college-url-item-meta">
                                {url.years_attended && (
                                    <span className="years">{url.years_attended}</span>
                                )}
                                {url.conference && (
                                    <span className="conference">{url.conference}</span>
                                )}
                            </div>
                            <div className="college-url-item-actions">
                                <Button
                                    variant="ghost"
                                    size="xs"
                                    onClick={() => onScrape?.(url)}
                                    title="Scrape stats from this URL"
                                >
                                    Scrape
                                </Button>
                                {!url.is_current && (
                                    <Button
                                        variant="ghost"
                                        size="xs"
                                        onClick={() => handleSetCurrent(url.id)}
                                        title="Set as current school"
                                    >
                                        Set Current
                                    </Button>
                                )}
                                <IconButton
                                    icon="Trash2"
                                    size="xs"
                                    variant="ghost"
                                    onClick={() => handleRemoveUrl(url.id)}
                                    title="Remove URL"
                                />
                            </div>
                        </div>
                    ))}

                    {!adding && (
                        <Button
                            variant="ghost"
                            size="sm"
                            leftIcon="Plus"
                            onClick={() => setAdding(true)}
                            className="add-url-button"
                        >
                            Add Another School
                        </Button>
                    )}
                </div>
            )}

            {adding && (
                <div className="college-url-add-form">
                    <input
                        type="text"
                        value={newSchool}
                        onChange={(e) => setNewSchool(e.target.value)}
                        placeholder="School name (optional)"
                        className="school-input"
                    />
                    <input
                        type="url"
                        value={newUrl}
                        onChange={(e) => setNewUrl(e.target.value)}
                        placeholder="https://athletics.school.edu/roster/..."
                        className="url-input"
                        autoFocus
                    />
                    <div className="add-form-actions">
                        <Button variant="ghost" size="sm" onClick={() => { setAdding(false); setNewUrl(''); setNewSchool('') }}>
                            Cancel
                        </Button>
                        <Button variant="primary" size="sm" onClick={handleAddUrl} disabled={!newUrl.trim()}>
                            Add
                        </Button>
                    </div>
                </div>
            )}
        </div>
    )
}
