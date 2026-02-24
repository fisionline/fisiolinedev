import { config } from 'dotenv'
import path from 'path'
import fs from 'fs'

console.log('[EnvConfig] Environment check...')

// Helper to try loading .env from a path
const loadEnv = (relativePath: string) => {
    const envPath = path.resolve(__dirname, relativePath)
    if (fs.existsSync(envPath)) {
        console.log(`[EnvConfig] Found .env at: ${envPath}`)
        const result = config({ path: envPath })
        if (result.error) {
            console.error(`[EnvConfig] Error parsing .env at ${envPath}:`, result.error)
            return false
        }
        return true
    }
    return false
}

// Try multiple locations
const loaded = loadEnv('../.env') || loadEnv('../../.env') || loadEnv('./.env')

if (!loaded) {
    if (process.env.SUPABASE_URL) {
        console.log('[EnvConfig] ✅ Environment variables already loaded (likely by Vercel/System)')
    } else {
        console.warn('[EnvConfig] ⚠️ Could not find .env file in obvious locations and variables are missing!')
    }
} else {
    console.log('[EnvConfig] ✅ Loaded .env file successfully')
}

const key = process.env.ASAAS_API_KEY
console.log(`[EnvConfig] ASAAS_API_KEY loaded: ${key ? 'YES' : 'NO'} (Length: ${key?.length})`)
