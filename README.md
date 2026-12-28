# Azeroth Idle

## Execução local

Use o Node.js 22 com o módulo nativo de SQLite compilado para essa versão. Execute `npm run dev` para iniciar a API na porta 3000 e o cliente React via Vite. Acesse http://localhost:5173 ou a porta indicada pelo Vite. O cliente encaminha `/api` e `/ws` para a API. Execute `npm run build` e depois `npm start` para servir o cliente compilado em `dist/` e a API na porta 3000.

Neste workspace, o SQLite foi compilado para o Node 22. Se o terminal abrir com o Node 24, execute `export PATH="/workspace/.azeroth-node/node_modules/.bin:$PATH"` na sessão antes de rodar os comandos. As dependências já estão instaladas.

## Demonstração local

Sem `DB_PATH`, túnel, URL pública ou provedores configurados, o servidor de desenvolvimento inicia com `demo.sqlite`. Use **Entrar** para acessar uma das contas locais.

| Acesso | E-mail | Senha |
| --- | --- | --- |
| Jogador | demo@azeroth.local | Demo123! |
| Administração em `/admin` | admin@azeroth.local | Admin123! |

O seed executa uma única vez em banco vazio. As seis ofertas seguem os prazos normais. Reiniciar preserva compras e saldos. Para uma nova demonstração, use `DEMO=1` com um novo `DB_PATH` vazio. Em **Carteira → Recarga**, selecione um pacote e simule a aprovação Pix. Todos os valores desse banco são fictícios.

Use `DEMO=0` para desativar a demonstração. Em produção, defina `NODE_ENV=production`. O arquivo padrão é `game.sqlite` e o servidor recusa um banco marcado como demonstração. Em produção, configure `PUBLIC_URL` com a origem pública e `JWT_SECRET` com um segredo aleatório persistente de pelo menos 32 bytes. Em desenvolvimento sem essa variável, reiniciar o servidor invalida os tokens. O JWT expira em 24 horas. Apenas o banco atribui ADMIN ou VIP.

Veja o [guia de lançamento e resultados da Fase 4](RELEASE.md) para Cloudflare Tunnel, métricas, balanceamento, backup e conciliação.

## Caçada e coleção

No cadastro, escolha um raro P2 protegido. A nota inicial é sorteada na faixa de 2,20 a 2,35. A Auto-Caça começa com ele ativo. O nível é compartilhado pela equipe. Em **Box**, ative de um a cinco heróis, defina a frente e proteja exemplares contra venda, libertação e sacrifício. O catálogo reúne 44 personagens com sprites enviados e 48 unidades regionais. Consulte **Mapas** para ver os encontros de cada zona. Jaina Proudmoore aparece em Dalaran e Illidan Tempesfúria no Templo Negro.

A cada segundo o inimigo ataca o primeiro sobrevivente. A equipe contra-ataca e ganha ouro e XP por abate. Com todos derrotados, a equipe recua por 15 segundos. Em **Mapas**, escolha outra região ao alcançar o teto local. A lista de cada mapa mostra todas as espécies disponíveis nele.

Em **Alquimia**, compre suprimentos e escolha os tipos em uso. O treino opcional concede 6% de dano à equipe por 12 horas. O custo em ouro é o quadrado do nível multiplicado por `training.unit`. O servidor impede recomprar enquanto o efeito está ativo. A auto-poção respeita uma recarga comum de três ticks. A alma de um alvo normal tem 6,9% de chance base de aparecer após o abate e consome um orbe por tentativa, inclusive se escapar. O Orbe Mestre garante a captura da alma manifestada. Almas astrais sempre se manifestam após o abate. Encontros astrais têm chance base de 1/180.000, chance VIP de 1/144.000 (+25%) e teto de 1/90.000 em eventos. Se a Box estiver cheia, o servidor conserva o orbe. As compras do mercado são entregues mesmo acima da capacidade.

Em **Box → Liberação automática**, informe uma nota entre 0,01 e 10,00 e confirme. A regra começa desligada. Ela libera definitivamente apenas novas duplicatas com nota estritamente inferior ao limite, inclusive offline. O primeiro exemplar de cada espécie, P5, Astral, Lendário e Mítico são preservados. A tentativa consome o orbe normalmente. As cópias já guardadas não são tocadas. Uma Box já lotada precisa de pelo menos uma vaga para voltar a capturar. O limite de 3,50 preserva todos os candidatos ao Templo.

