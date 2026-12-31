# Azeroth Idle
## Menus, celular e encontros de chefes
- [x] Dar identidade à coleção, às prateleiras, ao atlas, ao ritual, à trilha, ao cofre e ao VIP.
- [x] Abrir ofertas em painel persistente ou em ficha móvel, com comparação de atributos, filtros rápidos e confirmação separada.
- [x] Apresentar entrada, ataques distintos, marcos de vida e dissipação para 13 chefes, com prévia em Mapas e movimento reduzido.
## Revisão do combate e da interface
- [x] Recortar o mapa em telas estreitas, garantir controles de viagem, atualização e efeitos com 44 px e oferecer consulta aos saldos completos.
- [x] Reservar poses de antecipação e contato em 15 e 30 FPS e sincronizar a vida, o som e os efeitos com o novo instante do golpe.
- [x] Revisar os 528 quadros de ataque dos 44 personagens, com atenção a Ysera, Kel’Thuzad, Kael’thas, Gul’dan, Yogg-Saron e Kil’jaeden. Conferir a escala de equipe e as duas paletas.
## Animação individual
- [x] Usar PNGs editáveis como fonte das 88 folhas. O build apenas empacota as imagens sem perdas.
- [x] Integrar os 20 quadros indexados da Jaina e sua paleta astral.
- [x] Integrar 20 poses de Arthas nas duas paletas.
- [x] Integrar 20 poses de Illidan nas duas paletas.
- [x] Integrar 20 poses de Sylvanas nas duas paletas.
- [x] Integrar 20 poses de Thrall nas duas paletas.
- [x] Integrar 20 poses de Varian Wrynn nas duas paletas.
- [x] Integrar 20 poses de Anduin Wrynn nas duas paletas.
- [x] Integrar 20 poses de Tyrande nas duas paletas.
- [x] Integrar 20 poses de Malfurion nas duas paletas.
- [x] Compor com recortes dos originais e retoques indexados mais 700 poses de 35 personagens nas duas paletas.
- [x] Revisar rostos e efeitos em tamanho de combate e verificar os 880 quadros nas duas paletas.
- [x] Refinar a mandíbula móvel de Yogg-Saron, as placas de Asa da Morte e o martelo de Ragnaros.
- [ ] Redesenhar cada pose integralmente à mão, incluindo as partes que ainda reutilizam pixels de outras poses ou dos retratos.
- [x] Rasterizar a 112×112 nativos sem filtro de iluminação. Aplicar retoques de tinta em 880 poses e conferir as folhas normal e astral.
- [x] Refinar expressão e perspectiva por pose nas 44 sequências e gravar luz e sombra nas duas paletas durante a geração das folhas.
- [x] Traçar as 20 poses de Yogg-Saron com coordenadas independentes para corpo, mandíbulas, presas e tentáculos.
- [x] Separar Anub’arak, Ragnaros e Asa da Morte do modelo humanoide com 20 poses próprias por chefe, incluindo as variantes astrais.
- [x] Traçar 20 poses individuais de Chen, Lady Vashj, Jaina, Arthas, Kel’Thuzad e Illidan com duas paletas.
- [x] Separar as 200 poses de Hogger, Gazlowe, Kael’thas, Maiev, Alleria, Sylvanas, Tyrande, Malfurion, Alexstrasza e Ysera.
- [x] Traçar 480 poses para os 24 personagens restantes e retirar o modelo compartilhado de corpo e rosto do gerador de combate.
- [x] Conferir 44 funções de desenho independentes e 20 silhuetas por personagem. As coordenadas são autorais. O código rasteriza cada pose e aplica a paleta astral.

## Ilustrações de combate
- [x] Desenhar novas folhas de 20 células por personagem na grade de 56 px. As 44 artes de referência continuam disponíveis no Guia e nos retratos.
- [x] Validar os contornos das 880 poses e suas variantes astrais e empacotar em WebP sem perdas para a arena.

## Profundidade dos retratos
- [x] Separar uma região móvel por retrato e reconstruir a superfície revelada no movimento com contornos traçados no plano de 96 px.
- [x] Aplicar variação de perspectiva, volume das articulações e correções de pixel art nas folhas derivadas. O quadro zero conserva o registro da fonte.

## Poses individuais
- [x] Definir 528 poses de ataque nos 44 retratos, com controle por quadro do tronco, dos dois braços e da flexão dos joelhos.
- [x] Animar o tecido e os reflexos em coordenadas da arte de origem, sem regravar os PNGs.

