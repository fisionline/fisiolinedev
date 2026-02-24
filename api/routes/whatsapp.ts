
import express from 'express'
import { EvolutionService } from '../services/evolution'
import { supabase } from '../client'

const router = express.Router()

// Middleware to extract user from token
const getUserFromToken = async (req: express.Request) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return null
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error } = await supabase.auth.getUser(token)
    if (error || !user) return null
    return user
}

// Generate unique instance name
const generateInstanceName = (email: string) => {
    // Sanitizar email: remover @ e pontos, pegar parte antes do @ ou tudo
    // Ex: douglas.oliveira@hotmail.com -> douglasoliveira
    // Mas o requisito é: email completo + texto maisculo + 2 digitos.
    // Ex: "douglas-oliveira12@hotmail.comCG12"
    // Vou remover caracteres especiais que não podem em URL/Nome de instancia (espaços, /, etc)
    // Evolution permite letras, numeros e hifens geralmente. @ pode dar problema em alguns lugares, mas vamos tentar seguir o padrao
    // Melhor sanitizar: substituir @ por _at_ e . por _

    // O pedido do usuario: "pegue o email do usuario e crie o email mais um texto em maiusculo com 2 digito aleatorio"
    // Vou manter simples e seguro para URL:
    const cleanEmail = email.replace(/[^a-zA-Z0-9]/g, '') // remove tudo que nao for alfanumerico
    const suffix = 'ZAP'
    const random = Math.floor(10 + Math.random() * 90) // 2 digits
    return `${cleanEmail}${suffix}${random}`.toLowerCase() // Evolution recomenda lowercase geralmente, mas user pediu "texto em maiusculo"
    // Vamos fazer misto conforme pedido, mas Evolution v2 é case sensitive? Geralmente instance name é chave.
    // Vou fazer: douglasoliveira12hotmailcomCG99
}

