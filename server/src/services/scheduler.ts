import cron from 'node-cron'
import { supabase } from '../client'
import { EvolutionService } from './evolution'

// Run every minute
const job = cron.schedule('* * * * *', async () => {
    // console.log('[Scheduler] Running WhatsApp job...') // Reduce noise
    try {
        const now = new Date().toISOString()
        const { data: messages, error } = await supabase
            .from('whatsapp_schedule')
            .select('*')
            .eq('status', 'pending')
            .lte('scheduled_at', now)

        if (error) {
            console.error('[Scheduler] Error fetching pending messages:', error)
            return
        }

        if (!messages || messages.length === 0) return

        console.log(`[Scheduler] Found ${messages.length} messages to send.`)

        for (const msg of messages) {
            try {
                // Find instance for the clinic (user_id)
                // Assuming clinic_id maps to user_id owning the instance
                const { data: instanceData } = await supabase
                    .from('whatsapp_instances')
                    .select('instance_name')
                    .eq('user_id', msg.clinic_id)
                    .single()

                if (!instanceData) {
                    console.error(`[Scheduler] No instance found for clinic/user ${msg.clinic_id}`)
                    await supabase
                        .from('whatsapp_schedule')
                        .update({ status: 'failed' }) // Maybe add error column later
                        .eq('id', msg.id)
                    continue
                }

                const instanceName = instanceData.instance_name

                // Send Message
                console.log(`[Scheduler] Sending to ${msg.patient_phone} via ${instanceName}`)
                await EvolutionService.sendText(instanceName, msg.patient_phone, msg.message_body)

                // Update status
                await supabase
                    .from('whatsapp_schedule')
                    .update({ status: 'sent', sent_at: new Date() })
                    .eq('id', msg.id)

                // Add to history log
                await supabase.from('whatsapp_messages').insert({
                    user_id: msg.clinic_id,
                    patient_name: msg.patient_name,
                    phone: msg.patient_phone,
                    content: msg.message_body,
                    status: 'sent',
                    sent_at: new Date()
                })

                // Handle Birthday Recursion
                if (msg.type === 'birthday') {
                    const nextDate = new Date(msg.scheduled_at)
                    nextDate.setFullYear(nextDate.getFullYear() + 1)

                    console.log(`[Scheduler] Rescheduling birthday for ${msg.patient_name} at ${nextDate.toISOString()}`)

                    await supabase.from('whatsapp_schedule').insert({
                        clinic_id: msg.clinic_id,
                        patient_name: msg.patient_name,
                        patient_phone: msg.patient_phone,
                        message_body: msg.message_body, // Keep same message or fetch template again? Keep same for now.
                        scheduled_at: nextDate.toISOString(),
                        status: 'pending',
                        type: 'birthday'
                    })
                }

                console.log(`[Scheduler] Sent message ${msg.id} successfully`)

            } catch (sendError: any) {
                console.error(`[Scheduler] Failed to send ${msg.id}:`, sendError)
                await supabase
                    .from('whatsapp_schedule')
                    .update({ status: 'failed' })
                    .eq('id', msg.id)
            }
        }

    } catch (err) {
        console.error('[Scheduler] Critical Error:', err)
    }
})

export const startScheduler = () => {
    job.start()
    console.log('[Scheduler] WhatsApp worker started')
}