## Coreografia e efeitos
- [x] Ampliar as folhas normais e astrais para quatro poses de repouso, doze de golpe e quatro de reação.
- [x] Desenhar um efeito de sete pixels por espécie e recruta, com dispersão em seis etapas.
- [x] Oferecer câmera lenta nas prévias sem alterar o relógio da caçada.

## Mercado e combate
- [x] Agrupar as ofertas em linhas expansíveis com ordenação, lance e compra sob confirmação.
- [x] Separar anúncios de ouro e heróis e testar a leitura no celular.
- [x] Coreografar os 44 personagens com arte fornecida e preservar o instante de impacto.

## Abertura e coleção
- [x] Preparar 88 retratos WebP no build sem regravar as 44 fontes ou suas máscaras.
- [x] Integrar o Guia de Azeroth à abertura, à Box e ao acompanhamento do mapa atual.
- [x] Ajustar os efeitos à posição das armas, o destaque dos chefes e a leitura da equipe no celular.
- [x] Exibir a identidade e a nota da reserva antes de confirmar a libertação.

## Migração visual 2D
- [x] Sincronizar vida, golpes, cura e captura e atualizar as métricas por região.
- [x] Adicionar detalhes regionais nas 23 zonas e efeitos de ataque por personagem.
- [x] Refinar abertura, Box, comparação, loja, mercado, Passe, relatório offline e revisão de sacrifício.

- [x] Preservar originais com manifesto SHA-256, integrar cinco cenas de abertura e fichas da equipe.
- [x] Adicionar busca por zona e herói, prévia astral e frequência de encontros no atlas.

- [x] Canvas de 480 × 270 e 320 × 180, escala física inteira, câmera e pausa de desenho.
- [x] Construir 23 cenários com cinco planos e paralaxe.
- [x] Animar 92 espécies e o recruta com retratos e variantes astrais.
- [x] Exibir dano, recuperação, abate e captura por evento do servidor sem alterar a simulação.
- [x] Adotar HUD pixelado, Box virtualizada e guia de arte reproduzível.
- [ ] Revisar as poses individualmente e medir sessões prolongadas em aparelhos móveis físicos.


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

## Revisão transversal de interface
- [x] Agrupar a navegação, adicionar atalhos móveis e devolver o foco após fechar diálogos.
- [x] Adaptar a arena à altura disponível e individualizar os controles de som.
- [x] Abrir a captura correta na Box e permitir consulta de região pelo guia sem viajar.
- [x] Revisar compras na Alquimia, seleção do Templo e confirmações financeiras.
- [x] Paginar a trilha do Passe, filtrar o extrato e comparar benefícios VIP.
- [ ] Homologar o desempenho de oito horas e o uso com teclado virtual em aparelhos físicos.

### Direção de arte e leitura dos menus
- [x] Navegar pelas regiões na entrada e reutilizar os mapas originais nos cabeçalhos.
- [x] Ampliar a arena em escala inteira e distinguir prejuízo por hora de lucro.
- [x] Diferenciar seis poções e quatro orbes e destacar encontros, reservas e recompensas.
- [x] Exibir equivalências monetárias nas confirmações e evitar mudar o herói anunciado ao receber uma captura.
- [x] Cobrir 11 tamanhos de tela no roteiro de verificação com Chromium.

### Movimento, chefes e ornamentação
- [x] Coordenar preparação, impacto, recuo e retorno em nove famílias de movimento com cadência por personagem.
- [x] Marcar o alvo, as passagens de 75%, 50% e 25% de vida e a derrota dos chefes sem mudar a simulação.
- [x] Aplicar a moldura vetorial de nove partes à entrada, navegação, menus, diálogos e administração.

### Animação com as artes fornecidas
- [x] Preparar no build as articulações dos 44 retratos em versão normal e astral, com 20 quadros por folha e sem gravação nos originais.
- [x] Integrar as poses ao combate, à entrada, às fichas, ao Guia e aos Mapas. Permitir rever o ataque sem iniciar uma luta.
- [x] Sincronizar som de impacto e quebra de vida dos chefes, respeitando os controles de volume e movimento reduzido.
- [ ] Avaliar em aparelhos físicos e substituir por poses desenhadas à mão quando houver arte adicional.

### Menus e gestos no celular
- [x] Abrir a ficha móvel sem deslocar a coleção e agrupar as rotas por atividade.
- [x] Reorganizar prateleiras, extrato, trilha de recompensas e navegação de zonas.
- [x] Permitir deslizar na entrada, no Guia e na trilha, mantendo botões de navegação.
- [x] Suavizar a recuperação de cada golpe e pausar a renderização de fundo ao abrir diálogos.

