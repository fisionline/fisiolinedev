import { supabase } from '../client'

const getApiUrl = () => process.env.ASAAS_API_URL || 'https://sandbox.asaas.com/api/v3'
const getApiKey = () => process.env.ASAAS_API_KEY

const getHeaders = () => {
    const apiKey = getApiKey()
    if (!apiKey) {
        console.error('❌ CRITICAL: ASAAS_API_KEY is missing when generating headers!')
    }
    const safeKey = apiKey ? `${apiKey.substring(0, 5)}...${apiKey.substring(apiKey.length - 5)}` : 'MISSING'
    console.log(`[AsaasService] Generating Headers with Key: ${safeKey}`)

    return {
        'Content-Type': 'application/json',
        'access_token': apiKey || ''
    }
}

interface AsaasResponse {
    data?: any[]
    errors?: { description: string }[]
    id?: string
    [key: string]: any
}

export const AsaasService = {
    async createCustomer(user: { name: string, email: string, cpfCnpj: string, mobilePhone?: string, externalReference?: string }, apiKeyOverride?: string) {
        const apiKey = apiKeyOverride || getApiKey()

        if (!apiKey) {
            console.error('❌ FATAL: API Key is completely missing in createCustomer')
            throw new Error('Servidor mal configurado: ASAAS_API_KEY ausente.')
        }

        const headers = {
            'Content-Type': 'application/json',
            'access_token': apiKey
        }

        const apiUrl = getApiUrl()

        try {
            // Check if customer already exists by email
            console.log(`[AsaasService] Checking existing customer: ${user.email}`)

            // DEBUG HEADERS
            console.log(`[AsaasService] Request Headers for Check:`, JSON.stringify({ ...headers, access_token: headers.access_token.substring(0, 10) + '...' }))

            const searchRes = await fetch(`${apiUrl}/customers?email=${user.email}`, { headers })
            const searchData = (await searchRes.json()) as AsaasResponse

            // Handle potential auth error on search
            if (searchData.errors) {
                console.error('[AsaasService] Error searching customer:', JSON.stringify(searchData.errors))
                throw new Error(searchData.errors[0]?.description || 'Erro na autenticação Asaas ao buscar cliente')
            }

            if (searchData.data && searchData.data.length > 0) {
                console.log(`[AsaasService] Customer already exists: ${searchData.data[0].id}`)
                return { id: searchData.data[0].id, existing: true }
            }

            // Create new customer
            console.log(`[AsaasService] Creating new customer...`)
            const res = await fetch(`${apiUrl}/customers`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    name: user.name,
                    email: user.email,
                    cpfCnpj: user.cpfCnpj,
                    mobilePhone: user.mobilePhone,
                    externalReference: user.externalReference
                })
            })

            const data = (await res.json()) as AsaasResponse
            if (data.errors && data.errors.length > 0) {
                console.error('[AsaasService] Error creating customer:', JSON.stringify(data.errors))
                throw new Error(data.errors[0]?.description || 'Erro ao criar cliente no Asaas')
            }

            if (!data.id) {
                throw new Error('Falha ao obter ID do cliente Asaas (resposta sem erro explícito)')
            }

            console.log(`[AsaasService] Customer created successfully: ${data.id}`)
            return { id: data.id, existing: false }

        } catch (error) {
            console.error('[AsaasService] Exception in createCustomer:', error)
            throw error // Propagate to caller
        }
    },

    async createSubscription(customerId: string, plan: { price: number, name: string }, paymentMethod: 'PIX' | 'CREDIT_CARD' | 'BOLETO', creditCard?: any, cycle: string = 'MONTHLY') {
        const headers = getHeaders()
        const apiUrl = getApiUrl()

        try {
            const body: any = {
                customer: customerId,
                billingType: paymentMethod,
                value: plan.price,
                nextDueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Tomorrow
                cycle: cycle,
                description: `Assinatura Plano ${plan.name}`
            }

            if (paymentMethod === 'CREDIT_CARD' && creditCard) {
                body.creditCard = {
                    holderName: creditCard.holderName,
                    number: creditCard.number,
                    expiryMonth: creditCard.expiryMonth,
                    expiryYear: creditCard.expiryYear,
                    ccv: creditCard.ccv
                }
                body.creditCardHolderInfo = creditCard.holderInfo || {
                    name: creditCard.holderName,
                    email: 'email@placeholder.com',
                    cpfCnpj: '00000000000',
                    postalCode: '00000000',
                    addressNumber: '0',
                    phone: '0000000000'
                }
            }

            console.log(`[AsaasService] Creating subscription for ${customerId}, Method: ${paymentMethod}, Cycle: ${cycle}`)
            const res = await fetch(`${apiUrl}/subscriptions`, {
                method: 'POST',
                headers,
                body: JSON.stringify(body)
            })

            const data = (await res.json()) as AsaasResponse
            if (data.errors && data.errors.length > 0) {
                console.error('[AsaasService] Error creating subscription:', JSON.stringify(data.errors))
                throw new Error(data.errors[0]?.description || 'Erro ao criar assinatura')
            }

            return data

        } catch (error) {
            console.error('[AsaasService] Exception in createSubscription:', error)
            throw error
        }
    },

    async processCardPayment(paymentId: string, creditCard: any) {
        const headers = getHeaders()
        const apiUrl = getApiUrl()

        try {
            console.log(`[AsaasService] Processing card payment for ${paymentId}...`)

            const body = {
                creditCard: {
                    holderName: creditCard.holderName,
                    number: creditCard.number,
                    expiryMonth: creditCard.expiryMonth,
                    expiryYear: creditCard.expiryYear,
                    ccv: creditCard.ccv
                },
                creditCardHolderInfo: creditCard.holderInfo
            }

            const res = await fetch(`${apiUrl}/payments/${paymentId}/payWithCreditCard`, {
                method: 'POST',
                headers,
                body: JSON.stringify(body)
            })

            const data = (await res.json()) as AsaasResponse

            if (data.errors && data.errors.length > 0) {
                console.error('[AsaasService] Error processing card payment:', JSON.stringify(data.errors))
                throw new Error(data.errors[0]?.description || 'Erro ao processar pagamento com cartão')
            }

            console.log(`[AsaasService] Card payment processed: ${data.status}`)
            return data

        } catch (error) {
            console.error('[AsaasService] Exception in processCardPayment:', error)
            throw error
        }
    },

    async getSubscriptionPaymentInfo(subscriptionId: string) {
        const headers = getHeaders()
        const apiUrl = getApiUrl()

        try {
            // First get the latest payment (charge) for this subscription
            const paymentsRes = await fetch(`${apiUrl}/subscriptions/${subscriptionId}/payments?limit=1`, { headers })
            const paymentsData = (await paymentsRes.json()) as AsaasResponse

            if (!paymentsData.data || paymentsData.data.length === 0) {
                throw new Error('Nenhuma cobrança encontrada para esta assinatura')
            }

            const paymentId = paymentsData.data[0].id
            const billingType = paymentsData.data[0].billingType

            let result: any = { paymentId, billingType }

            if (billingType === 'PIX') {
                const pixRes = await fetch(`${apiUrl}/payments/${paymentId}/pixQrCode`, { headers })
                const pixData = await pixRes.json()
                result.pix = pixData
            } else if (billingType === 'BOLETO') {
                const boletoRes = await fetch(`${apiUrl}/payments/${paymentId}/identificationField`, { headers })
                const boletoData = await boletoRes.json()
                result.boleto = boletoData
            }

            return result

        } catch (error) {
            console.error('[AsaasService] Exception in getSubscriptionPaymentInfo:', error)
            throw error
        }
    },

    async checkPaymentStatus(subscriptionId: string) {
        const headers = getHeaders()
        const apiUrl = getApiUrl()

        try {
            // Get the latest payment for this subscription
            const paymentsRes = await fetch(`${apiUrl}/subscriptions/${subscriptionId}/payments?limit=1`, { headers })
            const paymentsData = (await paymentsRes.json()) as AsaasResponse

            if (!paymentsData.data || paymentsData.data.length === 0) {
                return { status: 'pending', paid: false }
            }

            const payment = paymentsData.data[0]
            const status = payment.status // PENDING, RECEIVED, CONFIRMED, etc.

            // Status que indicam pagamento confirmado
            const paidStatuses = ['RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH']
            const isPaid = paidStatuses.includes(status)

            console.log(`[AsaasService] Payment ${payment.id} status: ${status}, isPaid: ${isPaid}`)

            return {
                status,
                paid: isPaid,
                paymentId: payment.id,
                value: payment.value,
                dueDate: payment.dueDate
            }

        } catch (error) {
            console.error('[AsaasService] Exception in checkPaymentStatus:', error)
            throw error
        }
    },

    async listSubscriptions(customerId: string) {
        const headers = getHeaders()
        const apiUrl = getApiUrl()
        try {
            const res = await fetch(`${apiUrl}/subscriptions?customer=${customerId}&status=ACTIVE`, { headers })
            const data = (await res.json()) as AsaasResponse
            return data.data || []
        } catch (error) {
            console.error('[AsaasService] Exception in listSubscriptions:', error)
            throw error
        }
    },

    async listPayments(customerId: string) {
        const headers = getHeaders()
        const apiUrl = getApiUrl()
        try {
            // Fetch payments (invoices) for the customer
            const res = await fetch(`${apiUrl}/payments?customer=${customerId}&limit=12`, { headers })
            const data = (await res.json()) as AsaasResponse
            return data.data || []
        } catch (error) {
            console.error('[AsaasService] Exception in listPayments:', error)
            throw error
        }
    },

    async updateSubscription(subscriptionId: string, data: { value: number, description?: string, cycle?: string, updatePendingPayments?: boolean }) {
        const headers = getHeaders()
        const apiUrl = getApiUrl()
        try {
            const res = await fetch(`${apiUrl}/subscriptions/${subscriptionId}`, {
                method: 'POST', // Asaas uses POST for updates usually, or PUT. Check docs. V3 uses POST for update.
                headers,
                body: JSON.stringify(data)
            })
            const responseData = (await res.json()) as AsaasResponse
            if (responseData.errors) {
                // throw new Error(responseData.errors[0]?.description || 'Erro ao atualizar assinatura')
                console.error('[AsaasService] Update Error Response:', JSON.stringify(responseData));
                throw new Error(responseData.errors[0]?.description || 'Erro ao atualizar assinatura');
            }
            return responseData
        } catch (error) {
            console.error('[AsaasService] Exception in updateSubscription:', error)
            throw error
        }
    },

    async cancelSubscription(subscriptionId: string) {
        const headers = getHeaders()
        const apiUrl = getApiUrl()
        try {
            console.log(`[AsaasService] Canceling subscription: ${subscriptionId}`)
            const res = await fetch(`${apiUrl}/subscriptions/${subscriptionId}`, {
                method: 'DELETE',
                headers
            })
            const responseData = (await res.json()) as AsaasResponse
            if (responseData.errors) {
                console.error('[AsaasService] Cancel Error Response:', JSON.stringify(responseData))
                throw new Error(responseData.errors[0]?.description || 'Erro ao cancelar assinatura')
            }
            console.log(`[AsaasService] ✅ Subscription canceled successfully`)
            return responseData
        } catch (error) {
            console.error('[AsaasService] Exception in cancelSubscription:', error)
            throw error
        }
    }
}
