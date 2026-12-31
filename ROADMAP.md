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

- [x] **Geração de tiles.** `npm run tileset` associa os originais de `public/sprites` a `heroes[].sprite` em modo de leitura. Grava PNGs de 48×48 em `public/sprites/portraits/<id>.png` e o atlas e o mapa em `public/assets`. As máscaras em `scripts/hero-masks` refinam os recortes dos 44 originais. Arquivos novos ou substituídos usam a tolerância de 15% nas bordas quando opacos.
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

## Fase 6 · Validação da exploração

- Integrar o Canvas e o HUD à caça da Fase 5, com pausa em Explorar e confirmação da tentativa de captura pelo servidor.
- Servir os PNGs de `public/sprites/heroes` pelo Vite e copiá-los para o build. Os IDs vêm do catálogo e os demais heróis usam arte procedural.
- Medir desenhos do terreno por segundo com `?fps`. Preservar a posição ao voltar da Box, separar os seguidores e mostrar o resultado após a animação do orbe.
- Reaproveitar as regras de equipe, proteção, filtros, taxa e duração da bênção. Exibir a Dex a partir das tabelas de aparição das 23 zonas.

### Revisão de desempenho e arte da Fase 6
- Desenhar a equipe em quatro poses de 32 × 32 por espécie com contorno, materiais e paleta alternativa. Preservar os 44 PNGs de referência e aceitar a substituição por folhas animadas horizontais.
- Usar o relógio de animação do navegador e recuperar a cadência de desenho por temporizador se os callbacks pararem por 80 ms em aba visível. Pausar ao ocultar a aba. O indicador de ?fps mede desenhos do Canvas e identifica o relógio ativo. A apresentação pela tela remota depende do compositor.

### Revisão de proporções dos sprites
- Substituir o estilo chibi por quadros de 64 × 64. As 44 folhas usam as fontes de alta resolução e máscaras locais, e as outras 48 usam desenhos indexados por espécie.
- Conferir as páginas de NPC do catálogo como referência visual. As capturas externas não fazem parte do jogo. Conferir variações por expansão antes de alterar IDs.

### Folhas direcionais, paleta HSL e formação inicial
- Ler folhas externas com quatro colunas e cinco linhas, guardar a direção em repouso e exibir a linha de ataque nos golpes do servidor.
- Recolorir as cinco rampas HSL no cache, preservando luminosidade relativa, contornos e transparência.
- Escolher um inicial protegido no cadastro e limitar a equipe a cinco, com migração da posição excedente para a reserva.
- O estudo publicado na Fase 5 é histórico e usa seis integrantes. O simulador atual usa cinco por padrão. Os indicadores de tempo daquele estudo precisam de nova medição antes de serem atribuídos à formação atual.

### Animações 4×5 e iniciais P2
- [x] Gerar 44 folhas de 256 × 320 a partir das artes com máscara, com caminhada em quatro direções, ataque e espelhamento do golpe conforme o alvo.
- [x] Separar retratos do atlas em sprites/portraits e oferecer inspeção quadro a quadro em `/?sprites`.
- [x] Oferecer três iniciais raros P2 com atributos sorteados no servidor, nota de 2,20 a 2,35 e média aproximada de 2,30.

### Fase 7 · Economia do Hero Collector
- [x] Executar caça e progressão de cinco integrantes em grupos determinísticos, com iniciais P2 e estoque limitado por ouro e capacidade.
- [x] Adicionar treino por tempo, custos de AH e RMT, controle de escrow, rituais com duplicatas e matriz de risco por zona.
- [x] Preservar P1–P5 e Astral, separar o histórico da Fase 5 e auditar o ajuste amortecido em até 15 rodadas.
- [x] Cobrir em SQLite o ciclo do cadastro ao pagamento de uma venda P5 Astral disputada por dois compradores.
- [x] Dividir as partidas entre Elwynn e Durotar, verificar abates nos 23 mapas e discriminar as manifestações bloqueadas por lotação da Box por perfil.

### Revisão da Fase 7 · Pureza, raridade e espaço
- [x] Redistribuir as seis faixas por despertar e impedir que a calibração reconcentre a pureza em Exaltada.
- [x] Reduzir a frequência de Astral para 1/131.072 e P5 para 0,09% e medir o volume mensal com liberação automática.
- [x] Permitir liberação opcional de novas duplicatas por nota, online e offline, com registro de auditoria e proteção de raridades.

## Fase 7 · Revisão da Nota de Alma e do Templo
- [x] Separar as curvas normal e Astral, preservar iniciais P2 de 2,20 a 2,35 e desativar limites de liberação da escala antiga.
- [x] Restringir o sacrifício a reservas normais a partir de 3,50 no altar, no servidor e no filtro de leilões.
- [x] Publicar a distribuição por raridade e nota antes dos descartes e repetir a simulação de 300 contas durante 30 dias.

## Fase 7 · Distribuição global de capturas
- [x] Recalibrar os encontros nos 23 mapas com raridades básicas em todas as faixas, preservando os níveis mínimos das superiores e a dificuldade por zona.
- [x] Medir as capturas antes da liberação por mapa, raridade e centésimo de nota, incluindo P5, Astrais e a interseção.
- [x] Validar as metas globais em 30 dias e manter a reprodução histórica da Fase 5 com as tabelas originais.