### Fase 5 — Polimento da arena e revisão visual
- [x] Diferenciar os tempos de respiração, preparação, soltura, contato e recuo das 44 sequências e manter o relógio de combate do servidor.
- [x] Permitir inspecionar as 20 poses normais e astrais no Guia, inclusive com movimento reduzido.
- [x] Ampliar o combate, pausar a cena coberta por outro diálogo e devolver o foco ao fechar.
- [x] Conferir entrada, Guia, nove menus e fluxos auxiliares em Chromium a 320×568, 390×844, 844×390 e 1366×768.
- [x] Conferir separadamente a Box com 500 heróis e uma batalha com seis aliados em banco temporário.
- [ ] Avaliar em Android e iOS físicos, validar com jogadores e medir desempenho em sessões de várias horas.

Para repetir a revisão com Chromium e Playwright para Python instalados, execute `npm run build` e `npm run test:visual`. O teste sobe uma demonstração local em memória. As capturas ficam em `visual-review/`. Para repetir a comparação do quadro de impacto do Guia no mesmo ambiente, rode `npm run test:visual -- --baseline visual-review --output visual-review/repeticao`. Os demais registros incluem dados de combate variáveis e precisam de comparação visual.

### Fase 6 — Fundação visual e celular
- [x] Centralizar cores, recortes, foco, movimento reduzido e tamanhos de toque em `client/design/`. Manter as folhas anteriores necessárias aos componentes existentes.
- [x] Fixar os cinco destinos do celular e levar o menu para a lateral em paisagem. Priorizar a arena e tirar as barras fixas da área de combate.
- [x] Reaproveitar a arte da entrada com fechos de metal e esmalte regional, reforçar os botões e ampliar os campos de login.
- [x] Aguardar dez segundos de amostragem antes de projetar os ganhos e o tempo para o próximo nível.
- [x] Cobrir a geometria da arena normal e ampliada, foco, toque e largura em Chromium com o teste visual. Incluir 667×375.

### Fase 7 — Menus e Mercado
- [x] Separar o Mercado, reunir filtros e ordenação, comparar notas e IVs e exibir o saldo projetado ao comprar ou reservar. Aceitar valores RMT em reais sem arredondar frações de centavo.
- [x] Adicionar lista detalhada virtualizada e medalhões na Box, indicadores de exploração nos Mapas e eficiência e autonomia na Alquimia.
- [x] Iluminar os vínculos do ritual e abrir o Mercado pelo Templo com a nota mínima configurada.
- [x] Ilustrar cinco recompensas do Passe, mostrar benefícios do VIP e agrupar caçadas consecutivas no extrato sem alterar o histórico.
- [x] Testar entradas de preço, extrato e navegação do Templo. Verificar a primeira oferta antes de 35% da altura nas cinco janelas de teste.
- [ ] Validar os novos fluxos em aparelhos físicos, com teclado virtual e recortes de tela. Concluir a migração das folhas de estilo antigas por componente.

### Fase 8 — Direção de movimento
- [x] Usar os desenhos individuais na entrada compacta, variar os ciclos de respiração por gesto e preservar os pés das poses terrestres. Reservar preparação, soltura, contato e retorno de 15 a 60 Hz em cadência regular.
- [x] Recombinar as poses existentes para saudações e derrotas. Permitir ensaio das três sequências no Guia em velocidade normal e lenta.
- [x] Gerar pranchas por personagem em 112 e 56 px e verificar transparência e margens dos 880 quadros com `python3 scripts/check-cels.py ../quadros810` após o build.
- [x] Revisar a anatomia das 44 sequências e acrescentar 88 poses-chave de vitória e derrota, nas paletas normal e astral. Ver [auditoria das 22 poses](AUDITORIA-22.md).
- [x] Conferir os 968 quadros com `python3 scripts/anatomy.py ../anatomia.csv` e testar o acesso aos finais pelo Guia.
- [ ] Desenhar as passagens intermediárias dos finais e refinar apoio, perspectiva e proporções dos casos priorizados na auditoria.

### Fase 9 — Encontros e descobertas
- [x] Diferenciar treze entradas, marcar limiares de vida e destacar críticos e finalizações. Preservar preferências de movimento e som.
- [x] Priorizar Astrais, P5, Míticos e notas a partir de 8,50 na revelação e no resumo. Disponibilizar o Diário de Capturas autenticado por conta, com navegação por cursor e acesso à Box. Registros antigos usam a hora da gravação quando não há horário do abate.