A nota normal vai de 0,00 a 6,00 e combina Despertar (35%), Pureza (25%), Sangue (30%) e Índole (10%). A nota Astral vai de 6,00 a 10,00 e usa 25%, 30%, 35% e 10% respectivamente. A interpolação em `scoreCurves` usa centésimos nos dois eixos. A curva normal mantém a base 7,00 em 3,50. Ao migrar da escala anterior, cortes automáticos acima de 3,50 ficam suspensos até nova escolha. A partir de 9,50 exige variante Astral, P5, pureza de pelo menos 96%, soma de IVs a partir de 116 e índole soberana. O Templo consome dez reservas normais desbloqueadas com nota mínima 3,50 e 15.500 de ouro por quatro horas de XP +35%. O efeito acumula duração até 12 horas. No nível 80, a Égide dos Titãs substitui o ritual de XP. Dez reservas com os mesmos critérios e uma taxa progressiva em ouro reduzem de 15 para 5 segundos o recuo por derrota durante 12 horas, inclusive offline. O tempo não acumula. A ativação é manual e o preenchimento automático da Égide preserva P5, Lendários e Míticos.

Para aproveitar o bônus, viaje ao atingir o teto da zona. O contador do ritual continua offline. Se um jogador F2P sair por 11 horas, as últimas seis contam para a caça. Um único ritual de quatro horas ativado na saída terá expirado.

Chen Malte do Trovão é raro em Tanaris (35–45). Ele ocupa o ID interno 46 de Southsea Swashbuckler. Capturas e ofertas existentes dessa espécie exibem Chen e mantêm seus atributos.

### Referências dos 92 nomes

Em [azeroth-catalog.json](shared/data/azeroth-catalog.json), `id` é a chave interna estável da espécie. O campo `name` preserva os nomes de exibição pedidos em português e usa inglês nas unidades regionais. Para conferir a identidade de cada personagem, consulte o nome inglês em `nameEn` e o identificador externo em `npcId`. Uma mesma personagem pode ter vários IDs no WoW. O ID escolhido identifica uma ocorrência, sem definir as regras de encontro deste jogo.

