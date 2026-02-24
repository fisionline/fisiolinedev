import './env-config'
import express, { Request, Response } from 'express'
import cors from 'cors'
import multer from 'multer'
import sharp from 'sharp'
import { supabase } from './client'
import { AsaasService } from './services/asaas'
import { LoggerService } from './services/loggerService'
import { whatsappRouter } from './routes/whatsapp'
import { financeiroRouter } from './routes/financeiro'
import { startScheduler } from './services/scheduler'

const app = express()
const upload = multer({ storage: multer.memoryStorage() })

// Start Scheduler
startScheduler()


// Helper to get Client IP (handling proxies)
const getClientIp = (req: Request) => {
    const forwarded = req.headers['x-forwarded-for']
    if (forwarded) {
        return (typeof forwarded === 'string' ? forwarded : forwarded[0]).split(',')[0].trim()
    }
    return req.ip || req.socket.remoteAddress || 'unknown'
}

const router = express.Router()
router.use('/whatsapp', whatsappRouter)
router.use('/financeiro', financeiroRouter)

// Middleware
app.set('trust proxy', true)
app.use(cors())
app.use(express.json())

// Request/Response logging
app.use((req, res, next) => {
    const start = Date.now()
    const timestamp = new Date().toISOString()

    // Helper to sanitize sensitive data from logs
    const sanitize = (obj: any) => {
        if (!obj || typeof obj !== 'object') return obj
        const copy = { ...obj }
        const sensitiveKeys = ['password', 'cardInfo', 'cvv', 'ccv', 'access_token', 'token']

        Object.keys(copy).forEach(key => {
            if (sensitiveKeys.includes(key)) copy[key] = '***REDACTED***'
            else if (typeof copy[key] === 'object') copy[key] = sanitize(copy[key])
        })
        return copy
    }

    // Helper to get Client IP (handling proxies)
    // Helper to get Client IP (handling proxies) moved to global scope

    console.log(`\n[${timestamp}] ➡️  [REQUEST] ${req.method} ${req.url}`)

    if (req.body && Object.keys(req.body).length > 0) {
        console.log(`[${timestamp}] 📦 [BODY]`, JSON.stringify(sanitize(req.body), null, 2))
    }

    const originalSend = res.send
    res.send = function (data) {
        const duration = Date.now() - start
        const status = res.statusCode
        const icon = status >= 400 ? '❌' : '✅'

        console.log(`[${timestamp}] ${icon} [RESPONSE] ${req.method} ${req.url} - Status: ${status} (${duration}ms)`)

        if (status >= 400) {
            try {
                const parsedData = typeof data === 'string' ? JSON.parse(data) : data
                console.log(`[${timestamp}] ⚠️  [ERROR DETAIL]`, JSON.stringify(parsedData, null, 2))
            } catch (e) {
                console.log(`[${timestamp}] ⚠️  [ERROR BODY]`, data)
            }
        }
        return originalSend.call(this, data)
    }

    next()
})

// === ROUTES DEFINITION (Attached to Router) ===

// Health check
router.get('/', (req: Request, res: Response) => {
    console.log('[API] Health check requested')
    res.send('Fisionline Backend is Running')
})

// Promotion Image Upload
router.post('/upload-promo', upload.single('image'), async (req: Request, res: Response) => {
    try {
        if (!req.file) {
            return res.status(400).json({ status: 'error', message: 'No image file provided' })
        }

        const buffer = await sharp(req.file.buffer)
            .resize(600, 600, { fit: 'cover' })
            .jpeg({ quality: 80 })
            .toBuffer()

        // Sanitize filename
        const cleanOriginalName = req.file.originalname.replace(/[^a-zA-Z0-9]/g, '');
        const fileName = `promo_${Date.now()}_${cleanOriginalName}.jpg`

        const { data, error } = await supabase.storage
            .from('Paginas')
            .upload(fileName, buffer, {
                contentType: 'image/jpeg',
                upsert: true
            })

        if (error) {
            console.error('Supabase upload error:', error)
            return res.status(500).json({ status: 'error', message: error.message })
        }

        const { data: { publicUrl } } = supabase.storage
            .from('Paginas')
            .getPublicUrl(fileName)

        return res.json({ status: 'success', url: publicUrl })

    } catch (error: any) {
        console.error('Image processing error:', error)
        return res.status(500).json({ status: 'error', message: error.message || 'Internal server error' })
    }
})

// Get plans
router.get('/plans', async (req: Request, res: Response) => {
    console.log('[API] Fetching plans...')
    const { data, error } = await supabase
        .from('PLANOS')
        .select('*')
        .eq('planosAtivo', true)
        .order('planosValor', { ascending: true })

    if (error) {
        console.error('[API] Error fetching plans:', error)
        return res.json({ status: 'error', error })
    }
    console.log(`[API] Plans found: ${data?.length || 0}`)
    res.json(data)
})

// Auth routes
router.post('/auth/login', async (req: Request, res: Response) => {
    console.log(`[Auth] Login attempt for: ${req.body.email}`)
    const { email, password } = req.body
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
    })

    if (error) {
        console.error('[Auth] ❌ Login failed:', error.message)
        return res.json({ status: 'error', message: error.message })
    }
    console.log(`[Auth] ✅ User logged in: ${data.user?.id}`)

    // --- LOGGING LOGIN ACTION ---
    try {
        const { data: userData } = await supabase
            .from('users')
            .select('id, owner_id')
            .eq('id', data.user?.id)
            .single()

        if (userData) {
            const clinicId = userData.owner_id || userData.id
            const ip = getClientIp(req)

            await LoggerService.logAction(
                clinicId,
                userData.id,
                'LOGIN',
                'AUTH',
                { success: true, email },
                ip
            )
        }
    } catch (logErr) {
        console.error('[Auth] Failed to log login action:', logErr)
    }
    // -----------------------------

    res.json({ status: 'success', data })
})

// Logs Endpoint
router.get('/logs', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ status: 'error', message: 'No token provided' })

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
        return res.status(401).json({ status: 'error', message: 'Invalid token' })
    }

    try {
        // Get user profile to check permission (must be owner or member of same clinic)
        const { data: dbUser, error: dbError } = await supabase
            .from('users')
            .select('id, owner_id')
            .eq('id', user.id)
            .single()

        if (dbError || !dbUser) throw new Error('User profile not found')

        const clinicId = dbUser.owner_id || dbUser.id

        // Filters
        const { startDate, endDate, search, limit = 50, page = 1 } = req.query

        let query = supabase
            .from('system_logs')
            .select(`
                *,
                users:user_id ( id, nome, email )
            `, { count: 'exact' })
            .eq('clinic_id', clinicId)
            .order('created_at', { ascending: false })

        // Date Filter
        if (startDate) query = query.gte('created_at', startDate)
        if (endDate) query = query.lte('created_at', endDate)

        // Search Filter (on action, resource, or user name/email)
        // complex search might require OR logic which is tricky with Supabase JS client depending on version
        // We will try a simple text search if supported or filter client side if needed, but server side is better.
        // Let's try to search in action or resource or user email/name using textSearch if we had generic search index, 
        // OR filtering. For now, let's filter by action/resource/details if text.
        if (search) {
            query = query.or(`action.ilike.%${search}%,resource.ilike.%${search}%,details.ilike.%${search}%`)
        }

        const from = (Number(page) - 1) * Number(limit)
        const to = from + Number(limit) - 1

        query = query.range(from, to)

        const { data: logs, count, error: logsError } = await query

        if (logsError) throw logsError

        res.json({
            status: 'success',
            data: logs,
            meta: {
                total: count,
                page: Number(page),
                limit: Number(limit),
                totalPages: Math.ceil((count || 0) / Number(limit))
            }
        })

    } catch (err: any) {
        console.error('[Logs] Error fetching logs:', err)
        res.status(500).json({ status: 'error', message: err.message })
    }
})

