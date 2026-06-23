# SIGEM Design System
Sistema Integrado de Gestão Escolar de Moçambique

## Brand Identity
- **Nome:** SIGEM
- **Subtítulo:** Sistema Integrado de Gestão Escolar de Moçambique
- **Tipo:** SaaS institucional nacional, dark premium com toque governamental

## Color Palette

### Base
- `--bg-root: #070B14` — fundo raiz (quase preto)
- `--bg-surface: #0D1117` — superfície principal
- `--bg-card: #111827` — cards e painéis
- `--bg-card-hover: #1A2235` — hover em cards
- `--bg-sidebar: #090D18` — sidebar escura
- `--border: #1E2A3A` — bordas subtis
- `--border-muted: #162032` — bordas muito subtis

### Primary — Azul Nacional
- `--blue-600: #1D4ED8` — primary accent
- `--blue-500: #3B82F6` — links, botões secundários
- `--blue-400: #60A5FA` — texto azul claro
- `--blue-50: rgba(29,78,216,0.08)` — backgrounds subtis

### Secondary — Laranja
- `--orange-500: #F97316` — accent secundário, alertas
- `--orange-400: #FB923C`

### Semantic
- `--green-500: #10B981` — sucesso
- `--red-500: #EF4444` — erro
- `--yellow-400: #FBBF24` — aviso
- `--purple-500: #8B5CF6` — destaque especial

### Text
- `--text-primary: #F1F5F9` — texto principal
- `--text-secondary: #94A3B8` — texto secundário
- `--text-muted: #475569` — texto muted

## Typography
- **Heading:** Poppins (600, 700, 800)
- **Body:** Inter (400, 500, 600)
- **Mono:** JetBrains Mono (código, IDs)

## Spacing & Layout
- Sidebar: 240px fixed left
- Header: 64px height
- Content padding: 24px
- Card radius: 12px
- Button radius: 8px
- Border radius small: 6px

## Components

### Sidebar
- Dark `#090D18`, logo no topo
- Nav items com ícones lucide
- Active state: azul fundo `rgba(29,78,216,0.15)` + barra esquerda `#1D4ED8`
- Collapsed state com só ícones

### Cards de Stats
- Fundo `#111827`, borda `#1E2A3A`
- Ícone colorido no canto superior direito
- Número grande Poppins 700
- Tendência com seta (verde/vermelho)

### Tabelas
- Header fundo `#0D1117`
- Linhas alternadas muito subtis
- Status badges com cores semânticas

### Botões
- Primary: `#1D4ED8` bg, branco texto
- Secondary: `#1A2235` bg, `#94A3B8` texto
- Danger: `#EF4444`
- Outline: transparente + borda `#1E2A3A`

## Auth Page
- Split layout: esquerda visual (mapa Moçambique / padrão geométrico + brand), direita formulário
- Fundo root escuro
- Form card `#111827` com borda sutil
- Logo SIGEM no topo

## Motion
- Page transitions: fade + slide-up 300ms
- Card hover: translateY(-2px) + shadow
- Sidebar toggle: slide 250ms
- Loading skeletons animados
