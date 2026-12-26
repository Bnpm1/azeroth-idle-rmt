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

## Como jogar

Escolha nome, facção, raça, classe e especialização. **Iniciar aventura** abre o cadastro. Para recuperar uma Warband, use **Entrar**. O navegador guarda o token JWT e tenta reconectar o WebSocket se a conexão cair. **Sair da conta** remove o token local.

O combate começa automaticamente e cada herói progride de forma independente. O painel da Warband alterna o herói em foco. Em **Mapas**, as zonas bloqueadas indicam os chefes e adversários de cada região. Ao atingir o teto de nível local, use **Desafiar chefe** em **Combate**. Para entrar em uma masmorra ou raide, escolha os membros da equipe em **Instâncias**.

A Warband permite criar até cinco heróis. O grupo aceita um tanque, um curador e três DPS. O servidor resolve os desafios de uma vez e o cliente reproduz a vida do chefe por segundo. A repetição VIP consome até três chaves por instância a cada dia UTC e para na primeira derrota. O modo gratuito mantém uma chave.

Em **Inventário**, selecione um espaço vazio para filtrar a mochila ou um item para examinar suas propriedades e ações. Os 12 espaços de equipamento e a montaria são individuais. A mochila é compartilhada. Ative Encantamento em **Profissões** para melhorar ou destruir itens. Os pontos gastos em **Talentos** são permanentes.

O resumo offline mostra o tempo aplicado pelo servidor, ouro, itens, abates, níveis, XP inicial e final e variações nos materiais. As recompensas já estão gravadas quando a janela aparece. A interface usa os nomes do catálogo e ilustrações originais, com seis cenários reutilizados conforme o bioma e chefes de criação própria.

## Mercado, passe e carteira

Negocie itens BoE em **Mercado**, resgate recompensas em **Passe** e renove a assinatura em **VIP**. Em **Carteira**, consulte recargas, extrato, créditos reservados e solicitações de saque. O [guia da economia](ECONOMY.md) documenta configuração do Stripe, revisão manual de Pix, taxas, REST e WebSocket.

## Protocolo

Consulte `GET /api/catalog` para obter o catálogo. Índices de classes, especializações, raças, talentos, profissões, zonas e instâncias começam em zero. IDs de heróis e itens vêm do banco. Use JSON em `POST /api/<comando>`. Após o registro ou login, envie `Authorization: Bearer <token>`.

| Comando | Campos do corpo |
| --- | --- |
| register, login | email, password (8 caracteres ou mais, até 72 bytes) |
| create | name, race, class, spec |
| state | after opcional, ID do último item da página anterior |
| map | hero, zone |
| boss | hero |
| instance | instance, team (lista de IDs distintos) |
| talent | hero, node |
| profession | hero, job |
| equip, unequip, disenchant | hero, item, version |
| enchant | hero, item, version, protect opcional |

Também há `GET /api/state?after=0`. O estado inclui até 100 itens por página, progresso de zonas e instâncias. Cada resposta de jogo traz os heróis, a carteira, o resultado da ação e o progresso processado naquela chamada. Consulte o estado após receber drops. Uma versão obsoleta retorna HTTP 409.

Em WebSocket, conecte em `/ws` e envie `{"type":"auth","token":"..."}` ou use register/login. Para os demais comandos, envie os mesmos campos REST com o nome do comando em `type`. O exemplo cria um herói de proteção.

```json
{"type":"create","name":"Ari","race":0,"class":0,"spec":2}
```

As respostas incluem `equipped`, `day`, `vip` e `revision`. O campo `revision.command` sinaliza ações em outras abas. `revision.lastItem` permite buscar novos itens pelo cursor. Os heróis incluem `nextXp` e `enemyMax`. Quando há segundos processados, `progress.changes` contém as variações por herói e `progress.cap` informa o teto em segundos.

O evento `tick` é enviado a cada segundo. Conexões simultâneas da conta compartilham o mesmo relógio. Erros chegam como evento `error` com status e mensagem.

## Regras da primeira fase

- Cada conta reúne até cinco heróis. Cada um luta na própria zona. Instâncias aceitam até um tanque, um curador e três DPS. Uma entrada consome a chave diária daquela instância para a conta, inclusive em derrota. A renovação ocorre à meia-noite UTC.
- A zona limita o nível. Ao atingir o teto local, desafie o chefe para liberar as próximas opções. Chefes e instâncias são resolvidos imediatamente em rodadas simuladas de um segundo. A derrota por enrage ocorre após a última rodada permitida. A rota até 80 foi testada com um conjunto forte pré-equipado. A simulação da Fase 4 cobre adicionalmente drops naturais.
- Cada herói tem uma profissão ativa. Mineração e herborismo abastecem ferraria e alquimia. A alquimia aplica cura e bônus temporário automaticamente. Encantamento permite desencantar itens da bolsa, produzir pergaminhos com pó e gastar pó e ouro em melhorias. A proteção evita a perda de nível em falha. O custo é cobrado em toda tentativa.
- Loot de instância é BoP. Equipar itens BoE, inclusive montarias cosméticas (slot -1), cria vínculo permanente à conta. Desequipe o item anterior antes de substituir. O contador de garantia de lendários BoE usa abates de mundo por herói.
- O servidor consome segundos inteiros desde o último registro, preserva frações e descarta o excedente do teto. O VIP é verificado no momento do processamento. A simulação offline usa o mesmo combate do modo conectado e roda de forma síncrona. A capacidade para reconexões simultâneas ainda não foi medida.
- A carteira guarda ouro, gemas, créditos e as reservas de ouro e créditos.

## Calibração e QA

Na raiz, rode `npm run simulate` com o servidor parado. A seed em `shared/data/balance-config.json` controla as 300 trajetórias de 30 dias. O script começa pela configuração em disco, executa até 15 rodadas e grava os coeficientes somente se todas as metas forem atingidas. A execução substitui [BALANCE_REPORT.md](BALANCE_REPORT.md), inclusive quando a configuração já passa na primeira rodada. Em caso de falha, o comando termina com código diferente de zero. Recompile e reinicie após o ajuste.

O simulador verifica se reparos, encantamentos e profissões representam, cada um, de 25% a 40% da queima no mês e nos dias 15–30. A comparação usa a [referência anterior à redistribuição](reports/burn-before.json). O autoajuste preserva os preços de +1 a +3 e as taxas de leilão. As tentativas a partir de +4, o custo de fabricar uma poção e a parcela variável de reparo podem mudar.

Depois do nível 60, vença ao menos uma instância, mantenha uma peça +3 ou superior equipada e alcance GearScore de sete vezes o nível. A experiência por abate diminui após 8.500 abates por dia UTC. A cada 100 abates, o custo de reparo acumula uma parcela do ouro da faixa. A tela do passe mostra o total a pagar. Os lendários BoE usam tentativas espaçadas por `progression.legendEvery` abates de nível 60 ou superior. A proteção aumenta a probabilidade e garante a recompensa no limite de tentativas.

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