- 86 referências vêm de [AzerothCore WotLK, creature_template](https://github.com/azerothcore/azerothcore-wotlk/blob/b9d3432764285b39b7ec51b4515452d00ea27393/data/sql/base/db_world/creature_template.sql).
- Seis referências vêm de [All The Things](https://github.com/ATTWoWAddon/AllTheThings/tree/fd67a467b2cb1b4010f36cffa90d2ca9f6e2ae86/.contrib/.db/standard). Valley Of The Four Winds registra Chen Stormstout (56133), Stormwind City registra Genn Greymane (119338), Krokuun registra Alleria (125443) e Turalyon (120953), Allied Races registra Grommash (142275) e Dragon Soul registra Deathwing (56173).

As duas bases são comunitárias. As raridades, paletas e tabelas de encontro seguem o balanceamento do projeto.

## Progressão de XP

A curva interpola os requisitos de cada nível em `progression.killsByLevel`. A partir do nível 60, os primeiros 9.900 abates que concedem XP a cada dia UTC dão o valor integral. Nos 800 seguintes, a fração diminui linearmente até 5% no abate 10.700. O piso vale até a virada UTC. O bônus de 35% do Templo se aplica após a redução, antes do arredondamento. Combate e ganhos offline usam a mesma regra. Ouro, capturas e pontos do passe seguem independentes da redução.

## Protocolo

Consulte `GET /api/catalog`. Faça cadastro ou login com email e password em `POST /api/register` ou `POST /api/login`. Envie o JWT em `Authorization: Bearer <token>`. No WebSocket `/ws`, envie `{"type":"auth","token":"..."}` antes dos comandos. Use o nome do comando em `type` ou em `POST /api/<comando>`.

| Comando | Campos |
| --- | --- |
| state | Estado completo, também disponível por GET |
| tick | Equipe ativa e progresso desde a última liquidação. Recarregue state se revision ou o nível mudar |
| map | zone, índice do mapa |
| team | ids em ordem, da frente para a retaguarda |
| auto | potion e orb a partir de zero, threshold em 0, 25, 50 ou 70 e minRarity opcional de 0 a 5 para reservar orbes. Astrais ignoram esse mínimo |
| supply | kind em potions ou orbs, tier a partir de zero, quantity de 1 a 1000 e key UUID |
| lock | id, version, locked booleano |
| release | id e version, libertação definitiva |
| sacrifice | ids dos dez heróis |
| economy | [Mercado, passe, VIP, carteira e saques](ECONOMY.md) |

## Migração da Fase 4

Faça backup antes de atualizar. A abertura do SQLite arquiva as tabelas antigas de personagens, equipamentos, profissões, zonas, instâncias e anúncios com o prefixo `legacy_`. Contas existentes iniciam a nova caçada no nível 1, com um recruta. Os personagens antigos permanecem no arquivo. Carteiras, passe, VIP, pagamentos, lotes de ouro e custódias financeiras continuam ativos. O servidor cancela os anúncios de equipamentos e devolve lances em transação imediata. Verifique com `npm run reconcile`.

## Balanceamento

Execute `npm run simulate` para reproduzir o [relatório da Fase 7](BALANCE_REPORT.md). A semente 42731 controla 30 grupos de dez contas durante 30 dias, com 210 F2P, 60 VIP com passe e 30 Whales. As contas começam com uma escolha P2 e usam até cinco heróis. Cada grupo troca heróis com custos e comissões do servidor. O mercado simulado usa créditos virtuais e não chama provedores financeiros.

A revisão usa 0,09% de P5 e 3,91% de P4. A pureza é sorteada por duas tabelas, uma para P1–P2 e outra para P3–P5. A segunda favorece pureza alta para manter o Templo acessível. Os parâmetros não alteram atributos de heróis existentes. Para medir o impacto da liberação, todos os perfis simulados usam 3,50. A [execução anterior](reports/phase7-original.md) fornece a referência para a comparação.

A referência inicial de calibração fica em [phase7-base.json](scripts/phase7-base.json). A primeira etapa avalia 100 mil rolagens por rodada antes de executar os 300 jogadores nos parâmetros candidatos. Até 15 rodadas, com variação limitada a 20% por parâmetro e por rodada. O processo valida a genética, as zonas, o combate, as metas de tempo, os saldos e a escassez. Só após aprovação grava [dados diários e histórico](reports/phase7.json), relatório e parâmetros em `shared/data/balance-config.json`. Reinicie o servidor e refaça o build para aplicar os parâmetros a processos já ativos.

A razão de ouro considera todas as queimas entre D15 e D30. A margem de caça desconta os dois tipos de consumível. O teste de desnível ignora apenas a barreira de entrada no mapa em um ensaio separado. Os dados de escassez não são uma previsão de preço em reais. O [relatório da Fase 5](reports/phase5.md) permanece como referência histórica para equipes de seis.

Use `npm run simulate:quality` para amostrar 100 mil indivíduos e conferir as notas e purezas. O [relatório da Fase 4](reports/phase4-balance.md) documenta as metas anteriores.

## Pagamentos em produção

Configure as variáveis de ambiente no processo do servidor ou no gerenciador de segredos da hospedagem. O projeto não carrega arquivos `.env` automaticamente. Use um banco de produção separado e defina `NODE_ENV=production`, `DEMO=0`, `PUBLIC_URL`, `DB_PATH` e `JWT_SECRET`. Nunca exponha chaves no cliente, no JSON de balanceamento ou no Git.

| Provedor | Variáveis no servidor | Webhook POST |
| --- | --- | --- |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | `/api/stripe/webhook` |
| Pix Mercado Pago | `MP_TOKEN`, `MP_WEBHOOK_SECRET` | `/api/pix/mp/webhook` |
| Pix Asaas | `ASAAS_KEY`, `ASAAS_WEBHOOK_TOKEN`, `ASAAS_CUSTOMER_<id do usuário>` | `/api/pix/asaas/webhook` |

Os saques Pix exigem revisão e pagamento manual. O E2E usa o banco de demonstração e a recarga local. A homologação externa continua pendente. Use `GET /api/admin` com o token de um administrador para consultar emissão, queima, volume e rake.

## Validação

Execute `npm run typecheck`, `npm test` e `npm run build`. Os testes usam SQLite em memória, um arquivo temporário para verificar WAL e um servidor local em porta aleatória para verificar HTTP e WebSocket.

### Distribuição de capturas por mapa

As metas globais em `captureTargets` são 55% de Comuns, 30% de Incomuns, 12% de Raros, 2,95% de Épicos, 0,035% de Lendários e 0,015% de Míticos. Os pesos de `spawnTable` regulam encontros por mapa. A distribuição final depende do tempo em cada zona, dos orbes e da estratégia de captura. Épicos entram no nível 50, Lendários no 68 e Míticos no 76. A força mínima de inimigos selvagens é definida por faixa em `zoneScaling.minDanger` e não altera os atributos dos heróis capturados.

Em `reports/phase7.json`, os vetores `counts.bins`, `counts.p5`, `counts.astral` e `counts.both` usam o índice `raridade * 1001 + notaEmCentésimos`. O vetor `counts.zones` usa `zona * 6 + raridade`. Todos incluem capturas posteriormente liberadas. Um P5 Astral pertence aos dois subconjuntos e aparece uma única vez no total.

### Estudo de 90 dias

Execute `npm run simulate:90` para gerar o [painel de 90 dias](reports/phase7-90.html) e os [dados das três sementes](reports/phase7-90.json). O comando usa a configuração atual sem recalibrar o jogo e mantém o relatório de 30 dias separado. Cada semente (42731, 940019 e 20260317) simula 30 grupos independentes com sete contas gratuitas, duas VIP e uma de alto gasto. Os saldos persistem durante os 90 dias. A primeira semente repete o estudo de 30 dias e serve de controle de regressão.

A simulação mede o estoque de ouro nas carteiras. Emissão inclui baús. Poções, orbes, treino, Templo e taxas retiram ouro. Transferências entre contas se anulam. Os preços de negociação são fixos, portanto o estudo mede pressão monetária e não prevê variações de preços. O modelo mantém a população e as rotinas de jogo constantes. O perfil de alto gasto também tem VIP e mais horas ativas.

Em cada mundo, o topo de 1% corresponde às três maiores carteiras e o de 10% às 30 maiores. O índice de Gini usa os saldos de todas as 300 contas do mundo, incluindo zeros. Os indicadores consolidados do painel são médias entre mundos. As capturas são somadas antes de liberações e sacrifícios. Os P5 Astrais fazem parte dos dois subconjuntos.

### Endgame e hipótese de adesão à Égide

Os cinco mapas a partir do nível 76 permitem Lendários e Míticos. O peso total de Lendários supera o de Míticos em cada um deles. Os pesos de Lendários de 68 a 75 também foram reduzidos para compensar as novas áreas. As taxas de P5 e Astral permanecem iguais.

No cenário da simulação, quatro em cada cinco grupos tentam renovar a Égide nas visitas online após seu vencimento, desde que disponham do saldo e de dez duplicatas elegíveis. A adesão é uma hipótese. O painel compara os resultados com o cenário de 38.000 por ativação salvo em `reports/fixed-ward-baseline.json`, com as mesmas sementes, mapas e adesão. Use `npm run simulate -- --fixed` para reproduzir o controle de 30 dias com a configuração atual sem recalibração.

O custo de cada ativação é 12.000 de ouro mais 8% da parcela do ouro bruto de abates do dia UTC anterior que ultrapassa 2.200.000. O adicional é arredondado para baixo e o total é limitado a 102.000. A mesma fórmula vale para todos os perfis. O servidor registra os ganhos na data de cada abate, inclusive offline. Saldo, vendas e transferências ficam de fora. Sem histórico do dia anterior, a conta paga o mínimo. O altar mostra o cálculo e exige nova confirmação se o preço mudar. O gasto da Égide já integra o total do Templo.

### Manutenção de expedição e adesão à Égide

A curva de ouro de abates preserva os níveis 1 a 10 e 60 a 80. A redução cresce gradualmente até 16% no nível 25, vale até o nível 48 e recua até o nível 60. O valor de cada abate é arredondado para ouro inteiro.

No nível 80, a manutenção só incide sobre o ouro de abates que excede simultaneamente 7 milhões acumulados nesse nível e 2,2 milhões no dia UTC. A taxa marginal é de 14% e sobe para 21% na parcela que também exceder 500 milhões acumulados. Por exemplo, com a isenção inicial já usada e sem cruzar de faixa, 3,5 milhões brutos no dia geram 182 mil ou 273 mil de manutenção. A regra independe de VIP, Égide e saldo guardado. Vendas, baús e transferências ficam fora do cálculo. Não há cobrança retroativa sobre ouro já creditado.

O servidor usa o horário de cada abate online ou offline, preserva a base bruta da cotação da Égide e registra a retirada em `expedition_upkeep` na mesma transação da recompensa. O HUD de combate detalha as isenções. O resumo offline apresenta o líquido e discrimina o desconto.

Execute `npm run simulate:90 -- --sensitivity` para reproduzir os 90 dias nas adesões de 30%, 50%, 70% e 80% e gerar `reports/phase7-sensitivity.json`. A execução também atualiza a referência de 80% em `reports/phase7-90.json` e seu painel HTML. Cada mundo tem 30 grupos independentes de dez contas. A ordem de inclusão por bloco de dez grupos é 0, 6, 3, 7, 1, 5, 2, 8, 4, 9. O simulador executa cada combinação distinta de semente, grupo e opção de adesão uma vez, incluindo todas as interações comerciais do grupo. Só os 15 grupos por mundo que mudam de opção exigem duas trajetórias. A meta de emissão dividida pela retirada de ouro é de 1,04 a 1,16 nos dias 61–90. Preços de mercado são fixos no modelo.

### Legado, guildas e expedições

Abra **Legado** no menu. As compras são manuais. O servidor calcula os preços, confere o valor exibido e usa uma chave de operação por comando. As cobranças, os direitos adquiridos e o histórico são gravados juntos em uma transação imediata. O servidor mantém o estado privado da conta em `hunts`, a participação e a fortaleza em `guild_members` e `guilds` e os danos em `encounters` e `expeditions`.

- **Vínculo de Alma.** Cada 10 mil abates na equipe libera a compra de um grau do próprio herói. São dez graus de +0,5% sobre os quatro atributos por grau, sem alterar genes ou nota. A troca de proprietário apaga progresso e bônus. O cancelamento de leilão preserva ambos. O preenchimento automático do Templo ignora vínculos comprados.
- **Prestígio.** A partir do nível 80, cada abate em caça concede 1 XP de prestígio, inclusive offline. Cada avanço consome 20 mil XP e ouro. Os títulos dos marcos 10, 25, 50, 75, 100, 150 e 200 aparecem no mapa.
- **Hero Box.** Oito expansões permanentes de 25 espaços, além de qualquer expansão adquirida na loja por gemas.
- **Montarias.** Sete opções por compra direta ou sorteio de dez fragmentos vinculados à conta. Os pesos iniciais são 35, 25, 17, 11, 7, 4 e 1. Itens da coleção saem do sorteio. O estábulo mostra as probabilidades restantes. Equipe uma e use Explorar para andar 25% mais rápido, sem alterar o ritmo da caça.
- **Guildas.** Fundação por 1 milhão de ouro, adesão aberta até 30 membros. As contribuições são permanentes e retiradas de circulação. Dez níveis de fortaleza conferem +3% de dano na raide por nível. Ao sair o líder, assume quem contribuiu mais entre os membros restantes, com desempate pelo menor ID. A saída do último integrante dissolve a guilda.
- **Chefe mundial e raide de guilda.** Alvos rotativos diários, nível 80, equipe recuperada. A primeira entrada de cada modalidade é gratuita e as demais custam 50 mil, 150 mil, 300 mil e 500 mil. A virada ocorre às 00h UTC. A entrada resolve dez rodadas de ataque dos integrantes vivos. Cada ataque coletivo de um jogador pode gerar um fragmento, com chance de 25% no chefe e 40% na raide. A recompensa depende da participação, sem exigir o golpe final. O servidor soma o dano do mundo ou da guilda, registra vitórias e leva o excedente para a próxima barra de vida. O limite diário acompanha a conta ao trocar de guilda.

Os preços, limites e probabilidades estão em `shared/data/balance-config.json`, na seção `legacy`. Nomes e títulos ficam em `shared/data/azeroth-catalog.json`. Para exercitar as ações use `POST /api/legacy` ou a mensagem WebSocket `legacy` com `key` UUID, `price` em ouro e `order` conforme `server/services/legacy.ts`. A resposta contém `state.legacy` e `community`. As contas existentes começam a acumular os novos contadores a partir da atualização.

### Política do Monte Carlo para o Legado

A simulação de 90 dias com `npm run simulate:90 -- --sensitivity` usa as mesmas sementes e grupos do estudo de manutenção. As chances genéticas e os sorteios de caça são independentes do gerador de fragmentos e montarias. O modelo usa uma visita ao dia para o Legado no nível 80. Entradas gratuitas começam nessa etapa. A hipótese de consumo é esperar acumular 70 milhões de ouro de abates, guardar pelo menos 3 milhões e gastar no máximo 35% do maior saldo observado somado aos gastos opcionais anteriores. Só as decisões dos agentes simulados seguem esse orçamento.

Cada grupo independente simula uma guilda potencial fundada pela conta de alto gasto quando há orçamento. Os membros alternam em ciclos semanais uma doação de 50 mil, avanço de prestígio, até três expansões de Box, fortalecimento do líder, compra direta da primeira montaria disponível para um terço das contas, uma entrada adicional de chefe e uma de raide. A participação em combates coletivos para quando a coleção fica completa. As compras efetivas mudam o saldo das decisões posteriores e o vínculo afeta o combate. O simulador registra dano, entradas e recompensas, sem depender de quem dá o último golpe. Os totais de dano e a classificação compartilhada no jogo não alteram as chances de fragmento.

O painel de 80% detalha as retiradas por sistema. Os quatro cenários em `reports/phase7-sensitivity.json` incluem `mounts` por semente, calculado com repetição auditada do fluxo de recompensas por conta. Os resultados representam carteiras em ouro com preços de comércio fixos. A participação nos novos sistemas e o efeito de longo prazo após completar as coleções ainda precisam de validação com jogadores.

### Oficina de montarias

Em **Legado → Montarias**, equipe uma montaria e abra a **Oficina**. A variante astral e a armadura são desbloqueadas uma vez por montaria e podem ser ocultadas sem custo. O prestígio da montaria tem graus contínuos e quatro títulos com efeitos no mapa. As três opções são cosméticas. Os heróis não mudam de variante nem de nota.

A expedição exige nível 80, equipe disponível e guilda. Cada conta tem uma participação por semana, renovada na segunda-feira às 00h UTC, mesmo que troque de guilda. O dano é coletivo e a participação rende uma moeda cosmética. A Forja rende três moedas por cinco fragmentos e 100 mil de ouro ou por 12 fragmentos e 20 mil de ouro. Os rastros são permanentes e compartilhados por todas as montarias da conta.

O comando `npm run simulate:365` gera `reports/phase7-365.json` com três sementes e adesões de 30%, 50%, 70% e 80% à Égide. Para agregar lotes anuais já calculados, use `npm run simulate:365 -- <diretório-dos-lotes>`. A estratégia simulada prioriza as sete montarias, continua as entradas de chefe e raide e tenta uma compra semanal em rotação, respeitando o orçamento do Legado. Com 24 fragmentos ou mais, a estratégia prioriza a receita de reciclagem no lugar da compra semanal. Essa escolha é opcional no jogo. Cada aparência é adquirida no máximo sete vezes por conta. Depois disso, a compra correspondente passa a ser de prestígio. A simulação mede fluxos de fragmentos e ouro. A troca de moedas por rastros não movimenta ouro e fica fora desse cálculo.


### Janelas de 30 dias e teste de estresse

O comando anual também salva `reports/phase7-365-windows.json`. Para cada mundo, compare a razão de emissão sobre retiradas (`ratio`) com dois cenários contábeis. Em `withoutPermanent`, retire do denominador os gastos com vínculo, prestígio da conta, Box, montarias, armaduras, variantes e guilda. Em `withoutLegacy`, retire também todas as compras recorrentes do Legado. Os demais fluxos são mantidos fixos. Use as janelas finais para avaliar o risco de esgotamento das melhorias. O cálculo não simula alterações de comportamento ou de preços após o limite.