### Fase 10 — Homologação
- [x] Testar a janela de métricas em 86.400 atualizações simuladas, a paginação com inserções concorrentes e a autorização do diário. Ampliar a regressão visual em Chromium com o Guia e o Diário.
- [ ] Homologar em Android de entrada e intermediário, Safari iOS e tablets físicos. Medir consumo, temperatura, memória e FPS durante 2, 8 e 24 horas reais. Validar compreensão com novos jogadores, leitores de tela e licenças de publicação.

### Animação dos 44 personagens · 24 quadros
- [x] Folhas adicionais em `client/public/passage`, com quatro células de 112 × 112 por paleta. Arte assistida por IA com referências individuais, recorte e remapeamento para as paletas existentes.
- [x] No Guia, os quadros 12 e 13 substituem a preparação final e o contato. Elevação e vitória ocupam 21–22, queda e derrota ocupam 23–24. O combate usa os mesmos desenhos e preserva o tempo do servidor.
- [x] Validar contornos, apoio na linha 103, navegação e leitura das duas paletas. O relatório de anatomia mede silhuetas e não certifica articulações ou continuidade de figurino.

### Continuidade dos 44 · revisão de acabamento
- [x] Conferir a sequência ativa de 24 quadros e retocar os detalhes indexados nas duas paletas. No conjunto de 18 quadros de base por personagem, os motivos foram desenhados por personagem e reposicionados com rastreamento de pixels.
- [x] Ajustar manualmente as medidas de seis poses por personagem e retocar metais, joias, tecido e anatomia das criaturas. Completar as armas de VanCleef, Renault, Liadrin e Greymane nos desfechos.
- [x] Manter as imagens de origem sob verificação SHA-256. Os ajustes se limitam à arte derivada.

### Revisão anatômica · 792 de 792 quadros revisados
- [x] Jaina, quadros 11, 14 e 15 do Guia. Desenhos em grade de 112 × 112 e exportação normal e Astral.
- [x] Jaina, quadros 1–10 e 16–20 do Guia. Composição manual com camadas novas de pixel art reaproveitadas entre quadros.
- [x] Arthas, quadros 1–11 e 14–20 do Guia. Repintura em camadas, com variações de empunhadura, apoio e reação.
- [x] Illidan, quadros 1–11 e 14–20 do Guia. Asas abertas e recolhidas, flexão das pernas e empunhadura dupla em ambas as paletas.
- [x] Sylvanas, quadros 1–11 e 14–20 do Guia. Puxada da corda, perfil, flexão dos joelhos e retorno do arco nas duas paletas.
- [x] Thrall, quadros 1–11 e 14–20 do Guia. Elevação do martelo, transferência de peso e recuperação com as duas mãos nas duas paletas.
- [x] Varian, quadros 1–11 e 14–20 do Guia. Elevação da espada, avanço, perfil e recuperação nas duas paletas.
- [x] Anduin, quadros 1–11 e 14–20 do Guia. Conjuração da Luz, mudança de apoio, movimento do manto e recuperação nas duas paletas.
- [x] Tyrande, quadros 1–11 e 14–20 do Guia. Crescente lunar, movimento do cabelo, perfil e mudança de apoio nas duas paletas.
- [x] Malfurion, quadros 1–11 e 14–20 do Guia. Galhada, barba, penas, conjuração e retração das raízes nas duas paletas.
- [x] Khadgar, quadros 1–11 e 14–20 do Guia. Ombreiras de escamas, apoio das pernas, giro do cajado e recuperação nas duas paletas.
- [x] Grommash Grito Infernal, quadros 1–11 e 14–20 do Guia. Machado, apoios e armadura nas duas paletas. Correção adicional dos quadros 12 e 13 de passagem.
- [x] Uther, quadros 1–11 e 14–20 do Guia. Livro, giro do martelo, transferência de peso e reação nas duas paletas.
- [x] Alleria e Turalyon, quadros 1–11 e 14–20 do Guia. Revisão parcial de anatomia, armas e placas.
- [x] Kel’Thuzad, Ragnaros, Archimonde, Kil’jaeden, Gul’dan e Medivh, quadros 1–11 e 14–20. Revisão parcial de rostos, membros e conjuração.
- [x] Asa da Morte, Alexstrasza, Yogg-Saron e Ysera, quadros 1–11 e 14–20. Revisão parcial de mandíbulas, olhos, chifres e gestos.
- [x] Hogger, Edwin, Garona, Rexxar e Chen. Revisão parcial de rosto, ombros, tronco e mãos.
- [x] Gazlowe, Whitemane, Renault, Liadrin e Darion. Revisão parcial de expressões, insígnias, elmos e braços.
- [x] Greymane, Muradin, Saurfang, Vashj e Kael’thas. Revisão parcial de postura, barba, presas, escamas e gestos.
- [x] Cairne, Vol’jin, Maiev, Anub’arak e Akama. Revisão parcial de chifres, presas, máscara, mandíbula e tentáculos.

