import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Helper functions for athlete operations
export async function getAthletes(filters = {}) {
    let query = supabase
        .from('athletes')
        .select('*')
        .order('athlete_id', { ascending: true })

    if (filters.sport) {
        query = query.eq('sport', filters.sport)
    }
    if (filters.status) {
        query = query.eq('process_status', filters.status)
    }
    if (filters.search) {
        query = query.or(`first_name.ilike.%${filters.search}%,last_name.ilike.%${filters.search}%`)
    }

    const { data, error } = await query
    if (error) throw error
    return data
}

export async function updateAthlete(id, updates) {
    const { data, error } = await supabase
        .from('athletes')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single()

    if (error) throw error
    return data
}

export async function getAthleteStats() {
    const { data, error } = await supabase
        .from('athletes')
        .select('sport, process_status, gender')

    if (error) throw error

    const stats = {
        total: data.length,
        bySport: {},
        byStatus: {},
        byGender: {}
    }

    data.forEach(a => {
        stats.bySport[a.sport] = (stats.bySport[a.sport] || 0) + 1
        stats.byStatus[a.process_status] = (stats.byStatus[a.process_status] || 0) + 1
        stats.byGender[a.gender] = (stats.byGender[a.gender] || 0) + 1
    })

    return stats
}
