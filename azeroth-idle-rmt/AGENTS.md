# AGENTS.md - Diretrizes Obrigatórias do Repositório (Codex Web)

## Contexto do Projeto
Este repositório contém um MMORPG Web Idle/Incremental comercial inspirado na estrutura e monetização do Poke Idle, ambientado no universo de World of Warcraft, com servidor authoritative, economia RMT P2P, Passe de Batalha, VIP e auto-balanceamento por simulação Monte Carlo.

## Restrições do Ambiente Sandbox Offline
- NÃO tente rodar `npm install <novo-pacote>`: o sandbox do Codex Web opera offline após o setup. Use exclusivamente as bibliotecas já instaladas em `package.json` (`express`, `ws`, `better-sqlite3`, `drizzle-orm`, `zod`, `bcryptjs`, `jsonwebtoken`, `react`, `zustand`, `tailwindcss`, `lucide-react`, `vitest`, `supertest`).
- Banco de dados: use `better-sqlite3` com `drizzle-orm` (ou SQL tipado sobre `better-sqlite3`) ativando `PRAGMA journal_mode = WAL;` e `PRAGMA foreign_keys = ON;`.

## Regras Estritas de Engenharia e Segurança Financeira
1. **Zero Placeholders:** É proibido deixar `// TODO`, `// implementar depois`, funções vazias ou mocks falsos no lugar de lógica real.
2. **Servidor Authoritative:** Nenhum cálculo de XP, Ouro, Drops, GearScore, Progresso Offline ou saldo financeiro pode confiar no cliente.
3. **Transações ACID Anti-Dupe:** Toda operação de mercado RMT, Casa de Leilões, saque, upgrade e webhook de pagamento deve rodar dentro de transação `db.transaction(...).immediate()` (`BEGIN IMMEDIATE` no SQLite) com verificação otimista de `version` e registro imutável em `transaction_logs`.
4. **Catálogo e Balanceamento Isolados:**
   - Todo conteúdo temático de WoW (facções, raças, classes, specs, mapas 1-80, dungeons, raids, bosses, sets e lendários) deve ficar centralizado em `shared/data/azeroth-catalog.json`.
   - Todas as fórmulas/coeficientes ajustáveis (curva de XP, HP/Dano por nível, drop rates, ouro por mob, custos de upgrade +1 a +15, taxas) devem ficar em `shared/data/balance-config.json`.
5. **Validação Obrigatória antes de abrir PR:** Antes de encerrar qualquer tarefa, atualize `ROADMAP.md` e execute `npm run typecheck`, `npm test` e `npm run build`, corrigindo eventuais falhas até tudo passar com código de saída 0.
