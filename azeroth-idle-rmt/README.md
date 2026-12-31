# Azeroth Idle
## Renderização 2D

Consulte [o guia de execução e substituição](VISUAL.md) e [o inventário dos PNGs](PIXEL_ASSETS.md). O cliente usa as folhas prontas em `client/public/pixel`. O pipeline de produção é opcional para jogar.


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

Ao entrar pela primeira vez, a conta recebe um Recruta de Ventobravo protegido, P1 com nota 3.50. O nível é compartilhado pela equipe. Em **Box**, ative de um a seis heróis, defina a frente e proteja exemplares contra venda, libertação e sacrifício. O catálogo reúne 44 personagens com sprites enviados e 48 unidades regionais. Consulte **Mapas** para ver os encontros de cada zona. Jaina Proudmoore aparece em Dalaran e Illidan Tempesfúria no Templo Negro.

A cada segundo o inimigo ataca o primeiro sobrevivente. A equipe contra-ataca e ganha ouro e XP por abate. Com todos derrotados, a equipe recua por 15 segundos. Em **Mapas**, escolha outra região ao alcançar o teto local. A lista de cada mapa mostra todas as espécies disponíveis nele.

Em **Alquimia**, compre suprimentos e escolha os tipos em uso. A auto-poção respeita uma recarga comum de três ticks. A alma pode aparecer após o abate e consome um orbe por tentativa, inclusive se escapar. O Orbe Mestre garante a captura da alma manifestada. Encontros astrais têm chance base de 1/16.384 e teto de 1/8.192. Se a Box estiver cheia, o servidor conserva o orbe. As compras do mercado são entregues mesmo acima da capacidade.

A nota combina Despertar (35%), Pureza (25%), Sangue (30%) e Índole (10%). A partir de 9.80 exige P5, pureza de pelo menos 96%, soma de IVs a partir de 116 e índole soberana. O Templo consome dez reservas desbloqueadas com nota mínima 7.00 e 15.500 de ouro por quatro horas de XP +35%. O efeito acumula duração até 12 horas. No nível 80, o altar fecha para evitar sacrifícios sem benefício.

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

Execute `npm run simulate` para reproduzir o [estudo de 30 dias](BALANCE_REPORT.md) de 210 F2P, 60 VIP e 30 Whales. O comando compara a mesma população com e sem o Templo e grava o relatório e [os dados](reports/phase5.json). Verifica as metas de tempo da Fase 4, a conclusão dos 300 jogadores com Templo, a vantagem média do ritual em cada perfil e a emissão por gasto de 1,03 a 1,18 de D15 a D30. A simulação usa até quatro processos e pode levar alguns minutos. Os preços do jogo permanecem em `shared/data/balance-config.json`.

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
