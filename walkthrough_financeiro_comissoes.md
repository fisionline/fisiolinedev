# Controle de Comissões e Profissionais

Este módulo permite gerenciar as comissões dos profissionais da clínica, baseando-se nos atendimentos realizados e pagos.

## Funcionalidades

### 1. Seleção de Profissional no Agendamento
- Ao criar um novo agendamento, agora é possível selecionar o **Profissional** responsável.
- O sistema lista todos os usuários ativos com cargos relevantes.
- O agendamento salvo vincula o paciente, o procedimento e o **profissional**.

### 2. Configuração de Comissões
- Na aba **Financeiro > Profissionais**, são listados todos os profissionais que possuem atendimentos no período selecionado.
- É possível definir a **Porcentagem de Comissão (%)** para cada profissional.
- A configuração é salva automaticamente ao sair do campo (onBlur).

### 3. Cálculo Automático
- O sistema calcula automaticamente:
    - **Receita Gerada**: Soma dos valores dos atendimentos realizados pelo profissional que já foram **PAGOS** (status 'pago' no Financeiro).
    - **Valor a Receber**: (Receita Gerada * Porcentagem / 100).
- Dados de atendimentos não pagos ("pendentes") não entram no cálculo de comissão até que sejam quitados.

### 4. Fluxo de Pagamento
1. Realize o agendamento vinculando o profissional.
2. No **Fluxo de Caixa**, marque o recebimento como **Pago**.
3. Vá para a aba **Profissionais**.
4. O valor da comissão será atualizado.
5. Para registrar o pagamento da comissão (Saída de Caixa), você pode lançar manualmente uma **Despesa** no Fluxo de Caixa, categorizada como "Comissões" ou "Pagamento de Pessoal".

## Detalhes Técnicos

- **Tabela `PROFISSIONAIS_CONFIG`**: Armazena a % de comissão de cada usuário (`profissional_id`).
- **Função RPC `get_professional_commissions`**: Realiza o cálculo complexo no banco de dados, cruzando `users`, `AGENDAMENTOS`, `FINANCEIRO` e `PROFISSIONAIS_CONFIG`.
- **Integridade**: Apenas agendamentos com vínculo financeiro válido (pago) são contabilizados.

## Próximos Passos Sugeridos
- Implementar botão "Gerar Pagamento" na aba de profissionais para lançar a despesa automaticamente.
- Relatório detalhado de quais atendimentos compõem a comissão (Drill-down).
