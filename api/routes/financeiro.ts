import express, { Request, Response } from 'express';
import { supabase } from '../client';

export const financeiroRouter = express.Router();

// Helper to get authenticated user
const getAuthUser = async (req: Request) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return null;

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) return null;
    return user;
};

// GET /api/financeiro/transactions - List all financial transactions with filters
financeiroRouter.get('/transactions', async (req: Request, res: Response) => {
    try {
        const user = await getAuthUser(req);
        if (!user) {
            return res.status(401).json({ status: 'error', message: 'Unauthorized' });
        }

        const { startDate, endDate, tipo, status, search } = req.query;

        let query = supabase
            .from('FINANCEIRO')
            .select('*')
            .eq('user_id', user.id)
            .order('data', { ascending: false });

        // Apply filters
        if (startDate) query = query.gte('data', startDate as string);
        if (endDate) query = query.lte('data', endDate as string);
        if (tipo) query = query.eq('tipo', tipo as string);
        if (status) query = query.eq('status', status as string);
        if (search) {
            query = query.or(`descricao.ilike.%${search}%,nomePaciente.ilike.%${search}%,ProcemimentoNome.ilike.%${search}%`);
        }

        const { data, error } = await query;

        if (error) throw error;

        res.json({ status: 'success', data });
    } catch (error: any) {
        console.error('[Financeiro] Error fetching transactions:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// GET /api/financeiro/summary - Get financial summary
financeiroRouter.get('/summary', async (req: Request, res: Response) => {
    try {
        const user = await getAuthUser(req);
        if (!user) {
            return res.status(401).json({ status: 'error', message: 'Unauthorized' });
        }

        const { startDate, endDate } = req.query;

        // Get all transactions for the period
        let query = supabase
            .from('FINANCEIRO')
            .select('tipo, valor, status')
            .eq('user_id', user.id);

        if (startDate) query = query.gte('data', startDate as string);
        if (endDate) query = query.lte('data', endDate as string);

        const { data, error } = await query;

        if (error) throw error;

        // Calculate summary
        const summary = {
            totalReceitas: 0,
            totalDespesas: 0,
            saldoAtual: 0,
            receitasPagas: 0,
            despesasPagas: 0,
            receitasPendentes: 0,
            despesasPendentes: 0
        };

        data?.forEach((transaction: any) => {
            const valor = parseFloat(transaction.valor);

            if (transaction.tipo === 'receita') {
                summary.totalReceitas += valor;
                if (transaction.status === 'pago') {
                    summary.receitasPagas += valor;
                } else if (transaction.status === 'pendente') {
                    summary.receitasPendentes += valor;
                }
            } else if (transaction.tipo === 'despesa') {
                summary.totalDespesas += valor;
                if (transaction.status === 'pago') {
                    summary.despesasPagas += valor;
                } else if (transaction.status === 'pendente') {
                    summary.despesasPendentes += valor;
                }
            }
        });

        summary.saldoAtual = summary.receitasPagas - summary.despesasPagas;

        res.json({ status: 'success', data: summary });
    } catch (error: any) {
        console.error('[Financeiro] Error fetching summary:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// POST /api/financeiro/receita - Create manual revenue entry
financeiroRouter.post('/receita', async (req: Request, res: Response) => {
    try {
        const user = await getAuthUser(req);
        if (!user) {
            return res.status(401).json({ status: 'error', message: 'Unauthorized' });
        }

        const { descricao, valor, data, vencimento, categoria, centro_custo, forma_pagamento, status, observacoes, IdClinica } = req.body;

        // Validation
        if (!descricao || !valor || !data) {
            return res.status(400).json({ status: 'error', message: 'Campos obrigatórios: descricao, valor, data' });
        }

        const { data: newReceita, error } = await supabase
            .from('FINANCEIRO')
            .insert({
                user_id: user.id,
                IdClinica,
                tipo: 'receita',
                descricao,
                valor,
                data,
                vencimento: vencimento || data,
                status: status || 'pendente',
                categoria,
                centro_custo,
                forma_pagamento,
                observacoes
            })
            .select()
            .single();

        if (error) throw error;

        res.json({ status: 'success', data: newReceita });
    } catch (error: any) {
        console.error('[Financeiro] Error creating receita:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// POST /api/financeiro/despesa - Create manual expense entry
financeiroRouter.post('/despesa', async (req: Request, res: Response) => {
    try {
        const user = await getAuthUser(req);
        if (!user) {
            return res.status(401).json({ status: 'error', message: 'Unauthorized' });
        }

        const { descricao, valor, data, vencimento, categoria, centro_custo, forma_pagamento, status, observacoes, IdClinica } = req.body;

        // Validation
        if (!descricao || !valor || !data) {
            return res.status(400).json({ status: 'error', message: 'Campos obrigatórios: descricao, valor, data' });
        }

        const { data: newDespesa, error } = await supabase
            .from('FINANCEIRO')
            .insert({
                user_id: user.id,
                IdClinica,
                tipo: 'despesa',
                descricao,
                valor,
                data,
                vencimento: vencimento || data,
                status: status || 'pendente',
                categoria,
                centro_custo,
                forma_pagamento,
                observacoes
            })
            .select()
            .single();

        if (error) throw error;

        res.json({ status: 'success', data: newDespesa });
    } catch (error: any) {
        console.error('[Financeiro] Error creating despesa:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// PUT /api/financeiro/:id - Update financial transaction
financeiroRouter.put('/:id', async (req: Request, res: Response) => {
    try {
        const user = await getAuthUser(req);
        if (!user) {
            return res.status(401).json({ status: 'error', message: 'Unauthorized' });
        }

        const { id } = req.params;
        const { descricao, valor, data, vencimento, categoria, centro_custo, forma_pagamento, status, observacoes } = req.body;

        const { data: updated, error } = await supabase
            .from('FINANCEIRO')
            .update({
                descricao,
                valor,
                data,
                vencimento,
                categoria,
                centro_custo,
                forma_pagamento,
                status,
                observacoes,
                updated_at: new Date().toISOString()
            })
            .eq('id', id)
            .eq('user_id', user.id)
            .select()
            .single();

        if (error) throw error;

        res.json({ status: 'success', data: updated });
    } catch (error: any) {
        console.error('[Financeiro] Error updating transaction:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// DELETE /api/financeiro/:id - Delete financial transaction
financeiroRouter.delete('/:id', async (req: Request, res: Response) => {
    try {
        const user = await getAuthUser(req);
        if (!user) {
            return res.status(401).json({ status: 'error', message: 'Unauthorized' });
        }

        const { id } = req.params;

        const { error } = await supabase
            .from('FINANCEIRO')
            .delete()
            .eq('id', id)
            .eq('user_id', user.id);

        if (error) throw error;

        res.json({ status: 'success', message: 'Transaction deleted successfully' });
    } catch (error: any) {
        console.error('[Financeiro] Error deleting transaction:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
});