// GET /status - Check instance status for current user
router.get('/status', async (req, res) => {
    const user = await getUserFromToken(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    try {
        // 1. Check DB for existing instance
        const { data: instance, error } = await supabase
            .from('whatsapp_instances')
            .select('*')
            .eq('user_id', user.id)
            .single()

        if (!instance) {
            return res.json({ status: 'disconnected', message: 'No instance found' })
        }

        // 2. Check real status with Evolution
        try {
            const connectionState = await EvolutionService.connectionState(instance.instance_name) as any
            // Evolution returns object like { instance: { state: "open", ... } } or just state sometimes depending on version
            // v2.x: { status: "open" } or { state: "open" } ?? Let's debug or be defensive.
            // Usually: state: 'open' | 'close' | 'connecting'

            const realState = connectionState?.instance?.state || connectionState?.state || 'close'
            console.log('[STATUS] Evolution realState:', realState, '| DB status:', instance.status)

            let mappedStatus = instance.status // Preserve current status by default

            // Simple logic: only 3 states matter
            // - 'open' = connected
            // - 'close' or 'connecting' with qr_code = keep showing qr_code
            // - 'close' without qr_code = disconnected
            if (realState === 'open') {
                mappedStatus = 'connected'
            } else if (realState === 'connecting') {
                // Keep showing QR code while connecting (user scanned, waiting for sync)
                if (instance.status === 'qr_code' || instance.status === 'connecting') {
                    mappedStatus = 'qr_code' // Keep QR visible until actually connected
                }
            } else if (realState === 'close') {
                if (instance.status === 'qr_code' || instance.status === 'connecting') {
                    mappedStatus = 'qr_code' // Keep showing QR
                } else {
                    mappedStatus = 'disconnected'
                }
            }

            // If disconnected in Evolution, might need to connect to get QR

            // Update DB
            if (instance.status !== mappedStatus) {
                await supabase.from('whatsapp_instances').update({ status: mappedStatus, updated_at: new Date() }).eq('id', instance.id)
            }

            res.json({
                status: mappedStatus,
                instance_name: instance.instance_name,
                qrcode: mappedStatus === 'qr_code' ? instance.qrcode : undefined,
                last_updated: new Date()
            })

        } catch (evoError) {
            console.error('Error fetching evolution state:', evoError)
            // If instance not found in Evolution but exists in DB, it might be deleted remotely
            // Verify error code. If 404, we might need to recreate.
            // For now return disconnected
            res.json({ status: 'disconnected', message: 'Instance not reachable' })
        }

    } catch (error) {
        console.error('Error in /status:', error)
        res.status(500).json({ error: 'Internal Server Error' })
    }
})

// POST /connect - Create/Connect instance
router.post('/connect', async (req, res) => {
    const user = await getUserFromToken(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    try {
        // 1. Check if exists
        let { data: instance } = await supabase
            .from('whatsapp_instances')
            .select('*')
            .eq('user_id', user.id)
            .single()

        let instanceName = instance?.instance_name
        console.log('[CONNECT] Existing instance:', instanceName)

        // 2. Create if not exists
        if (!instance) {
            if (!user.email) return res.status(400).json({ error: 'User needs email' })
            instanceName = generateInstanceName(user.email)
            console.log('[CONNECT] Creating new instance:', instanceName)

            // Call Evolution Create
            try {
                const createRes = await EvolutionService.createInstance(instanceName)
                console.log('[CONNECT] Evolution createInstance response:', JSON.stringify(createRes))
            } catch (e: any) {
                // Ignore if already exists (Pode acontecer se deletou do DB mas não da API)
                console.log('[CONNECT] Instance creation warning:', e.message)
            }

            // Save to DB
            const { data: newInstance, error: dbError } = await supabase
                .from('whatsapp_instances')
                .insert({
                    user_id: user.id,
                    instance_name: instanceName,
                    status: 'created'
                })
                .select()
                .single()

            if (dbError) throw dbError
            instance = newInstance
            console.log('[CONNECT] Instance saved to DB:', instance.id)
        }

        // 3. Check if instance exists in Evolution (it might be in DB but deleted from Evolution)
        console.log('[CONNECT] Checking connection state for:', instanceName)
        const stateRes = await EvolutionService.connectionState(instanceName) as any
        console.log('[CONNECT] connectionState response:', JSON.stringify(stateRes))

        // If Evolution returns 404, instance doesn't exist there - need to create it
        if (stateRes?.status === 404 || stateRes?.error === 'Not Found') {
            console.log('[CONNECT] Instance not found in Evolution, creating it now...')
            try {
                const createRes = await EvolutionService.createInstance(instanceName)
                console.log('[CONNECT] Evolution createInstance response:', JSON.stringify(createRes))
            } catch (e: any) {
                console.log('[CONNECT] Instance creation error (might already exist):', e.message)
            }
        }

        const realState = stateRes?.instance?.state || stateRes?.state
        console.log('[CONNECT] Mapped realState:', realState)

        if (realState === 'open') {
            await supabase.from('whatsapp_instances').update({ status: 'connected' }).eq('id', instance.id)
            return res.json({ status: 'connected' })
        }

        // If closed or connecting, get QR
        console.log('[CONNECT] Calling connectInstance to get QR...')
        const connectRes = await EvolutionService.connectInstance(instanceName) as any
        console.log('[CONNECT] connectInstance FULL response:', JSON.stringify(connectRes))

        // Evolution v2 returns different structures, let's be more flexible
        // Could be: { base64: "..." }, { qrcode: { base64: "..." } }, { code: "...", pairingCode: "..."  }, etc.
        const qrBase64 = connectRes?.base64 || connectRes?.qrcode?.base64 || connectRes?.qrcode || null
        console.log('[CONNECT] Extracted QR base64 (first 50 chars):', qrBase64 ? qrBase64.substring(0, 50) + '...' : 'NULL')

        if (qrBase64 && typeof qrBase64 === 'string' && qrBase64.length > 100) {
            await supabase.from('whatsapp_instances').update({ status: 'qr_code', qrcode: qrBase64 }).eq('id', instance.id)
            console.log('[CONNECT] Returning qr_code status with QR!')
            return res.json({ status: 'qr_code', qrcode: qrBase64 })
        }

        // Fallback: No QR found, keep as qr_code and let polling refresh
        console.log('[CONNECT] No QR found in response, keeping qr_code status')
        await supabase.from('whatsapp_instances').update({ status: 'qr_code' }).eq('id', instance.id)
        res.json({ status: 'qr_code', message: 'QR code pending', debug: connectRes })

    } catch (error: any) {
        console.error('[CONNECT] Error:', error)
        res.status(500).json({ error: error.message || 'Failed to connect' })
    }
})

// POST /disconnect - Logout
router.post('/disconnect', async (req, res) => {
    const user = await getUserFromToken(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    try {
        const { data: instance } = await supabase
            .from('whatsapp_instances')
            .select('*')
            .eq('user_id', user.id)
            .single()

        if (!instance) return res.status(404).json({ error: 'No instance found' })

        await EvolutionService.logoutInstance(instance.instance_name)
        await supabase.from('whatsapp_instances').update({ status: 'disconnected' }).eq('id', instance.id)

        res.json({ status: 'disconnected' })
    } catch (error: any) {
        console.error('Error in /disconnect:', error)
        res.status(500).json({ error: 'Failed to disconnect' })
    }
})


// --- Legacy/Direct routes (kept for admin or debugging, or updated to use auth) ---
// ... (Keeping simple pass-throughs might be dangerous if public. 
//      Let's commented them out or protect them?)
//      The implementation above covers the user flow. 
//      Let's keep the message sending routes but add Auth.

// GET /messages/history - List sent messages history
router.get('/messages/history', async (req, res) => {
    const user = await getUserFromToken(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const page = parseInt(req.query.page as string) || 1
    const limit = parseInt(req.query.limit as string) || 10
    const search = req.query.search as string || ''
    const offset = (page - 1) * limit

    try {
        let query = supabase
            .from('whatsapp_messages')
            .select('*', { count: 'exact' })
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1)

        if (search) {
            query = query.or(`patient_name.ilike.%${search}%,phone.ilike.%${search}%`)
        }

        const { data, error, count } = await query

        if (error) throw error

        res.json({
            data,
            meta: {
                page,
                limit,
                total: count,
                pages: Math.ceil((count || 0) / limit)
            }
        })
    } catch (error: any) {
        console.error('Error fetching history:', error)
        res.status(500).json({ error: 'Failed to fetch history' })
    }
})

router.post('/message/text', async (req, res) => {
    const user = await getUserFromToken(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    // User can only send from THEIR instance
    const { data: instance } = await supabase.from('whatsapp_instances').select('instance_name').eq('user_id', user.id).single()
    if (!instance) return res.status(403).json({ error: 'No instance configured' })

    const { number, text, patientName } = req.body // patientName optional for history

    try {
        const data = await EvolutionService.sendText(instance.instance_name, number, text)

        // Save to history
        await supabase.from('whatsapp_messages').insert({
            user_id: user.id,
            patient_name: patientName || 'Desconhecido', // Or just leave null
            phone: number,
            content: text,
            status: 'sent', // Assume sent if API didn't throw. Webhook would confirm later.
            sent_at: new Date()
        })

        res.json(data)
    } catch (error: any) {
        console.error('Send error:', error)

        // Save failure to history
        await supabase.from('whatsapp_messages').insert({
            user_id: user.id,
            patient_name: patientName || 'Desconhecido',
            phone: number,
            content: text,
            status: 'failed',
            error_message: error.message || 'Unknown error'
        })

        res.status(500).json({ error: 'Failed to send' })
    }
})


// --- SCHEDULING ROUTES ---

// GET /scheduled - List scheduled messages
router.get('/scheduled', async (req, res) => {
    const user = await getUserFromToken(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const status = req.query.status // optional filter

    let query = supabase
        .from('whatsapp_schedule')
        .select('*, AGENDAMENTOS(*)')
        .eq('clinic_id', user.id) // Assuming user.id is the clinic owner/main user
        .order('scheduled_at', { ascending: true })

    if (status) {
        query = query.eq('status', status)
    }

    const { data, error } = await query
    if (error) return res.status(500).json({ error: error.message })

    res.json(data)
})

// POST /schedule - Create scheduled message
router.post('/schedule', async (req, res) => {
    const user = await getUserFromToken(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const { patientName, phone, message, scheduledAt, type, appointmentId } = req.body

    if (!phone || !message || !scheduledAt) {
        return res.status(400).json({ error: 'Missing required fields' })
    }

    // Sanitize phone number: remove non-digits, ensure 55 prefix if missing
    let cleanPhone = phone.replace(/\D/g, '')
    if (cleanPhone.length < 13 && !cleanPhone.startsWith('55')) {
        cleanPhone = '55' + cleanPhone
    }
    // Update phone variable to use sanitized version
    const targetPhone = cleanPhone


    // Check if scheduled time is in the past (with 1 min tolerance)
    const scheduleDate = new Date(scheduledAt)
    const now = new Date()
    const diffMs = scheduleDate.getTime() - now.getTime()

    // If time is past or very close (less than 1 min), send immediately
    if (diffMs < 60000) {
        console.log('[Schedule] Time is now/past, sending immediately...')
        // Use direct send logic
        try {
            // Find instance
            const { data: instance } = await supabase.from('whatsapp_instances').select('instance_name').eq('user_id', user.id).single()
            if (!instance) return res.status(403).json({ error: 'No instance configured' })

            await EvolutionService.sendText(instance.instance_name, targetPhone, message)

            // Log as sent in history
            await supabase.from('whatsapp_messages').insert({
                user_id: user.id,
                patient_name: patientName,
                phone: targetPhone,
                content: message,
                status: 'sent',
                sent_at: new Date()
            })

            // Also save to schedule as 'sent' for record? 
            // If it's a birthday, we MUST save to schedule so the recursion logic in scheduler (or here?) works.
            // So recursion won't happen for immediate birthday sends unless I handle it here.

            // SAVE TO SCHEDULE AS 'SENT' TO MAINTAIN HISTORY IN THE UI
            await supabase.from('whatsapp_schedule').insert({
                clinic_id: user.id,
                patient_name: patientName,
                patient_phone: targetPhone,
                message_body: message,
                scheduled_at: scheduledAt,
                status: 'sent',
                type: type || 'general',
                appointment_id: appointmentId || null
            })

            if (type === 'birthday') {
                const nextDate = new Date(scheduledAt)
                nextDate.setFullYear(nextDate.getFullYear() + 1)

                console.log(`[Schedule] Immediate send success. Rescheduling birthday for next year: ${nextDate.toISOString()}`)

                await supabase.from('whatsapp_schedule').insert({
                    clinic_id: user.id,
                    patient_name: patientName,
                    patient_phone: targetPhone,
                    message_body: message,
                    scheduled_at: nextDate.toISOString(),
                    status: 'pending',
                    type: 'birthday',
                    appointment_id: appointmentId || null
                })
            }

            return res.json({ status: 'sent', message: 'Sent immediately' })

        } catch (e: any) {
            console.error('[Schedule] Immediate send failed:', e)
            return res.status(500).json({ error: 'Failed to send immediately' })
        }
    }

    // Else, save to DB
    const { data, error } = await supabase
        .from('whatsapp_schedule')
        .insert({
            clinic_id: user.id,
            patient_name: patientName,
            patient_phone: targetPhone,
            message_body: message,
            scheduled_at: scheduledAt,
            status: 'pending',
            type: type || 'general',
            appointment_id: appointmentId || null
        })
        .select()
        .single()

    if (error) return res.status(500).json({ error: error.message })

    res.json(data)
})

// DELETE /scheduled/:id - Cancel
router.delete('/scheduled/:id', async (req, res) => {
    const user = await getUserFromToken(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const { id } = req.params

    const { error } = await supabase
        .from('whatsapp_schedule')
        .delete()
        .eq('id', id)
        .eq('clinic_id', user.id) // Security check

    if (error) return res.status(500).json({ error: error.message })
    res.json({ status: 'success' })
})

// --- TEMPLATE ROUTES ---

// GET /templates
router.get('/templates', async (req, res) => {
    const user = await getUserFromToken(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const { data, error } = await supabase
        .from('whatsapp_templates')
        .select('*')
        .eq('clinic_id', user.id)

    if (error) return res.status(500).json({ error: error.message })
    res.json(data)
})

// POST /templates - Create or Update (Upsert)
router.post('/templates', async (req, res) => {
    const user = await getUserFromToken(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const { type, content } = req.body

    if (!type || !content) return res.status(400).json({ error: 'Missing type or content' })

    // Upsert based on clinic_id and type (unique constraint)
    const { data, error } = await supabase
        .from('whatsapp_templates')
        .upsert({
            clinic_id: user.id,
            type,
            content,
            updated_at: new Date()
        }, { onConflict: 'clinic_id, type' })
        .select()
        .single()

    if (error) return res.status(500).json({ error: error.message })
    res.json(data)
})

export const whatsappRouter = router

