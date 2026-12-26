# Azeroth Idle

## Fase 5 · Coleção de heróis

- [x] Migrar as contas e substituir equipamentos por caçada, Box, auto-poções e orbes.
- [x] Integrar 92 unidades em 23 mapas, quatro pilares, cores astrais e Templo dos Titãs.
- [x] Validar progressão de 1 a 80, mercado de heróis, escrow, passe e VIP.
- [x] Recalibrar poções, orbes e Templo com 300 trajetórias de 30 dias e [comparar os preços e a rota de espera](reports/phase5-prices.md).
- [x] Recalibrar a curva de XP com metas da Fase 4 e [comparar 300 jogadores com e sem Templo em 30 dias](BALANCE_REPORT.md).
- [x] Substituir o corte diário de XP por redução linear, mostrar a taxa do próximo abate e repetir a simulação com e sem Templo.
- [x] Corrigir os nomes das unidades e vincular os 44 sprites enviados, incluindo Chen Malte do Trovão em Tanaris, Renault Mograine no Monastério Escarlate e Darion Mograine nas Terras Pestilentas.
- [ ] Conferir com dados reais a velocidade de progressão e a frequência de rituais antes do nível máximo.

## Histórico

- [x] **Geração de tiles.** `npm run tileset` associa os originais de `public/sprites` a `heroes[].sprite` em modo de leitura. Grava PNGs de 48×48 em `public/sprites/heroes/<id>.png` e o atlas e o mapa em `public/assets`. As máscaras em `scripts/hero-masks` refinam os recortes dos 44 originais. Arquivos novos ou substituídos usam a tolerância de 15% nas bordas quando opacos.
- [x] **Fase 1 — Fundação e motor.** Catálogo compartilhado, balanceamento em JSON, SQLite com WAL, JWT, Warband, combate online e offline, instâncias, loot, profissões, encantamento, API REST e WebSocket, cliente mínimo e testes.
- [x] **Fase 2 — Cliente jogável.** Cadastro e login, Warband, seleção de facção e raça, mapas, combate idle, instâncias, inventário, talentos, profissões e resumo offline em React com REST e WebSocket.
- [x] **Fase 3 — Economia e serviços.** Mercado P2P com escrow e leilões, Stripe Checkout com webhook assinado, fila administrativa de saques Pix manuais, passe sazonal e VIP pré-pago. Testes locais de concorrência e duplicação concluídos.
- [x] **Fase 4 — Balanceamento e QA local.** Simulação Monte Carlo com autoajuste, E2E da economia, testes de carga e concorrência, observabilidade, revisão de segurança e conciliação local.

A fase 2 usa ilustrações e chefes originais com a nomenclatura de raças, classes, zonas, instâncias e itens fornecida para o catálogo.


## Fase 4 · Estado da entrega

- [x] Redistribuir a queima de ouro entre reparos, encantamentos e profissões e testar a participação de cada despesa nos dias 1–30 e 15–30.

- [x] Simular 30 dias com 210 F2P, 60 VIP e 30 Whales, validar os KPIs e gerar o [relatório histórico](reports/phase4-balance.md).
- [x] Validar por HTTP o cadastro, o combate, a venda de um drop BoE, a custódia, o rake, o VIP, o passe e a leitura administrativa.
- [x] Documentar comandos, conta de demonstração e configuração dos provedores.
- [x] Teste de carga local e disputa por item em conexões WAL independentes.
- [x] Métricas administrativas, saúde do processo, prontidão do banco e revisão de segurança local.
- [x] Conciliação de saldos, backup e recuperação testados em banco temporário.
- [x] Build de produção e preparo do servidor para Cloudflare Tunnel.

Consulte o [relatório e guia de operação](RELEASE.md).

## Revisão visual após as quatro fases locais

- [x] Criação por facção com oito ilustrações e seleção das especializações por ícone.
- [x] Atualização de navegação, telas de jogo, rotação e destaque de raridade no inventário.
- [x] Fontes e ícones locais com [créditos e referências](VISUAL.md).


## Fase 2 comercial · integração sobre 65f1fc4

- [x] Mercados separados, lotes de ouro, custódia de 24h e taxas por moeda e VIP.
- [x] Passe de 50 níveis, Elite, metas diárias e semanais, loja e automação VIP.
- [x] Auditoria SHA-256, conciliação, cupons, eventos e revisão administrativa.
- [x] Disputas WAL com 20 conexões, reenvios HMAC e validação local dos adaptadores Pix.

## Fase 3 · Interface e administração sobre a fase comercial

- [x] Integrar o HUD em React e Zustand ao combate do servidor, com recursos por classe, registro filtrável, efeitos, abates por mapa e reprodução do enrage.
- [x] Detalhar XP, materiais e drops offline, com acesso ao VIP quando o limite gratuito é atingido.
- [x] Completar o equipamento, os bônus de conjunto, os filtros VIP, os talentos e o controle de repetição das instâncias.
- [x] Separar os mercados de ouro e RMT, exibir histórico de vendas, custódia e recargas simuladas no banco de demonstração.
- [x] Integrar o passe de 50 níveis, as missões e a página de assinatura.
- [x] Servir o cliente e a rota `/admin` no Express, com controle de acesso, indicadores, eventos, cupons e revisão de saques.
- [x] Validar a demonstração, a idempotência e a conciliação com SQLite. Conferir as telas no Chromium a 390 e 1360 px.

O catálogo mantém a Imperatriz do Gelo como chefe original da Cidadela. O limite de criação é cinco mesmo para VIP. A loja deixou de vender vagas adicionais. Heróis existentes foram preservados. Veja as [instruções de demonstração](README.md). A homologação dos provedores externos continua pendente.

## Pendências externas para lançamento

A validação local não cobre as seguintes etapas.

- Homologar o fluxo externo com conta Stripe de teste e domínio configurado.
- Validar o serviço no host escolhido, publicar o túnel e verificar o domínio público.
- Fazer a revisão visual final com o usuário antes de fechar a versão.
- Homologar Mercado Pago, Asaas e Stripe com contas de teste antes de liberar dinheiro real. O pagamento de saques continua manual.
