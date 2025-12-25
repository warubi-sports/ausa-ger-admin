import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Button, IconButton, Icon, useToast } from './ui'

// Common countries (most common at top)
const COUNTRIES = [
    '🇩🇪 Germany',
    '🇺🇸 USA',
    '🇨🇦 Canada',
    '🇦🇹 Austria',
    '🇨🇭 Switzerland',
    '—', // separator
    '🇦🇷 Argentina',
    '🇦🇺 Australia',
    '🇧🇪 Belgium',
    '🇧🇷 Brazil',
    '🇨🇴 Colombia',
    '🇩🇰 Denmark',
    '🇫🇷 France',
    '🇬🇧 United Kingdom',
    '🇮🇹 Italy',
    '🇯🇵 Japan',
    '🇲🇽 Mexico',
    '🇳🇱 Netherlands',
    '🇳🇴 Norway',
    '🇪🇸 Spain',
    '🇸🇪 Sweden',
    '🌍 Other'
]

const SPORTS = ['Soccer', 'Volleyball', 'Golf', 'Track & Field', 'Other']
const GENDERS = ['Male', 'Female']

export function QuickAddAthlete({ onClose, onSuccess }) {
    const { toast } = useToast()
    const [loading, setLoading] = useState(false)
    const [scouts, setScouts] = useState([])
    const [openAfterAdd, setOpenAfterAdd] = useState(true)
    const [form, setForm] = useState({
        first_name: '',
        last_name: '',
        sport: 'Soccer',
        gender: 'Male',
        country: '🇩🇪 Germany',
        scout_id: '',
        pipedrive_deal_url: ''
    })

    useEffect(() => {
        loadScouts()
    }, [])

    const loadScouts = async () => {
        try {
            const { data, error } = await supabase
                .from('scouts')
                .select('id, first_name, last_name, role')
                .eq('is_active', true)
                .order('first_name')

            if (error) throw error
            setScouts(data || [])
        } catch (err) {
            console.error('Failed to load scouts:', err)
            // If scouts table doesn't exist yet, continue without it
            setScouts([])
        }
    }

    const handleChange = (field, value) => {
        setForm(prev => ({ ...prev, [field]: value }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!form.first_name.trim() || !form.last_name.trim()) {
            toast.warning('Please enter first and last name')
            return
        }

        setLoading(true)
        try {
            // Generate athlete_id from name + timestamp
            const timestamp = Date.now().toString(36)
            const athlete_id = `${form.first_name.toLowerCase().slice(0, 3)}${form.last_name.toLowerCase().slice(0, 3)}-${timestamp}`

            // Clean country (remove emoji prefix)
            const country = form.country.replace(/^[^\s]+\s/, '')

            const newAthlete = {
                athlete_id,
                first_name: form.first_name.trim(),
                last_name: form.last_name.trim(),
                sport: form.sport,
                gender: form.gender,
                citizenship_1: country,
                country_residence: country,
                scout_id: form.scout_id || null,
                pipedrive_deal_url: form.pipedrive_deal_url.trim() || null,
                process_status: 'building profile',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            }

            const { data, error } = await supabase
                .from('athletes')
                .insert(newAthlete)
                .select()
                .single()

            if (error) throw error

            // Success!
            if (onSuccess) {
                onSuccess(data, openAfterAdd)
            }
            onClose()
        } catch (err) {
            console.error('Failed to add athlete:', err)
            toast.error('Failed to add athlete: ' + err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="quick-add-overlay" onClick={onClose} role="presentation">
            <div
                className="quick-add-modal"
                onClick={e => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="quick-add-title"
            >
                <div className="quick-add-header">
                    <Icon name="UserPlus" size="lg" color="amber" />
                    <h3 id="quick-add-title">Quick Add Athlete</h3>
                    <IconButton
                        icon="X"
                        label="Close"
                        size="md"
                        onClick={onClose}
                    />
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="quick-add-form">
                        {/* Name Row */}
                        <div className="form-row two-col">
                            <div className="form-group">
                                <label>First Name *</label>
                                <input
                                    type="text"
                                    value={form.first_name}
                                    onChange={e => handleChange('first_name', e.target.value)}
                                    placeholder="John"
                                    autoFocus
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Last Name *</label>
                                <input
                                    type="text"
                                    value={form.last_name}
                                    onChange={e => handleChange('last_name', e.target.value)}
                                    placeholder="Smith"
                                    required
                                />
                            </div>
                        </div>

                        {/* Sport & Gender Row */}
                        <div className="form-row two-col">
                            <div className="form-group">
                                <label>Sport</label>
                                <select
                                    value={form.sport}
                                    onChange={e => handleChange('sport', e.target.value)}
                                >
                                    {SPORTS.map(s => (
                                        <option key={s} value={s}>{s}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Gender</label>
                                <select
                                    value={form.gender}
                                    onChange={e => handleChange('gender', e.target.value)}
                                >
                                    {GENDERS.map(g => (
                                        <option key={g} value={g}>{g}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Country Row */}
                        <div className="form-group">
                            <label>Country</label>
                            <select
                                value={form.country}
                                onChange={e => handleChange('country', e.target.value)}
                            >
                                {COUNTRIES.map(c => (
                                    c === '—'
                                        ? <option key="sep" disabled>──────────</option>
                                        : <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>

                        {/* Scout Row */}
                        <div className="form-group">
                            <label>Scout / Agent</label>
                            <select
                                value={form.scout_id}
                                onChange={e => handleChange('scout_id', e.target.value)}
                            >
                                <option value="">— Select scout —</option>
                                {scouts.map(s => (
                                    <option key={s.id} value={s.id}>
                                        {s.first_name} {s.last_name} {s.role && `(${s.role})`}
                                    </option>
                                ))}
                            </select>
                            {scouts.length === 0 && (
                                <span className="hint">Run migration to add scouts</span>
                            )}
                        </div>

                        {/* Pipedrive Row */}
                        <div className="form-group">
                            <label>Pipedrive Deal URL</label>
                            <input
                                type="url"
                                value={form.pipedrive_deal_url}
                                onChange={e => handleChange('pipedrive_deal_url', e.target.value)}
                                placeholder="https://yourcompany.pipedrive.com/deal/123"
                            />
                        </div>

                        {/* Open after add checkbox */}
                        <div className="form-group checkbox-group">
                            <label>
                                <input
                                    type="checkbox"
                                    checked={openAfterAdd}
                                    onChange={e => setOpenAfterAdd(e.target.checked)}
                                />
                                Open detail panel after adding
                            </label>
                        </div>
                    </div>

                    <div className="quick-add-actions">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={onClose}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={loading}
                            loading={loading}
                            leftIcon={loading ? 'Loader2' : 'Check'}
                        >
                            {loading ? 'Adding...' : 'Add Athlete'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    )
}