## Fase 7 · Manifestação pós-abate
- [x] Reduzir de 9,5% para 6,9% a manifestação normal e preservar a manifestação garantida de Astrais.
- [x] Comparar P5, Astrais e P5 Astrais por raridade com a referência de 9,5% e verificar o volume de 12 a 13 milhões de capturas na simulação de 30 dias.

## Fase 7 · Escalas normal e Astral
- [x] Ajustar a chance Astral para 1/180.000 com bônus VIP de 25% e teto de evento de 2×.
- [x] Recalcular notas de capturas novas e antigas pelos quatro pilares com escalas de 0 a 6 para normais e de 6 a 10 para Astrais.
- [x] Separar P5 normais, P5 Astrais e todos os Astrais no estudo de 30 dias e verificar os limites em cada captura.

## Fase 7 · Estudo longitudinal
- [x] Simular 90 dias contínuos com três sementes e o balanceamento fixo, mantendo o cenário original de 30 dias como controle.
- [x] Conciliar saldos diários, medir emissão e retirada por perfil, Gini, curva de Lorenz e participação no estoque de ouro.
- [x] Apurar P5 normais, Astrais e P5 Astrais por raridade e centésimo de nota, antes da liberação automática.

## Fase 7 · Ajustes no nível 80
- [x] Distribuir Lendários e Míticos nos cinco mapas de nível 76–80 e manter os sorteios P5 e Astral.
- [x] Integrar a Égide dos Titãs ao servidor, acerto offline, altar, HUD e auditoria de ouro.
- [x] Repetir os 90 dias nas mesmas três sementes, com comparação por período, adesão simulada e controle dos 30 dias iniciais.

### Égide progressiva no nível 80

- [x] Calcular o preço pelo ouro bruto dos abates do dia UTC anterior, incluindo o acerto offline, com piso e teto iguais para todos os perfis.
- [x] Exibir o cálculo no altar e validar o preço confirmado antes de consumir ouro ou reservas.
- [x] Comparar os saldos F2P e VIP, a concentração de ouro e a emissão líquida nas mesmas três sementes contra o custo fixo.

### Fase 7 · Sensibilidade à adesão à Égide

- [x] Comparar 30%, 50% e 70% de adesão com a referência de 80% nas sementes 42731, 940019 e 20260317. Em cada bloco de dez grupos, usar os primeiros 3, 5, 7 ou 8 grupos na ordem 0, 6, 3, 7, 1, 5, 2, 8, 4, 9. Manter a cobrança progressiva e as chances de P5 e Astral.
- [x] Medir emissão sobre retiradas nos dias 61–90, saldos médios por perfil, razão VIP/F2P, Gini e participação dos 10% mais ricos no dia 90.

### Fase 7 · Manutenção de expedição

- [x] Registrar no servidor a manutenção sobre o excedente de ouro de abates no nível 80, com isenções inicial e diária, acerto offline e auditoria.
- [x] Detalhar o valor isento no combate e a retirada no resumo offline.
- [x] Reproduzir a comparação entre 30%, 50%, 70% e 80% de adesão via `npm run simulate:90 -- --sensitivity`, conciliando retiradas e saldos por mundo e perfil.

### Legado · Progressão e expedições coletivas

- [x] Implementar vínculo por herói com reinício na venda, prestígio com títulos e oito expansões de Box em ouro.
- [x] Integrar sete montarias ao mapa, com compra direta, sorteio sem repetição por dez fragmentos e velocidade de exploração.
- [x] Criar guildas com fortaleza e contribuições, chefe mundial, raide, ranking de dano e entradas diárias validadas no servidor.
- [x] Separar o gerador de recompensas da genética e conciliar fragmentos, sorteios, entradas e gastos nos 90 dias de 30%, 50%, 70% e 80% de adesão à Égide.

- [x] Estender o estudo econômico para 365 dias com as mesmas três sementes e quatro adesões à Égide, acompanhando gastos permanentes, emissão líquida e saldos F2P e VIP em janelas de 30 dias.

### Oficina de montarias

- [x] Adicionar variantes astrais, armadura, prestígio por montaria, expedição semanal de guilda e forja de moedas para rastros cosméticos.
- [x] Integrar compras idempotentes, conferência de preço e saldo, migração de contas e efeitos no Canvas.
- [x] Manter chefes e raides após completar o estábulo, conciliar os fragmentos e oferecer o estudo anual pelas quatro adesões com `npm run simulate:365`.

### Economia do primeiro mês e do fim de jogo

- [x] Suavizar o ouro dos níveis 11 a 59 e separar a manutenção progressiva do orçamento opcional da simulação.
- [x] Ajustar as receitas de fragmentos e permitir trocar excedentes por uma redução do custo em ouro da Forja.
- [x] Medir a emissão desde a primeira janela de 30 dias, as diferenças entre perfis e o impacto de encerrar as compras permanentes.
- [x] Verificar as 4.032 janelas de 30 dias nas três sementes e quatro adesões. Razões entre 1,0540 e 1,1560. Conferir os últimos 90 dias com gastos do Legado removidos e os demais fluxos fixos.
