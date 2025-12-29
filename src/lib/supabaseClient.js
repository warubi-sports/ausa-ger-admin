/**
 * Supabase Client Configuration
 *
 * Single source of truth for the Supabase client instance.
 * Import this in all service modules that need database access.
 */
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing Supabase configuration. Check your environment variables.')
}

export const supabase = createClient(
    supabaseUrl || 'https://placeholder.supabase.co',
    supabaseAnonKey || 'placeholder-key',
    {
        auth: {
            // Prevent lock issues by using a short timeout
            lockAcquireTimeout: 1000,
            // Use a no-op lock to avoid cross-tab lock contention
            // WARNING: Do not remove - prevents infinite loading on app startup
            lock: async (name, acquireTimeout, fn) => {
                return await fn()
            },
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true
        },
        global: {
            // Add timeout to ALL Supabase requests to prevent infinite hangs
            // This fixes stale TCP connections after laptop sleep/network switch
            fetch: (url, options = {}) => {
                const controller = new AbortController()
                const timeout = setTimeout(() => controller.abort(), 15000)

                return fetch(url, {
                    ...options,
                    signal: controller.signal
                }).finally(() => clearTimeout(timeout))
            }
        }
    }
)

// Export URL for edge function calls
export { supabaseUrl }
