# Fase 4 · Validação e publicação

## Resultado local

O build de produção foi testado no Chromium em computador e celular, com criação de conta, combate, telas de jogo e retorno offline. O teste foi local, em SQLite temporário. A publicação externa e a homologação do Stripe continuam pendentes.

### Monte Carlo

`npm run simulate` grava [o relatório de simulação](reports/simulation.json). A variante `npm run simulate -- --apply` altera somente `soloHealerDamage` em `shared/data/balance-config.json` se a configuração selecionada cumprir os critérios de validação. Recompile depois de aplicar um ajuste. Não execute o ajuste no processo que atende os jogadores.

A busca compara seis coeficientes com as mesmas sementes para os curadores. Minimiza a distância logarítmica da mediana para a dos DPS, com penalidade por trajetórias incompletas. No ajuste, a mediana dos curadores caiu de 128 para 56 minutos ao trocar 0,65 por 1,05. O coeficiente de grupo continua em 0,65.

A validação usa outras 432 sementes, duas para cada combinação das 27 especializações e oito raças. Todos os perfis passaram pelos chefes até o nível 80. A mediana geral foi de 56 minutos e o percentil 90 foi de 65 minutos.

| Função | Trajetórias | Mediana | Percentil 90 |
| --- | ---: | ---: | ---: |
| DPS | 304 | 56 min | 66 min |
| Tanque | 48 | 53 min | 61 min |
| Cura | 80 | 57 min | 65 min |

A simulação usa o combate e os drops do motor. O jogador simulado começa sem equipamento. A cada minuto escolhe os itens obtidos com maior atributo ofensivo por espaço, desempata pelo total de atributos, prioriza talentos de poder, crítico e vida e tenta o chefe se estiver elegível. Avança automaticamente para a próxima zona. Não compra itens, usa consumíveis nem faz instâncias. O tempo mede os ciclos de jogo, sem atrasos humanos. O limite é de seis horas. Os critérios iniciais de aceitação são pelo menos 98% de conclusão por especialização e razão máxima de 1,20 entre medianas das funções. Essas metas são hipóteses de projeto para revisão após telemetria real.

### Desempenho

`npm run load` executa um ensaio em loopback com SQLite WAL temporário. O cenário padrão abre 50 contas, cinco heróis por conta e um WebSocket por conta. Oito reconexões processam períodos de 48h, quatro em cada plano. A carga envia cinco rodadas de leituras de estado e economia. `LOAD_USERS` aceita de 1 a 500. O teste falha se houver erro de conexão, perda significativa de ticks, erro interno ou ciclo do servidor acima de um segundo.

O [relatório de carga](reports/load.json) registra o resultado desta máquina. Em 250 consultas houve zero erros. Os percentis 95 foram 116 ms nas consultas, 391 ms nas oito reconexões e 1.035 ms entre ticks. O ciclo mais longo do servidor levou 87 ms. É um ensaio curto com cliente e servidor no mesmo processo. A capacidade em produção ainda precisa ser medida no host real com tráfego prolongado e escritas financeiras.

## Publicação recomendada com Cloudflare

Use um host Linux com Node.js 24, disco persistente local e uma única instância gravando o banco SQLite. O mesmo servidor oferece o React compilado, REST e WebSocket. Cloudflare Tunnel no próprio host encaminha o domínio público para `http://127.0.0.1:3000`. A porta da aplicação pode ficar fechada na rede externa. Pages isoladamente serviria apenas os arquivos do cliente. Uma migração para Workers exigiria adaptar o módulo nativo SQLite, a concorrência e os timers.

