import { fetch, Agent } from 'undici'

// Create a custom dispatcher to tweak timeouts
const dispatcher = new Agent({
    connect: { timeout: 60000 },
    bodyTimeout: 60000,
    headersTimeout: 60000
})

// Helper wrapper for fetch to use our dispatcher
const fetchWithTimeout = (url: string, init?: any) => {
    return fetch(url, { ...init, dispatcher } as any)
}

const getApiUrl = () => process.env.EVOLUTION_API_URL || 'https://evolutionapi-evolution-api.xfw8mz.easypanel.host'
const getApiKey = () => process.env.EVOLUTION_API_KEY || '429683C4C977415CAAFCCE10F7D57E11'

const getHeaders = () => {
    const apiKey = getApiKey()
    return {
        'Content-Type': 'application/json',
        'apikey': apiKey
    }
}

export const EvolutionService = {
    async createInstance(instanceName: string, integration: string = 'WHATSAPP-BAILEYS') {
        const apiUrl = getApiUrl()
        const headers = getHeaders()

        try {
            console.log(`[EvolutionService] Creating instance: ${instanceName}`)
            const res = await fetchWithTimeout(`${apiUrl}/instance/create`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    instanceName,
                    qrcode: true,
                    integration
                })
            })
            const data = await res.json()
            return data
        } catch (error) {
            console.error('[EvolutionService] Error creating instance:', error)
            throw error
        }
    },

    async fetchInstances() {
        const apiUrl = getApiUrl()
        const headers = getHeaders()

        try {
            const res = await fetchWithTimeout(`${apiUrl}/instance/fetchInstances`, { headers })
            const data = await res.json()
            return data
        } catch (error) {
            console.error('[EvolutionService] Error fetching instances:', error)
            throw error
        }
    },

    async connectInstance(instanceName: string) {
        const apiUrl = getApiUrl()
        const headers = getHeaders()

        try {
            console.log(`[EvolutionService] Connecting instance: ${instanceName}`)
            const res = await fetchWithTimeout(`${apiUrl}/instance/connect/${instanceName}`, { headers })
            const data = await res.json()
            return data
        } catch (error) {
            console.error('[EvolutionService] Error connecting instance:', error)
            throw error
        }
    },

    async logoutInstance(instanceName: string) {
        const apiUrl = getApiUrl()
        const headers = getHeaders()

        try {
            console.log(`[EvolutionService] Logging out instance: ${instanceName}`)
            const res = await fetchWithTimeout(`${apiUrl}/instance/logout/${instanceName}`, {
                method: 'DELETE',
                headers
            })
            const data = await res.json()
            return data
        } catch (error) {
            console.error('[EvolutionService] Error logging out instance:', error)
            throw error
        }
    },

    async deleteInstance(instanceName: string) {
        const apiUrl = getApiUrl()
        const headers = getHeaders()

        try {
            console.log(`[EvolutionService] Deleting instance: ${instanceName}`)
            const res = await fetchWithTimeout(`${apiUrl}/instance/delete/${instanceName}`, {
                method: 'DELETE',
                headers
            })
            const data = await res.json()
            return data
        } catch (error) {
            console.error('[EvolutionService] Error deleting instance:', error)
            throw error
        }
    },

    async connectionState(instanceName: string) {
        const apiUrl = getApiUrl()
        const headers = getHeaders()

        try {
            const res = await fetchWithTimeout(`${apiUrl}/instance/connectionState/${instanceName}`, { headers })
            const data = await res.json()
            return data
        } catch (error) {
            console.error('[EvolutionService] Error checking connection state:', error)
            throw error
        }
    },

    async sendText(instanceName: string, number: string, text: string) {
        const apiUrl = getApiUrl()
        const headers = getHeaders()

        try {
            console.log(`[EvolutionService] Sending text from ${instanceName} to ${number}`)
            const res = await fetchWithTimeout(`${apiUrl}/message/sendText/${instanceName}`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    number,
                    text
                })
            })
            const data = await res.json()
            return data
        } catch (error) {
            console.error('[EvolutionService] Error sending text:', error)
            throw error
        }
    },

    async sendMedia(instanceName: string, content: {
        number: string,
        mediaType: 'image' | 'video' | 'document' | 'audio',
        mediaUrl: string,
        caption?: string,
        fileName?: string,
        mimeType?: string
    }) {
        const apiUrl = getApiUrl()
        const headers = getHeaders()

        try {
            console.log(`[EvolutionService] Sending media from ${instanceName} to ${content.number}`)
            const res = await fetchWithTimeout(`${apiUrl}/message/sendMedia/${instanceName}`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    number: content.number,
                    mediatype: content.mediaType,
                    mimetype: content.mimeType, // optional
                    caption: content.caption,
                    media: content.mediaUrl,
                    fileName: content.fileName
                })
            })
            const data = await res.json()
            return data
        } catch (error) {
            console.error('[EvolutionService] Error sending media:', error)
            throw error
        }
    },

    async fetchProfilePictureUrl(instanceName: string, number: string) {
        const apiUrl = getApiUrl()
        const headers = getHeaders()
        try {
            // Removing non-numeric characters from number just in case
            const cleanNumber = number.replace(/\D/g, '')
            const res = await fetchWithTimeout(`${apiUrl}/chat/fetchProfilePictureUrl/${instanceName}`, {
                method: 'POST',
                headers,
                body: JSON.stringify({ number: cleanNumber })
            })
            const data = await res.json()
            return data
        } catch (error) {
            console.error('[EvolutionService] Error fetching profile picture:', error)
            throw error
        }
    },

    // Webhook and Settings management could be added here
}
