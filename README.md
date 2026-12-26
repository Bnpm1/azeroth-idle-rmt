# Azeroth Idle

Use o Node.js 22 com o módulo nativo de SQLite compilado para essa versão. Execute `npm run dev` para iniciar a API na porta 3000 e o cliente React via Vite. O cliente encaminha `/api` e `/ws` para a API. Execute `npm run build` e depois `npm start` para servir o cliente compilado em `dist/` e a API na porta 3000.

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

## Validação

Execute `npm run typecheck`, `npm test` e `npm run build`. Os testes usam SQLite em memória, um arquivo temporário para verificar WAL e um servidor local em porta aleatória para verificar HTTP e WebSocket.