Os 44 personagens tiveram os quadros 1–11 e 14–20 revisados. A contagem mede cobertura. Ainda há áreas reaproveitadas e diferenças de proporção nas transições para os quadros 12 e 13.

### Continuidade do ataque · 44 personagens
- [x] Recompor os dois contatos em 112 × 112 nas duas paletas e sincronizar o atlas com as primeiras colunas de passagem.
- [x] Conferir os 88 pares com os vizinhos de preparo e retorno, preservando as transições de vitória e derrota.
- [x] Testar a igualdade de pixels das duas fontes usadas em combate e limitar saltos de área opaca.

### Articulações e distribuição de peso · ataque
- [x] Ajustar 12 desenhos por personagem nos 44 ciclos de ataque, nas duas paletas, preservando a faixa de apoio e os arquivos de origem enviados.
- [x] Sincronizar a pausa de contato com o movimento na arena e no Guia, incluindo o retorno completo até a fase 1,65.
- [x] Cobrir o apoio e as exposições de recuperação em diferentes cadências de exibição.

### Pintura das articulações · 44 personagens
- [x] Retocar as cores internas dos 528 quadros de ataque, com ênfase na dobra dos cotovelos e nas juntas da armadura.
- [x] Fazer uma segunda passagem em 12 personagens com golpes pesados e transferir os contatos para as duas paletas.
- [x] Conferir a preservação das silhuetas e dos arquivos originais.

### Volumes e perspectiva · animações de combate
- [x] Integrar 800 quadros de repouso, ataque e reação para 40 personagens, com paletas normal e astral e contatos sincronizados.
- [x] Substituir os 60 quadros principais de Arthas, Illidan e Varian e rever o martelo nos 20 de Muradin.
- [x] Renovar o ciclo 00–19 de Malfurion Tempesfúria.
- [x] Integrar 176 desenhos de elevação, vitória, queda e derrota dos 44 personagens nas duas paletas.
- [x] Verificar o conteúdo dos 24 quadros por personagem contra as respectivas matrizes XPM e acompanhar a posição das armas, mãos e garras nos 44 ciclos.
- [x] Manter a chave de Gazlowe visível nos 24 desenhos e sincronizar os rastros com os pontos de emissão na arena e no Guia.

### Continuidade dos gestos e armas duplas
- [x] Alinhar os 24 quadros de cada um dos 44 personagens pelo tronco e pelos apoios, com ritmo de preparação individual e contato preservado.
- [x] Revisar os desenhos 07–10 de Illidan e atualizar as versões normal e astral.
- [x] Separar as trajetórias das duas armas nos seis pares e testar os pontos de emissão nos dois sentidos de combate.
- [x] Separar os machados de Rexxar no golpe descendente, atualizar as poses 09–12 nas duas paletas e sincronizar os dois rastros.

### Revisão de articulações e volta à guarda
- [x] Revisar os quadros 08–15 dos 44 ataques e individualizar a duração das poses 13 e 14 de acordo com o gesto, preservando o instante de impacto.
- [x] Atualizar 23 desenhos de VanCleef, Garona, Darion, Akama, Varian e Gazlowe nas paletas normal e astral, com os pontos das armas e as cópias de contato.
- [x] Verificar a ordem da recuperação em três velocidades nos modos Completo e Compacto.

### Golpes pesados
- [x] Atualizar 15 poses de Muradin, Grommash, Thrall e Uther nas duas paletas, preservando a empunhadura anterior de Muradin no quadro 09.
- [x] Acompanhar a curvatura dos golpes entre os quadros 08 e 12 e exibir o arco do martelo de Uther junto da conjuração na arena e no Guia moderno.
- [x] Testar o espelhamento e a posição final dos rastros nas duas paletas.

### Espadas de Azeroth
- [x] Integrar 15 poses de ataque em 112 × 112 para Renault Mograine, Genn Greymane, Turalyon e Arthas, com matrizes XPM, folhas normais e astrais e cópias de contato sincronizadas.
- [x] Revisar a trajetória da lâmina do preparo ao impacto e testar a diferença entre estocada e corte, incluindo Arthas espelhado na escala de chefe.