router.post('/auth/reset-password', async (req: Request, res: Response) => {
    console.log(`\n[Auth] 🔄 Password reset requested for: ${req.body.email}`)
    const { email } = req.body

    // 1. Verificação preliminar de usuário
    const { data: user } = await supabase
        .from('users')
        .select('id')
        .ilike('email', email)
        .single()

    if (!user) {
        console.warn(`[Auth] ⚠️ User not found in public.users: ${email}`)
        return res.json({ status: 'error', message: 'E-mail não encontrado no sistema.' })
    }

    console.log('[Auth] User found. Attempting to send email via Supabase SMTP...')

    // 2. Tenta enviar o e-mail oficial
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password`
    })

    if (error) {
        console.group('[Auth] ❌ SMTP/Supabase Error')
        console.error('Message:', error.message)
        console.error('Status:', error.status)
        console.error('Name:', error.name)
        console.groupEnd()

        return res.json({
            status: 'error',
            message: `Erro no envio: ${error.message}. (Verifique logs do servidor para detalhes)`
        })
    }

    console.log('[Auth] ✅ Reset password email sent successfully via SMTP')
    res.json({ status: 'success' })
})

router.post('/auth/update-password', async (req: Request, res: Response) => {
    console.log('[Auth] Password update requested')
    const { password, access_token } = req.body

    if (!access_token) {
        console.error('[Auth] ❌ Access token missing')
        return res.json({ status: 'error', message: 'Access token required' })
    }

    // Get user from token
    console.log('[Auth] Verifying token...')
    const { data: userData, error: userError } = await supabase.auth.getUser(access_token)

    if (userError || !userData.user) {
        console.error('[Auth] ❌ Invalid token:', userError?.message)
        return res.json({ status: 'error', message: 'Invalid token' })
    }

    const userId = userData.user.id
    console.log(`[Auth] Token verified for User ID: ${userId}`)

    // Update user password as admin
    const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
        password: password
    })

    if (updateError) {
        console.error('[Auth] ❌ Update password failed:', updateError.message)
        return res.json({ status: 'error', message: updateError.message })
    }
    console.log('[Auth] ✅ Password updated successfully')
    res.json({ status: 'success' })
})

// CEP lookup
router.get('/cep/:cep', async (req: Request, res: Response) => {
    const { cep } = req.params
    console.log(`[API] Fetching CEP data for: ${cep}`)
    try {
        const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
        const data = await response.json() as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string }
        if (data.erro) {
            console.warn(`[API] ⚠️ CEP not found: ${cep}`)
            return res.json({ status: 'error', message: 'CEP not found' })
        }
        console.log(`[API] ✅ CEP data found: ${data.logradouro}, ${data.localidade}`)
        res.json({ status: 'success', data })
    } catch (err) {
        console.error('[API] ❌ Failed to fetch CEP:', err)
        res.json({ status: 'error', message: 'Failed to fetch CEP' })
    }
})

// Checkout routes
router.post('/checkout/check-email', async (req: Request, res: Response) => {
    const { email } = req.body
    console.log(`[Checkout] Checking existence for email: ${email}`)
    const { data: user, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email)
        .single()

    if (user) {
        console.log(`[Checkout] User found. Status: ${user.payment_status}`)
        return res.json({
            exists: true,
            payment_status: user.payment_status,
            step: user.payment_status === 'active' ? 'complete' : 'payment',
            user_id: user.id,
            asaas_customer_id: user.asaas_customer_id,
            user_data: {
                nome: user.nome,
                whatsapp: user.whatsapp,
                cpf_cnpj: user.cpf_cnpj,
                cep: user.cep,
                endereco: user.endereco
            }
        })
    }
    console.log('[Checkout] User not found')
    res.json({ exists: false })
})

router.post('/checkout/create-user', async (req: Request, res: Response) => {
    console.log('[Checkout] Creating new user...')
    const { email, nome, whatsapp, cpf_cnpj, password, cep, endereco, is_trial } = req.body

    // 1. Create User in Auth (Admin)
    console.log('[Checkout] 1. Creating Auth User...')
    const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
        email,
        password: password || Math.random().toString(36).slice(-8) + 'A1!',
        email_confirm: true,
        user_metadata: { nome }
    })

    if (authError) {
        console.error('[Checkout] ❌ Auth User creation failed:', authError.message)
        return res.json({ status: 'error', message: authError.message })
    }
    if (!authUser.user) return res.json({ status: 'error', message: 'Failed to create user' })

    // 2. Create Asaas Customer
    let asaasCustomerId = null
    try {
        const key = process.env.ASAAS_API_KEY || ''
        console.log('[Checkout] 2. Creating Asaas Customer...')

        const asaasCustomer = await AsaasService.createCustomer({
            name: nome,
            email,
            cpfCnpj: cpf_cnpj,
            mobilePhone: whatsapp,
            externalReference: authUser.user.id
        }, key)
        asaasCustomerId = asaasCustomer.id
        console.log(`[Checkout] ✅ Asaas ID: ${asaasCustomerId}`)
    } catch (err: any) {
        console.error('[Checkout] ❌ Asaas Customer Error:', err)

        // ROLLBACK: Delete the auth user if Asaas fails
        try {
            console.log('[Checkout] ⚠️ Rolling back Auth User...')
            const { error: delError } = await supabase.auth.admin.deleteUser(authUser.user.id)
            if (delError) console.error('[Checkout] ROLLBACK FAILED:', delError)
            else console.log('[Checkout] ROLLBACK SUCCESS: User deleted.')
        } catch (rollbackErr) {
            console.error('[Checkout] ROLLBACK EXCEPTION:', rollbackErr)
        }

        return res.json({ status: 'error', message: 'Failed to create payment profile: ' + err.message + '. User creation rolled back.' })
    }

    // 3. Create Public User with Asaas ID
    console.log('[Checkout] 3. Creating DB User record...')

    const payment_status = is_trial ? 'trial' : 'pending'
    const trial_ends_at = is_trial ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() : null

    // Use a fresh admin client to ensure we bypass RLS with the Service Role Key
    const { createClient } = require('@supabase/supabase-js')
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const supabaseUrl = process.env.SUPABASE_URL

    if (!supabaseUrl || !serviceRoleKey) {
        console.error('[Checkout] ❌ Missing Server Configuration (URL or Service Key)')
        return res.json({ status: 'error', message: 'Server configuration error' })
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    })

    const { error: dbError } = await adminClient
        .from('users')
        .insert({
            id: authUser.user.id,
            email,
            nome,
            whatsapp,
            cpf_cnpj,
            cep,
            endereco,
            payment_status,
            trial_ends_at,
            asaas_customer_id: asaasCustomerId,
            user_type: 'owner'
        })

    if (dbError) {
        console.error('[Checkout] ❌ DB Insert Error:', dbError.message)
        console.error('[Checkout] Full Error:', JSON.stringify(dbError, null, 2))
        return res.json({ status: 'error', message: dbError.message })
    }

    // 4. Create Clinic Record (Auto-setup)
    console.log('[Checkout] 4. Creating Clinic record...')
    const { error: clinicError } = await adminClient
        .from('CLINICA')
        .insert({
            user_id: authUser.user.id,
            NomeInstituicao: `Clínica de ${nome.split(' ')[0]}`,
            EmailOficial: email,
            Telefone: whatsapp,
            CorPrimaria: '#7B61FF',
            CorSecundaria: '#153f79'
        })

    if (clinicError) {
        console.error('[Checkout] ⚠️ Clinic creation failed (non-blocking):', clinicError.message)
    }

    // 4. Return user data
    console.log('[Checkout] ✅ User creation process complete.')
    res.json({
        status: 'success',
        user: authUser.user,
        asaas_customer_id: asaasCustomerId,
        credentials: { email, password }
    })
})

router.post('/members/create', async (req: Request, res: Response) => {
    const { email, password, nome, whatsapp, cargo, owner_id } = req.body
    console.log(`[Members] Creating new member: ${email} for owner: ${owner_id}`)

    try {
        // 1. Create Auth User
        const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
            email,
            password: password,
            email_confirm: true,
            user_metadata: { nome }
        })

        if (authError) {
            console.error('[Members] ❌ Auth creation failed:', authError.message)
            return res.json({ status: 'error', message: authError.message })
        }

        if (!authUser.user) {
            return res.json({ status: 'error', message: 'Falha ao criar usuário de autenticação' })
        }

        // 2. Create Public User record
        const { error: dbError } = await supabase
            .from('users')
            .insert({
                id: authUser.user.id,
                email,
                nome,
                whatsapp,
                cargo,
                user_type: 'member',
                owner_id: owner_id,
                is_active: true,
                payment_status: 'active' // Members inherit status usually
            })

        if (dbError) {
            console.error('[Members] ❌ DB Insert Error:', dbError.message)
            // Cleanup auth user on failure
            await supabase.auth.admin.deleteUser(authUser.user.id)
            return res.json({ status: 'error', message: dbError.message })
        }

        console.log(`[Members] ✅ Member created successfully: ${authUser.user.id}`)
        res.json({ status: 'success', user: authUser.user })

    } catch (err: any) {
        console.error('[Members] ❌ Unexpected error:', err)
        res.json({ status: 'error', message: err.message })
    }
})

router.post('/checkout/subscription', async (req: Request, res: Response) => {
    const { user_id, asaas_customer_id, planId, value, billingCycle, method, cardInfo } = req.body
    console.log(`[Checkout] Creating subscription. Cycle: ${billingCycle}, Method: ${method}`)
    const ip = req.ip || req.socket.remoteAddress || 'unknown'

    try {
        // Authoritative Data Lookup from DB if planId provided
        let finalPrice = typeof value === 'object' ? value.price : value;
        let finalPlanName = 'Plano Fisionline';
        let finalCycle = billingCycle === 'annually' ? 'YEARLY' : 'MONTHLY'; // Default from payload

        if (planId) {
            const { data: planData } = await supabase
                .from('PLANOS')
                .select('*')
                .eq('id', planId)
                .single();

            if (planData) {
                finalPrice = planData.planosValor;
                finalCycle = planData.planosCiclo || (planData.planosMensal ? 'MONTHLY' : 'YEARLY');
                finalPlanName = planData.planosInterno || planData.planosNome || 'Plano Fisionline';
                console.log(`[Checkout] Using DB Plan: ${finalPlanName} (${finalCycle}) - R$${finalPrice}`);
            }
        }

        const paymentMethod = method === 'pix' ? 'PIX' : method === 'boleto' ? 'BOLETO' : 'CREDIT_CARD'

        const subscription = await AsaasService.createSubscription(
            asaas_customer_id,
            { price: finalPrice, name: finalPlanName },
            paymentMethod,
            {
                ...cardInfo?.creditCard,
                holderInfo: cardInfo?.creditCardHolderInfo
            },
            finalCycle // Ensure service supports cycle argument or update service signature
        )
        console.log(`[Checkout] ✅ Subscription created: ${subscription.id}`)

        // UPDATE SUBSCRIPTION ID IN USERS TABLE
        if (subscription.id && user_id) {
            console.log(`[Checkout] Saving subscription ${subscription.id} to user ${user_id}`)
            const { error: updateError } = await supabase
                .from('users')
                .update({
                    asaas_subscription_id: subscription.id,
                    plan: finalPlanName // Store precise plan name
                })
                .eq('id', user_id)

            if (updateError) {
                console.error(`[Checkout] ❌ Failed to save subscription ID:`, updateError)
            } else {
                console.log(`[Checkout] ✅ Subscription ID saved successfully`)
            }
        } else {
            console.warn(`[Checkout] ⚠️ Missing subscription.id (${subscription.id}) or user_id (${user_id})`)
        }

        // --- LOG CRIACAO ASSINATURA ---
        try {
            await LoggerService.logAction(
                user_id, // Owner ID is same as User ID
                user_id,
                'CRIACAO',
                'ASSINATURA',
                {
                    plano: finalPlanName,
                    valor: finalPrice,
                    ciclo: finalCycle,
                    metodo: paymentMethod,
                    subscription_id: subscription.id
                },
                ip
            )
        } catch (logErr) { console.error('Log Error:', logErr) }
        // -----------------------------

        // If CREDIT_CARD, process payment immediately
        if (paymentMethod === 'CREDIT_CARD' && subscription.id && cardInfo) {
            try {
                const paymentInfo = await AsaasService.getSubscriptionPaymentInfo(subscription.id)

                if (paymentInfo.paymentId) {
                    console.log('[Checkout] Processing card payment automatically...')

                    await AsaasService.processCardPayment(paymentInfo.paymentId, {
                        holderName: cardInfo.creditCard.holderName,
                        number: cardInfo.creditCard.number,
                        expiryMonth: cardInfo.creditCard.expiryMonth,
                        expiryYear: cardInfo.creditCard.expiryYear,
                        ccv: cardInfo.creditCard.ccv,
                        holderInfo: cardInfo.creditCardHolderInfo
                    })

                    console.log('[Checkout] ✅ Card payment processed successfully')

                    await supabase
                        .from('users')
                        .update({ payment_status: 'active' })
                        .eq('id', user_id)
                }
            } catch (cardError: any) {
                console.error('[Checkout] ❌ Error processing card:', cardError)
                return res.json({ status: 'error', message: 'Erro ao processar cartão: ' + cardError.message })
            }
        }

        // If PIX or Boleto, fetch payment info
        let paymentInfo = null
        if (paymentMethod !== 'CREDIT_CARD' && subscription.id) {
            paymentInfo = await AsaasService.getSubscriptionPaymentInfo(subscription.id)
        }

        res.json({ status: 'success', subscription, paymentInfo })
    } catch (err: any) {
        console.error('[Checkout] ❌ Subscription Error:', err)
        res.json({ status: 'error', message: err.message })
    }
})

// ==================== SUBSCRIPTION MANAGEMENT ====================

// GET /subscription/my-plan - Get active plan details
router.get('/subscription/my-plan', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ status: 'error', message: 'Missing token' })

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
        return res.status(401).json({ status: 'error', message: 'Invalid token' })
    }

    try {
        // Create a fresh admin client to guarantee Service Role RLS bypass
        const { createClient } = require('@supabase/supabase-js');
        const adminClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
            auth: {
                autoRefreshToken: false,
                persistSession: false
            }
        });

        // Get user profile
        let { data: dbUser, error: dbError } = await adminClient
            .from('users')
            .select('*')
            .eq('id', user.id)
            .single()

        if (dbError) throw dbError

        // If user is a member, fetch owner's subscription data
        let targetUser = dbUser
        let isMember = false
        if (dbUser.user_type === 'member' && dbUser.owner_id) {
            isMember = true
            const { data: ownerData, error: ownerError } = await adminClient
                .from('users')
                .select('*')
                .eq('id', dbUser.owner_id)
                .single()

            if (!ownerError && ownerData) {
                targetUser = ownerData
                console.log(`[Subscription] Member ${user.id} inheriting data from owner ${dbUser.owner_id}`)
            } else {
                console.error(`[Subscription] Failed to fetch owner data for member ${user.id}:`, ownerError)
            }
        }

        let planDetails = {
            name: targetUser.plan || 'Gratuito',
            price: 0,
            cycle: 'MONTHLY' as string, // Default cycle
            renewalDate: null as string | null,
            accessEndsAt: targetUser.access_ends_at || null, // For cancelled subscriptions
            status: targetUser.payment_status || 'inactive',
            isMember // Flag to indicate if viewing owner's data
        }

        // Fetch active subscription from Asaas if applicable
        if (targetUser.asaas_customer_id) {
            try {
                const subs = await AsaasService.listSubscriptions(targetUser.asaas_customer_id)
                if (subs && subs.length > 0) {
                    const activeSub = subs[0] // Assuming first active is the main one
                    planDetails.price = activeSub.value
                    planDetails.cycle = activeSub.cycle || 'MONTHLY' // Get cycle from Asaas
                    planDetails.renewalDate = activeSub.nextDueDate
                    planDetails.status = activeSub.status // ACTIVE, OVERDUE, etc.

                    // Look up plan name from DB based on subscription value
                    if (activeSub.value) {
                        const { data: planData } = await supabase
                            .from('PLANOS')
                            .select('planosInterno')
                            .eq('planosValor', activeSub.value)
                            .maybeSingle()

                        if (planData && planData.planosInterno) {
                            // Format: PRIME -> Prime, PREMIUM -> Premium
                            planDetails.name = planData.planosInterno.charAt(0).toUpperCase() +
                                planData.planosInterno.slice(1).toLowerCase()
                            console.log(`[Subscription] Found plan from DB: ${planDetails.name} (R$${activeSub.value})`)
                        } else {
                            // Still not found, use description from Asaas if available
                            if (activeSub.description && activeSub.description.includes('Plano')) {
                                const match = activeSub.description.match(/Plano\s+(\w+)/i)
                                if (match) planDetails.name = match[1]
                            }
                            console.log(`[Subscription] Plan not found in DB for value ${activeSub.value}, using: ${planDetails.name}`)
                        }
                    }

                    // Auto-save subscription ID if missing in DB
                    if (activeSub.id && !dbUser.asaas_subscription_id) {
                        console.log(`[Subscription] Auto-saving subscription ID ${activeSub.id} to user`)
                        await supabase
                            .from('users')
                            .update({ asaas_subscription_id: activeSub.id })
                            .eq('id', user.id)
                    }
                }
            } catch (asaasErr) {
                console.error('[Subscription] Failed to fetch Asaas info:', asaasErr)
                // Continue with local data
            }
        }

        // Mock Usage Stats (In Development)
        const usage = {
            storage: { used: 45, total: 100, unit: 'GB' },
            users: { used: 8, total: 10 },
            patients: { used: 1250, total: 'ILIMITADO' }
        }

        res.json({ status: 'success', plan: planDetails, usage })

    } catch (error: any) {
        console.error('[Subscription] Error fetching plan:', error)
        res.status(500).json({ status: 'error', message: error.message })
    }
})

// GET /subscription/invoices - Get invoice history
router.get('/subscription/invoices', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ status: 'error', message: 'Missing token' })

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
        return res.status(401).json({ status: 'error', message: 'Invalid token' })
    }

    try {
        const { data: dbUser } = await supabase
            .from('users')
            .select('asaas_customer_id')
            .eq('id', user.id)
            .single()

        if (!dbUser?.asaas_customer_id) {
            return res.json({ status: 'success', invoices: [] })
        }

        const invoices = await AsaasService.listPayments(dbUser.asaas_customer_id)

        // Map to simpler format
        const formattedInvoices = invoices.map(inv => ({
            id: inv.id,
            date: inv.dueDate,
            value: inv.value,
            status: inv.status, // RECEVIED, PENDING, OVERDUE
            pdfUrl: inv.bankSlipUrl || inv.invoiceUrl || inv.transactionReceiptUrl, // Prioritize receipt if paid? Asaas typically provides `bankSlipUrl` for boleto or general invoice link.
            invoiceUrl: inv.invoiceUrl
        }))

        res.json({ status: 'success', invoices: formattedInvoices })

    } catch (error: any) {
        console.error('[Subscription] Error fetching invoices:', error)
        res.status(500).json({ status: 'error', message: error.message })
    }
})

// POST /subscription/cancel - Cancel subscription (access remains until end of billing period)
router.post('/subscription/cancel', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ status: 'error', message: 'Token ausente' })

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) return res.status(403).json({ status: 'error', message: 'Token inválido' })

    try {
        // Get user's subscription info
        const { data: dbUser, error: dbError } = await supabase
            .from('users')
            .select('asaas_subscription_id, asaas_customer_id, owner_id')
            .eq('id', user.id)
            .single()

        if (dbError) throw dbError

        // Only owner can cancel
        if (dbUser.owner_id && dbUser.owner_id !== user.id) {
            return res.status(403).json({ status: 'error', message: 'Apenas o proprietário pode cancelar a assinatura' })
        }

        if (!dbUser.asaas_customer_id) {
            return res.status(400).json({ status: 'error', message: 'Nenhuma conta de pagamento encontrada' })
        }

        // Get subscription details from Asaas
        const subs = await AsaasService.listSubscriptions(dbUser.asaas_customer_id)

        if (!subs || subs.length === 0) {
            return res.status(400).json({ status: 'error', message: 'Nenhuma assinatura ativa encontrada no Asaas' })
        }

        // Get the first active subscription (or any subscription)
        const activeSub = subs.find((s: any) => s.status === 'ACTIVE') || subs[0]

        if (!activeSub) {
            return res.status(400).json({ status: 'error', message: 'Nenhuma assinatura encontrada' })
        }

        const subscriptionId = activeSub.id
        const accessEndsAt = activeSub.nextDueDate // Access until next billing date

        console.log(`[Subscription] Cancelling subscription ${subscriptionId} for user ${user.id}`)

        // Cancel subscription in Asaas
        await AsaasService.cancelSubscription(subscriptionId)

        // Update user record with cancellation info
        const now = new Date().toISOString()
        await supabase
            .from('users')
            .update({
                cancelled_at: now,
                access_ends_at: accessEndsAt,
                payment_status: 'cancelled'
            })
            .eq('id', user.id)

        // Also update all employees linked to this owner's clinic
        if (!dbUser.owner_id) { // This user IS the owner
            const { data: clinic } = await supabase
                .from('CLINICA')
                .select('id')
                .eq('owner_id', user.id)
                .single()

            if (clinic) {
                await supabase
                    .from('users')
                    .update({
                        cancelled_at: now,
                        access_ends_at: accessEndsAt,
                        payment_status: 'cancelled'
                    })
                    .eq('owner_id', user.id)
            }
        }

        console.log(`[Subscription] ✅ Subscription cancelled for user ${user.id}. Access ends at: ${accessEndsAt}`)

        // --- LOG CANCELAMENTO ---
        try {
            const ip = getClientIp(req)
            await LoggerService.logAction(
                dbUser.owner_id || user.id, // Clinic Owner
                user.id,
                'CANCELAMENTO',
                'ASSINATURA',
                {
                    subscription_id: subscriptionId,
                    acesso_ate: accessEndsAt,
                    cancelado_por: user.email
                },
                ip
            )
        } catch (logErr) { console.error('Log Error:', logErr) }
        // ------------------------

        res.json({
            status: 'success',
            message: `Assinatura cancelada. Seu acesso permanece ativo até ${new Date(accessEndsAt).toLocaleDateString('pt-BR')}.`,
            accessEndsAt
        })

    } catch (error: any) {
        console.error('[Subscription] Error cancelling:', error)
        res.status(500).json({ status: 'error', message: error.message })
    }
})

// POST /subscription/change-plan
// POST /subscription/change-plan
router.post('/subscription/change-plan', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ status: 'error', message: 'Token ausente' });

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) return res.status(403).json({ status: 'error', message: 'Token inválido' });

    const userId = user.id;
    const { newPlanId, newPlanName, newPrice, cycle } = req.body;

    try {
        // Authoritative Data Lookup
        let finalPrice = newPrice;
        let finalCycle = cycle;
        let finalPlanName = newPlanName;

        if (newPlanId) {
            const { data: planData, error: planError } = await supabase
                .from('PLANOS')
                .select('*')
                .eq('id', newPlanId)
                .single();

            if (planError || !planData) {
                return res.status(404).json({ status: 'error', message: 'Plano não encontrado no banco de dados.' });
            }

            finalPrice = planData.planosValor;
            finalCycle = planData.planosCiclo || (planData.planosMensal ? 'MONTHLY' : 'YEARLY');
            finalPlanName = planData.planosInterno || planData.planosNome || newPlanName;
        }

        // Fetch user's Asaas Customer ID
        const { data: userData } = await supabase
            .from('users')
            .select('asaas_customer_id')
            .eq('id', userId)
            .single();

        if (!userData || !userData.asaas_customer_id) {
            return res.status(400).json({ status: 'error', message: 'Cliente não possui ID Asaas.' });
        }

        // Get Active Subscription
        const subscriptions = await AsaasService.listSubscriptions(userData.asaas_customer_id);
        const activeSub = subscriptions.find((s: any) => s.status === 'ACTIVE');

        if (!activeSub) {
            return res.status(404).json({ status: 'error', message: 'Nenhuma assinatura ativa encontrada para alterar.' });
        }

        console.log(`[Subscription] Changing plan for user ${userId} to ${finalPlanName} (${finalPrice})`);

        // Update in Asaas
        const updateResult = await AsaasService.updateSubscription(activeSub.id, {
            value: finalPrice,
            cycle: finalCycle,
            description: `Assinatura Plano ${finalPlanName} (${finalCycle === 'MONTHLY' ? 'Mensal' : 'Anual'})`,
            updatePendingPayments: true
        });

        // 4. Update Local DB
        const { error: updateError } = await supabase
            .from('users')
            .update({
                plan: finalPlanName
            })
            .eq('id', user.id)

        if (updateError) throw updateError

        // --- LOG ALTERACAO PLANO ---
        try {
            const ip = getClientIp(req)

            // Get Owner ID (if user is member, though usually only owner changes plan)
            const { data: uData } = await supabase.from('users').select('owner_id').eq('id', user.id).single()
            const clinicId = uData?.owner_id || user.id

            await LoggerService.logAction(
                clinicId,
                user.id,
                'ALTERACAO',
                'ASSINATURA',
                {
                    anterior: {
                        plano: activeSub.description,
                        valor: activeSub.value,
                        ciclo: activeSub.cycle
                    },
                    novo: {
                        plano: finalPlanName,
                        valor: finalPrice,
                        ciclo: finalCycle
                    },
                    diff: LoggerService.calculateDiff(
                        { plano: activeSub.description, valor: activeSub.value },
                        { plano: finalPlanName, valor: finalPrice }
                    ).diff
                },
                ip
            )
        } catch (logErr) { console.error('Log Error:', logErr) }
        // ---------------------------

        res.json({
            status: 'success',
            message: 'Plano alterado com sucesso',
            data: updateResult
        });

    } catch (error: any) {
        console.error('Error changing plan:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// User routes
router.put('/users/address', async (req: Request, res: Response) => {
    const { id, cep, endereco } = req.body
    console.log(`[API] Updating address for User: ${id}`)
    const { error } = await supabase
        .from('users')
        .update({ cep, endereco })
        .eq('id', id)

    if (error) {
        console.error('[API] ❌ Address update failed:', error.message)
        return res.json({ status: 'error', message: error.message })
    }
    console.log('[API] ✅ Address updated')
    res.json({ status: 'success' })

    // --- LOG LOG ENDERECO ---
    try {
        const ip = getClientIp(req)
        await LoggerService.logAction(
            id, // Assuming user updating their own address, or ID must be checked against token user
            id,
            'EDICAO',
            'USUARIO',
            {
                acao: 'ATUALIZACAO_ENDERECO',
                cep,
                endereco
            },
            ip
        )
    } catch (e) { console.error('Log Address Error:', e) }
    // ------------------------
})

router.get('/checkout/payment-status/:userId', async (req: Request, res: Response) => {
    const { userId } = req.params
    const { data, error } = await supabase
        .from('users')
        .select('payment_status, trial_ends_at')
        .eq('id', userId)
        .single()

    if (error) return res.json({ status: 'error', message: error.message })
    res.json({ status: 'success', payment_status: data.payment_status, trial_ends_at: data.trial_ends_at })
})

// Status check
router.get('/status', async (req: Request, res: Response) => {
    console.log('[Health] Status check...')
    try {
        const { data, error } = await supabase.from('pacientes').select('count', { count: 'exact', head: true })
        if (error) throw error
        console.log('[Health] ✅ Database connected')
        res.json({ status: 'ok', database: 'connected' })
    } catch (err) {
        console.error('[Health] ❌ Database disconnected:', err)
        res.json({ status: 'error', database: 'disconnected', details: err })
    }
})

// Clinic settings routes
import { Logger } from './utils/logger'

router.get('/clinic', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ status: 'error', message: 'Missing token' })

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
        return res.status(401).json({ status: 'error', message: 'Invalid token' })
    }

    Logger.info('FETCH_CLINIC', 'Fetching clinic data', user.id)

    // Check if user is member and get owner_id
    const { data: dbUser } = await supabase
        .from('users')
        .select('user_type, owner_id')
        .eq('id', user.id)
        .single()

    const clinicOwnerId = (dbUser?.user_type === 'member' && dbUser.owner_id) ? dbUser.owner_id : user.id

    const { data, error } = await supabase
        .from('CLINICA')
        .select('*')
        .eq('user_id', clinicOwnerId)
        .single()

    if (error && error.code !== 'PGRST116') { // PGRST116 is "not found" which is fine (empty form)
        Logger.error('FETCH_CLINIC_ERROR', error.message, user.id, error)
        return res.status(500).json({ status: 'error', message: error.message })
    }

    res.json({ status: 'success', data })
})



// ==================== MEMBER MANAGEMENT ====================

// Helper to verify owner
const verifyOwner = async (token: string) => {
    const { data: { user }, error } = await supabase.auth.getUser(token)
    if (error || !user) return null

    // Check if user is an owner (not a member)
    const { data: userData } = await supabase
        .from('users')
        .select('user_type, owner_id')
        .eq('id', user.id)
        .single()

    if (userData?.user_type === 'member') {
        return null // Members cannot manage other members
    }

    return user
}



// GET /api/members - List members
// GET /api/members - List members
router.get('/members', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ status: 'error', message: 'Missing token' })
    const token = authHeader.replace('Bearer ', '')

    // Auth Check
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return res.status(401).json({ status: 'error', message: 'Invalid token' })

    // User Context
    const { data: userData } = await supabase.from('users').select('id, owner_id').eq('id', user.id).single()
    if (!userData) return res.status(403).json({ status: 'error', message: 'User not found' })

    const effectiveOwnerId = userData.owner_id || userData.id

    // Use admin client
    const { createClient } = require('@supabase/supabase-js');
    const supabaseUrl = process.env.SUPABASE_URL || '';
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

    if (!supabaseUrl || !supabaseServiceKey) {
        return res.status(500).json({ status: 'error', message: 'Server configuration error' })
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
        auth: { autoRefreshToken: false, persistSession: false }
    });

    const { data: members, error } = await adminClient
        .from('users')
        .select('*')
        .eq('owner_id', effectiveOwnerId)
        .eq('user_type', 'member')
        .order('created_at', { ascending: false })

    if (error) {
        return res.status(500).json({ status: 'error', message: error.message })
    }

    res.json({ status: 'success', data: members })
})

// GET /api/team - List all team members (Owner + Members) for shared views
router.get('/team', async (req: Request, res: Response) => {
    console.log('[API/TEAM] Request received');
    const authHeader = req.headers.authorization
    console.log('[API/TEAM] Auth Header:', authHeader ? authHeader.substring(0, 30) + '...' : 'MISSING');
    if (!authHeader) return res.status(401).json({ status: 'error', message: 'Missing token' })
    const token = authHeader.replace('Bearer ', '')
    console.log('[API/TEAM] Token (first 20 chars):', token.substring(0, 20) + '...');

    // Auth Check
    const { data: authData, error: authError } = await supabase.auth.getUser(token)
    console.log('[API/TEAM] Auth Result - User:', authData?.user?.id, 'Error:', authError?.message);
    if (authError || !authData?.user) return res.status(401).json({ status: 'error', message: 'Invalid token', detail: authError?.message })
    const user = authData.user;
    console.log('[API/TEAM] Authenticated User ID:', user.id);

    // Use admin client for ALL DB operations to bypass RLS issues
    const { createClient } = require('@supabase/supabase-js');
    const supabaseUrl = process.env.SUPABASE_URL || '';
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

    if (!supabaseUrl || !supabaseServiceKey) {
        return res.status(500).json({ status: 'error', message: 'Server configuration error' });
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey, { auth: { autoRefreshToken: false, persistSession: false } });

    // Get User Context (Using Admin to guarantee we see owner_id)
    const { data: userData, error: userError } = await adminClient.from('users').select('id, owner_id, nome').eq('id', user.id).single()
    console.log('[API/TEAM] User Data from DB:', userData, 'Error:', userError);
    if (!userData) return res.status(403).json({ status: 'error', message: 'User not found in DB' })

    const effectiveOwnerId = userData.owner_id || userData.id
    console.log('[API/TEAM] Effective Owner ID:', effectiveOwnerId);

    const { data: team, error } = await adminClient
        .from('users')
        .select('id, nome, user_type, cargo, avatar_url')
        .or(`id.eq.${effectiveOwnerId},owner_id.eq.${effectiveOwnerId}`)
        .order('user_type', { ascending: false })

    console.log('[API/TEAM] Team Result:', team, 'Error:', error);

    if (error) return res.status(500).json({ status: 'error', message: error.message })

    res.json({ status: 'success', data: team })
})

// POST /api/members - Invite new member
router.post('/members', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ status: 'error', message: 'Missing token' })

    const token = authHeader.replace('Bearer ', '')
    const user = await verifyOwner(token)

    if (!user) {
        return res.status(403).json({ status: 'error', message: 'Access denied' })
    }

    const { nome, email, telefone, cargo } = req.body

    if (!nome || !email) {
        return res.status(400).json({ status: 'error', message: 'Nome e Email são obrigatórios' })
    }

    // Check if user already exists in public.users to avoid duplicates logic conflict
    const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .eq('email', email)
        .single()

    if (existingUser) {
        return res.status(400).json({ status: 'error', message: 'Este email já está cadastrado no sistema.' })
    }

    // Invite User via Supabase Auth
    // This sends the invite email and creates the Auth User
    const { data: authUser, error: inviteError } = await supabase.auth.admin.inviteUserByEmail(email, {
        data: {
            nome,
            cargo,
            user_type: 'member',
            owner_id: user.id
        }
    })

    if (inviteError) {
        return res.status(500).json({ status: 'error', message: 'Erro ao convidar usuário: ' + inviteError.message })
    }

    // Ensure member record is created/updated in users table
    console.log('DEBUG: Attempting DB Insert for invited user:', authUser.user.id);

    // Create a fresh admin client to guarantee Service Role RLS bypass
    // This avoids issues if the global client was initialized with the wrong key order or context
    const { createClient } = require('@supabase/supabase-js');
    const adminClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    });

    const { data: newMember, error: dbError } = await adminClient
        .from('users')
        .upsert({
            id: authUser.user.id, // Link to Auth ID
            email: email,
            nome: nome,
            telefone: telefone,
            cargo: cargo || 'Membro',
            user_type: 'member',
            owner_id: user.id, // Link to Clinic Owner
            is_active: true,
            must_change_password: true,
            created_at: new Date().toISOString()
        })
        .select()
        .single()

    if (dbError) {
        console.error('MEMBER_CREATE_DB_ERROR: Error creating user record for invited member', dbError)
        console.error('DEBUG: RLS Prevention? Checking environment...');
        // Rollback Auth User if DB fails
        await supabase.auth.admin.deleteUser(authUser.user.id);
        return res.status(500).json({ status: 'error', message: 'Usuário convidado, mas erro ao salvar dados: ' + dbError.message + '. Convite cancelado.' })
    }

    console.log('MEMBER_INVITED: New member invited', { userId: user.id, memberId: newMember.id, email })

    // --- LOG CRIACAO MEMBRO ---
    try {
        const ip = getClientIp(req)
        await LoggerService.logAction(
            user.id, // Owner
            user.id, // Actor (Owner)
            'CRIACAO',
            'USUARIO',
            {
                nome,
                email,
                cargo,
                telefone,
                id: newMember.id
            },
            ip
        )
    } catch (logErr) { console.error('Log Error:', logErr) }
    // --------------------------

    res.json({
        status: 'success',
        message: 'Convite enviado com sucesso',
        data: newMember
    })
})

// PUT /api/members/:id - Update member
router.put('/members/:id', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ status: 'error', message: 'Missing token' })

    const token = authHeader.replace('Bearer ', '')
    const user = await verifyOwner(token)

    if (!user) {
        return res.status(403).json({ status: 'error', message: 'Access denied' })
    }

    const { id } = req.params
    const { nome, telefone, cargo, is_active } = req.body

    // --- PRE-FETCH FOR LOGGING DIFF ---
    let oldMemberData: any = null
    try {
        const { data } = await supabase.from('users').select('*').eq('id', id).single()
        oldMemberData = data
    } catch (e) { /* ignore */ }
    // ----------------------------------

    // Update in users table directly
    const updateData: any = { updated_at: new Date().toISOString() }
    if (nome) updateData.nome = nome
    if (telefone !== undefined) updateData.telefone = telefone
    if (cargo) updateData.cargo = cargo
    if (is_active !== undefined) updateData.is_active = is_active

    const { data: member, error } = await supabase
        .from('users')
        .update(updateData)
        .eq('id', id)
        .eq('owner_id', user.id) // Security check to ensure it's YOUR member
        .select()
        .single()

    if (error) {
        return res.status(500).json({ status: 'error', message: error.message })
    }

    // Also update Auth Metadata if relevant fields changed
    if (nome || cargo) {
        await supabase.auth.admin.updateUserById(id, {
            user_metadata: { nome, cargo }
        })
    }

    // If deactivated, sign out
    if (is_active === false) {
        await supabase.auth.admin.signOut(id)
    }

    res.json({ status: 'success', data: member })

    // --- LOG ALTERACAO MEMBRO ---
    try {
        const ip = getClientIp(req)

        const diff = LoggerService.calculateDiff(
            { nome: oldMemberData?.nome, telefone: oldMemberData?.telefone, cargo: oldMemberData?.cargo, is_active: oldMemberData?.is_active },
            { nome: member.nome, telefone: member.telefone, cargo: member.cargo, is_active: member.is_active }
        ).diff

        if (Object.keys(diff).length > 0) {
            await LoggerService.logAction(
                user.id,
                user.id,
                'EDICAO',
                'USUARIO',
                {
                    membro_id: member.id,
                    membro_nome: member.nome,
                    diff
                },
                ip
            )
        }
    } catch (logErr) { console.error('Log Error:', logErr) }
    // ----------------------------
})

// DELETE /api/members/:id - Remove member
router.delete('/members/:id', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ status: 'error', message: 'Missing token' })

    const token = authHeader.replace('Bearer ', '')
    const user = await verifyOwner(token)

    if (!user) {
        return res.status(403).json({ status: 'error', message: 'Access denied' })
    }

    const { id } = req.params

    // Verify ownership
    const { data: memberToCheck } = await supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .eq('owner_id', user.id)
        .single()

    if (!memberToCheck) {
        return res.status(403).json({ status: 'error', message: 'Membro não encontrado ou sem permissão' })
    }

    // Delete from users table
    const { error: dbError } = await supabase
        .from('users')
        .delete()
        .eq('id', id)

    if (dbError) {
        return res.status(500).json({ status: 'error', message: dbError.message })
    }

    // Delete from Auth
    const { error: authDeleteError } = await supabase.auth.admin.deleteUser(id)

    if (authDeleteError) {
        console.error('MEMBER_DELETE_AUTH_ERROR: Error deleting auth user', authDeleteError)
    }

    console.log('MEMBER_DELETED: Member removed', { userId: user.id, memberId: id })

    // --- LOG EXCLUSAO MEMBRO ---
    try {
        const ip = getClientIp(req)
        await LoggerService.logAction(
            user.id,
            user.id,
            'EXCLUSAO',
            'USUARIO',
            {
                membro_id: memberToCheck.id,
                membro_nome: memberToCheck.nome,
                membro_email: memberToCheck.email,
                cargo: memberToCheck.cargo
            },
            ip
        )
    } catch (logErr) { console.error('Log Error:', logErr) }
    // ---------------------------
    res.json({ status: 'success', message: 'Membro removido' })
})

// POST /api/members/:id/toggle-active
router.post('/members/:id/toggle-active', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ status: 'error', message: 'Missing token' })

    const token = authHeader.replace('Bearer ', '')
    const user = await verifyOwner(token)

    if (!user) {
        return res.status(403).json({ status: 'error', message: 'Access denied' })
    }

    const { id } = req.params

    // Get current status
    const { data: member } = await supabase
        .from('users')
        .select('is_active')
        .eq('id', id)
        .eq('owner_id', user.id)
        .single()

    if (!member) {
        return res.status(404).json({ status: 'error', message: 'Membro não encontrado' })
    }

    const newStatus = !member.is_active

    // Update status
    const { data: updatedMember, error: updateError } = await supabase
        .from('users')
        .update({ is_active: newStatus })
        .eq('id', id)
        .select()
        .single()

    if (updateError) {
        return res.status(500).json({ status: 'error', message: updateError.message })
    }

    if (!newStatus) {
        await supabase.auth.admin.signOut(id)
    }

    res.json({ status: 'success', data: updatedMember })

    // --- LOG STATUS CHANGE ---
    try {
        const ip = getClientIp(req)
        await LoggerService.logAction(
            user.id,
            user.id,
            'ALTERACAO',
            'USUARIO',
            {
                acao: updatedMember.is_active ? 'ATIVACAO' : 'DESATIVACAO',
                membro_id: updatedMember.id,
                membro_nome: updatedMember.nome,
                anterior: !updatedMember.is_active,
                novo: updatedMember.is_active
            },
            ip
        )
    } catch (logErr) { console.error('Log Error (Toggle Active):', logErr) }
    // -------------------------
})




// POST /api/clinic - Update clinic data
router.post('/clinic', async (req: Request, res: Response) => {
    console.log('[DEBUG CLINIC] Route hit!')
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ status: 'error', message: 'Missing token' })

    const token = authHeader.replace('Bearer ', '')
    const user = await verifyOwner(token)

    if (!user) {
        return res.status(403).json({ status: 'error', message: 'Access denied' })
    }

    const {
        NomeInstituicao, CNPJ, EmailOficial, Telefone,
        CEP, Cidade, Estado, Rua, Numero, EnderecoGeografico,
        CorPrimaria, CorSecundaria, LogoLight, LogoDark
    } = req.body

    let { id } = req.body

    // Always try to find existing clinic for this user first
    if (!id) {
        try {
            const { data: existingClinic } = await supabase
                .from('CLINICA')
                .select('id')
                .eq('user_id', user.id)
                .single()

            if (existingClinic) {
                id = existingClinic.id
            }
        } catch (e) { /* ignore if not found */ }
    }

    // Pre-fetch for Logging
    let oldClinicData: any = null
    try {
        const { data } = await supabase.from('CLINICA').select('*').eq('id', id).single()
        oldClinicData = data
    } catch (e) { /* ignore */ }

    // Build update payload - only include fields that were provided
    const updatePayload: any = {
        user_id: user.id,
        updated_at: new Date().toISOString()
    }

    if (id) updatePayload.id = id
    if (NomeInstituicao !== undefined) updatePayload.NomeInstituicao = NomeInstituicao
    if (CNPJ !== undefined) updatePayload.CNPJ = CNPJ
    if (EmailOficial !== undefined) updatePayload.EmailOficial = EmailOficial
    if (Telefone !== undefined) updatePayload.Telefone = Telefone
    if (CEP !== undefined) updatePayload.CEP = CEP
    if (Cidade !== undefined) updatePayload.Cidade = Cidade
    if (Estado !== undefined) updatePayload.Estado = Estado
    if (Rua !== undefined) updatePayload.Rua = Rua
    if (Numero !== undefined) updatePayload.Numero = Numero
    if (EnderecoGeografico !== undefined) updatePayload.EnderecoGeografico = EnderecoGeografico
    if (CorPrimaria !== undefined) updatePayload.CorPrimaria = CorPrimaria
    if (CorSecundaria !== undefined) updatePayload.CorSecundaria = CorSecundaria
    if (LogoLight !== undefined) updatePayload.LogoLight = LogoLight
    if (LogoDark !== undefined) updatePayload.LogoDark = LogoDark

    // Update or Insert
    const { data: updatedClinic, error } = await supabase
        .from('CLINICA')
        .upsert(updatePayload)
        .select()
        .single()

    if (error) {
        console.error('[CLINIC UPDATE ERROR]', error)
        return res.status(500).json({ status: 'error', message: error.message || 'Erro ao atualizar dados da clínica' })
    }

    res.json({ status: 'success', data: updatedClinic })

    // --- LOG ALTERACAO CLINICA ---
    try {
        const ip = getClientIp(req)

        const diffResult = LoggerService.calculateDiff(
            oldClinicData,
            updatedClinic
        )
        const diff = diffResult.diff

        if (diff && Object.keys(diff).length > 0) {
            await LoggerService.logAction(
                user.id,
                user.id,
                'EDICAO',
                'CLINICA',
                {
                    clinica_id: updatedClinic.id,
                    diff,
                    changes: diffResult.changes
                },
                ip
            )
        }
    } catch (logErr) { console.error('Log Error (Clinic Update):', logErr) }
    // ----------------------------
})


// === PATIENT ROUTES ===

// GET /api/patients - List patients
router.get('/patients', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ error: 'No token provided' })
    const token = authHeader.replace('Bearer ', '')

    // Auth Check
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return res.status(401).json({ error: 'Invalid token' })

    // Get User Context
    const { data: userData } = await supabase.from('users').select('id, user_type, owner_id').eq('id', user.id).single()
    if (!userData) return res.status(403).json({ error: 'User profile not found' })

    const effectiveOwnerId = userData.owner_id || userData.id

    // Fetch Team IDs (Owner + Members)
    const { data: teamUsers } = await supabase
        .from('users')
        .select('id')
        .or(`id.eq.${effectiveOwnerId},owner_id.eq.${effectiveOwnerId}`)

    const teamIds = (teamUsers || []).map(u => u.id)

    const { search, status, page = 1, limit = 10 } = req.query
    const from = (Number(page) - 1) * Number(limit)
    const to = from + Number(limit) - 1

    let query = supabase
        .from('PACIENTES')
        .select('*', { count: 'exact' })
        .in('user_id', teamIds)
        .order('Nome', { ascending: true })

    if (search) query = query.ilike('Nome', `%${search}%`)
    if (status && status !== 'Todos') query = query.eq('Ativo', status === 'Ativo' ? 'true' : 'false')

    // Pagination
    query = query.range(from, to)

    const { data, count, error } = await query

    if (error) return res.status(500).json({ error: error.message })

    res.json({ data, total: count })
})

// POST /api/patients - Create patient
router.post('/patients', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ error: 'No token provided' })
    const token = authHeader.replace('Bearer ', '')

    // Auth Check (Allow Members)
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return res.status(401).json({ error: 'Invalid token' })

    const patientData = {
        ...req.body,
        user_id: user.id
    }

    const { data, error } = await supabase
        .from('PACIENTES')
        .insert(patientData)
        .select()
        .single()

    if (error) return res.status(500).json({ error: error.message })

    // Log Creation
    try {
        const ip = getClientIp(req)
        await LoggerService.logAction(
            user.id,
            user.id,
            'CRIACAO',
            'PACIENTE',
            { patient_id: data.IDP, data },
            ip
        )
    } catch (e) { console.error('Log Error:', e) }

    res.json({ status: 'success', data })
})

// GET /api/patients/:id - Get single patient
// GET /api/patients/:id - Get single patient
router.get('/patients/:id', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ error: 'No token provided' })
    const token = authHeader.replace('Bearer ', '')

    // Auth Check
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return res.status(401).json({ error: 'Invalid token' })

    const { id } = req.params

    // Get User Context to enable shared access
    const { data: userData } = await supabase.from('users').select('id, user_type, owner_id').eq('id', user.id).single()
    if (!userData) return res.status(403).json({ error: 'User profile not found' })

    const effectiveOwnerId = userData.owner_id || userData.id

    // Fetch Team IDs (Owner + Members)
    const { data: teamUsers } = await supabase
        .from('users')
        .select('id')
        .or(`id.eq.${effectiveOwnerId},owner_id.eq.${effectiveOwnerId}`)

    const teamIds = (teamUsers || []).map(u => u.id)

    const { data, error } = await supabase
        .from('PACIENTES')
        .select('*')
        .eq('IDP', id)
        .in('user_id', teamIds) // Ensure patient belongs to the team
        .single()

    if (error) return res.status(500).json({ error: error.message })
    if (!data) return res.status(404).json({ error: 'Patient not found' })

    // Log Access (Visualização)
    try {
        const ip = getClientIp(req)
        await LoggerService.logAction(
            user.id,
            user.id,
            'LEITURA',
            'PACIENTE',
            { patient_id: id },
            ip
        )
    } catch (e) { console.error('Log Error:', e) }

    res.json({ data })
})

// PUT /api/patients/:id - Update patient
router.put('/patients/:id', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.status(401).json({ error: 'No token provided' })
    const token = authHeader.replace('Bearer ', '')
    const user = await verifyOwner(token)
    if (!user) return res.status(403).json({ error: 'Access denied' })

    const { id } = req.params
    const updates = req.body

    // 1. Fetch old data
    const { data: oldData } = await supabase.from('PACIENTES').select('*').eq('IDP', id).single()

    // 2. Update
    const { data: newData, error } = await supabase
        .from('PACIENTES')
        .update(updates)
        .eq('IDP', id)
        .select()
        .single()

    if (error) return res.status(500).json({ error: error.message })

    // 3. Log Diff
    try {
        const ip = getClientIp(req)
        const diffResult = LoggerService.calculateDiff(oldData, newData)

        if (Object.keys(diffResult.diff).length > 0) {
            await LoggerService.logAction(
                user.id,
                user.id,
                'EDICAO',
                'PACIENTE',
                { patient_id: id, ...diffResult },
                ip
            )
        }
    } catch (e) { console.error('Log Error:', e) }

    res.json({ status: 'success', data: newData })
})

// PUBLIC PROFILE BYPASS ROUTE (Bypass RLS)
router.get('/public-profile/:slug', async (req: Request, res: Response) => {
    const { slug } = req.params
    console.log(`[API] Fetching Public Profile for slug: ${slug}`)

    try {
        const { data: clinic, error: clinicError } = await supabase
            .from('CLINICA')
            .select('*')
            .eq('slug', slug)
            .maybeSingle()

        if (clinicError) throw clinicError
        if (!clinic) {
            console.warn(`[API] Clinic not found for slug: ${slug}`)
            return res.status(404).json({ error: 'Clinic not found' })
        }

        // Map CLINICA fields to what PublicProfile expects
        const mappedClinic = {
            ...clinic,
            nome: clinic.NomeInstituicao,
            whatsapp: clinic.Telefone,
            logo_url: clinic.LogoLight,
            primary_color: clinic.CorPrimaria
        }

        const { data: specData, error: specError } = await supabase
            .from('clinica_especialidades')
            .select('especialidades(*)')
            .eq('clinica_id', clinic.id)

        const specialties = specData ? specData.map((item: any) => item.especialidades) : []

        res.json({ clinic: mappedClinic, specialties })
    } catch (err: any) {
        console.error('[API] Public Profile Error:', err)
        res.status(500).json({ error: err.message })
    }
})

app.use('/api', router)
app.use('/', router)

// Start server (only in local development)
const PORT = process.env.PORT || 3001
if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
    app.listen(PORT, () => {
        console.log(`🚀 Express server running on http://localhost:${PORT}`)
    })
}

export default app
