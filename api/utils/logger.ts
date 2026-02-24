
import { supabase } from '../client'

export class Logger {
    static async log(level: 'INFO' | 'ERROR' | 'WARN', action: string, message: string, userId?: string, metadata?: any) {
        console.log(`[LOG] [${level}] ${action}: ${message}`, metadata ? JSON.stringify(metadata) : '');

        try {
            // Asynchronous insert to not block response
            supabase
                .from('SYSTEM_LOGS')
                .insert({
                    level,
                    action,
                    message,
                    user_id: userId,
                    metadata
                })
                .then(({ error }) => {
                    if (error) console.error('[Logger] Failed to persist log:', error.message)
                })
        } catch (err) {
            console.error('[Logger] Exception:', err)
        }
    }

    static info(action: string, message: string, userId?: string, metadata?: any) {
        return this.log('INFO', action, message, userId, metadata)
    }

    static error(action: string, message: string, userId?: string, metadata?: any) {
        return this.log('ERROR', action, message, userId, metadata)
    }

    static warn(action: string, message: string, userId?: string, metadata?: any) {
        return this.log('WARN', action, message, userId, metadata)
    }
}
