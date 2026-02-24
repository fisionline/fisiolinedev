# ☁️ Fisionline - Gestão Inteligente para Clínicas

![Fisionline Preview](./public/project-preview.png)

> **Plataforma completa para gestão de clínicas de Fisioterapia e estúdios de Pilates.**
> Design moderno, performance de alta velocidade e focado na conversão de novos pacientes.

---

## 🚀 Sobre o Projeto

A **Fisionline** é uma solução SaaS (Software as a Service) desenvolvida para modernizar a administração de clínicas. Diferente de sistemas legados complexos, focamos em uma experiência de usuário (UX) fluida, visual premium e funcionalidades que realmente importam.

O sistema é dividido em duas partes principais:
1.  **Landing Page de Alta Conversão:** Uma vitrine moderna para atrair pacientes, explicar os serviços e vender planos.
2.  **Painel Administrativo (Dashboard):** Gestão completa de agendamentos, pacientes, prontuários, financeiro e configurações.

---

## ✅ O Que Já Está Pronto

O sistema está em **fase avançada de desenvolvimento**, com os núcleos principais 100% operacionais:

### 🎨 Frontend & Design (SaaS Premium)
*   [x] **Landing Page Responsiva:** Design otimizado para conversão, sem componentes genéricos de IA. Visual limpo e técnico.
*   [x] **Identidade Visual:** Sistema de cores profissional (Indigo/Slate), tipografia Inter e geometria moderna (`rounded-lg`, bordas sutis).
*   [x] **UI Kit:** Componentes reutilizáveis (Botões, Modais, Tabelas, Inputs) padronizados.

### 🔐 Autenticação & Segurança
*   [x] **Login Seguro:** Integração com Supabase Auth.
*   [x] **Recuperação de Senha:** Fluxo completo de "Esqueci minha senha".
*   [x] **Proteção de Rotas:** Redirecionamento automático de usuários não autenticados.

### 📅 Gestão Clínica (Core)
*   [x] **Dashboard Inteligente:** KPIs em tempo real (Atendimentos, Faturamento, Novos Pacientes).
*   [x] **Agenda Interativa:** Visualização por Mês, Semana e Dia com drag-and-drop.
*   [x] **Lista de Pacientes:** Filtros avançados, busca rápida e status (Ativo/Inativo).
*   [x] **Prontuário Eletrônico:** Ficha completa com Dados Pessoais, Anamnese, Evolução e upload de documentos.
*   [x] **Pagamentos & Checkout:** Integração de checkout visual com seleção de planos (Mensal/Anual).

### ⚙️ Arquitetura
*   [x] **Backend Node.js:** Servidor Express intermediário para lógicas de negócio e logs.
*   [x] **Banco de Dados:** PostgreSQL via Supabase.
*   [x] **Logs Detalhados:** Sistema de logging robusto para debug.

---

## 🔮 Próximos Passos (Roadmap)

*   [ ] **Integração WhatsApp (ZapFisio):** Envio automático de lembretes de consulta.
*   [ ] **Relatórios PDF:** Geração de documentos formais para impressão (Atestados, Prontuários).
*   [ ] **Teleconsulta:** Módulo de vídeo integrado (WebRTC) para atendimentos remotos.
*   [ ] **Financeiro Avançado:** Emissão de Boletos e Notas Fiscais (NFS-e).
*   [ ] **App Mobile:** Versão React Native para profissionais em campo.

---

## 🛠️ Tecnologias Utilizadas

*   **Frontend:** React, Vite, TypeScript, Tailwind CSS v3.
*   **Backend:** Node.js, Express.
*   **Database & Auth:** Supabase (PostgreSQL).
*   **Deploy:** Vercel.
*   **Ícones:** Lucide React.

---

## 💻 Como Rodar Localmente

Siga este tutorial para rodar o projeto na sua máquina:

### Pré-requisitos
*   Node.js (v18 ou superior)
*   Git

### Passo a Passo

1.  **Clone o repositório**
    ```bash
    git clone https://github.com/AtualzDev/FisioDevelop.git
    cd FisioDevelop
    ```

2.  **Instale as dependências**
    ```bash
    npm install
    ```

3.  **Configure as Variáveis de Ambiente**
    Crie um arquivo `.env` na raiz do projeto com suas chaves do Supabase:
    ```env
    VITE_SUPABASE_URL=sua_url_supabase
    VITE_SUPABASE_ANON_KEY=sua_chave_anonima
    VITE_API_URL=http://localhost:3001
    ```

4.  **Inicie o Servidor Backend (API)**
    Abra um terminal separado e rode:
    ```bash
    cd server
    npm install
    npm run dev
    ```
    *O servidor rodará em `http://localhost:3001`*

5.  **Inicie o Frontend**
    Em outro terminal (na raiz do projeto):
    ```bash
    npm run dev
    ```
    *O site estará disponível em `http://localhost:5173`*

---

<p align="center">
  Desenvolvido por <strong>AtualzDev</strong> | <a href="https://github.com/AtualzDev">GitHub</a>
</p>