1. No host, coloque o projeto em `/opt/azeroth-idle`. Use uma conta de implantação com Node disponível no PATH do sistema. Prepare Python 3, make e compilador C++ para o módulo nativo caso necessário. Execute `npm ci --include=dev`, `npm run typecheck`, `npm test` e `npm run build`. O arquivo `npm-shrinkwrap.json` fixa as versões. O início do servidor depende de tsx. No Cloud, o lock foi validado com `npm ci --dry-run` offline em diretório isolado.
2. Disponibilize o código e dependências em modo de leitura ao usuário dinâmico do serviço, incluindo permissão de travessia dos diretórios. Mantenha os segredos fora do projeto. Crie `/etc/azeroth-idle.env` legível somente por root com `PUBLIC_URL` igual à origem HTTPS do jogo e `JWT_SECRET` persistente, aleatório e de pelo menos 32 bytes. Use o [guia da economia](ECONOMY.md) para as chaves de teste. O sistema funciona com recargas desativadas se elas estiverem ausentes.
3. Copie [a unidade de serviço](deploy/azeroth-idle.service) para `/etc/systemd/system/`. O systemd cria `/var/lib/azeroth-idle` persistente com acesso restrito. Valide no host com `systemd-analyze verify /etc/systemd/system/azeroth-idle.service`. O ambiente Cloud bloqueou o acesso a `/run/systemd`, portanto a unidade ainda precisa dessa validação. A inicialização direta com Node e o encerramento por SIGTERM foram verificados.
4. Para uma instalação nova, execute `systemctl daemon-reload` e `systemctl enable --now azeroth-idle`. Em uma atualização, faça backup antes de iniciar a nova versão. Verifique `curl --fail http://127.0.0.1:3000/readyz`.
5. No Cloudflare Zero Trust, crie um túnel nomeado e instale o conector cloudflared no mesmo host usando o comando privado do painel. Cadastre o hostname público apontando para `http://127.0.0.1:3000`. Habilite WebSockets. Exclua `/api/*`, `/ws`, `/healthz`, `/readyz` e o HTML inicial do cache. Restrinja o cache de longo prazo aos arquivos versionados em `/assets/`. Não aplique desafio interativo ao webhook do Stripe.
6. Em modo `CLOUDFLARE_TUNNEL=1`, o servidor escuta somente no loopback IPv4 e aceita o IP encaminhado pelo conector local. Use essa opção apenas com o túnel no próprio host e processos locais confiáveis. O teste local confirmou autenticação, entrega do tick e recusa de origem divergente com Origin HTTPS. Não houve tráfego pela rede Cloudflare.
7. Valide no domínio real o cadastro, o WebSocket seguro, a reconexão e um pagamento em modo de teste antes de liberar a operação financeira. Mantenha o túnel e o Node em execução para disponibilizar o jogo continuamente.

## Operação, segurança e recuperação

- `GET /healthz` indica que o processo responde. `GET /readyz` testa leitura do SQLite. `GET /api/metrics` exige Bearer JWT de um ADMIN confirmado no banco. Acompanhe erros, recusas, falhas de webhook, WebSocket, liquidação, memória e duração dos ticks. Os contadores reiniciam com o processo. Configure alertas externos no host.
- A revisão incluiu origem HTTP e WebSocket, CSP, limites de tamanho, limitação de autenticação por endereço e e-mail, limites de requisições por conta e socket, autorização administrativa, concorrência de compras e idempotência de webhooks. A CSP permite estilos inline para as barras de progresso. O cliente ainda guarda o JWT em armazenamento local. O acesso a dados Pix exige proteção do disco e dos backups. As verificações locais não equivalem a uma auditoria independente.
- Rode as ferramentas de manutenção com acesso ao arquivo correto e `DB_PATH` explícito. Com DynamicUser, o serviço vê `/var/lib/azeroth-idle/game.sqlite`. Para operações manuais use um contexto com as permissões desse diretório. `npm run reconcile` abre o banco em leitura, compara saldos com o histórico, verifica reservas, custódia de itens, pagamentos e saques. Em caso de divergência, preserve uma cópia, investigue os IDs e suspenda movimentações afetadas. O comando não corrige saldos automaticamente.
- `BACKUP_DIR=/caminho/privado npm run backup` usa a API de backup do SQLite com o banco ativo. Cada execução cria uma cópia restrita e verifica integridade e conciliação. Programe cópias periódicas criptografadas fora do host e teste a restauração. Para restaurar, pare o serviço, preserve a base atual e os arquivos WAL/SHM, coloque uma cópia validada em diretório limpo com permissões adequadas e execute a conciliação antes de reabrir. Reconcilie transferências externas posteriores ao backup para evitar repetições.
- `npm run homologate` aceita exclusivamente Stripe de teste. Confere até 25 pedidos pagos recentes com as sessões do provedor, seus eventos e a conciliação local. O código de saída 2 indica configuração ausente. Sem pedido de teste confirmado, o comando também não aprova a homologação. Não houve cobrança real. Os saques Pix continuam manuais.
