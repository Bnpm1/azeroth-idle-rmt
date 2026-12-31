# Economia e operação financeira

## Mercado

Em **Mercado → Anunciar**, escolha um herói desbloqueado da reserva, o lance inicial, a moeda e, opcionalmente, o valor de compra imediata. Use o mesmo preço para lance e compra se quiser venda direta. Cada conta pode manter 30 anúncios de 24 horas. O vendedor pode cancelar até o primeiro lance.

O servidor bloqueia o herói na Box enquanto o anúncio está ativo. A reserva de créditos é registrada em `wallets.escrow` e a de ouro em `heldGold`. Um lance maior devolve a reserva anterior na mesma transação. A compra imediata ou o vencimento com lance transfere o herói e paga o vendedor, descontando 15% de ouro (8% VIP) ou 12% de RMT, arredondados para cima na menor unidade. A receita líquida RMT permanece em custódia por 24 horas. O filtro de preço depende da raridade, moeda ou lote. O vencimento sem lance libera o herói. A liquidação roda a cada segundo e ao consultar a economia, inclusive depois de reiniciar o servidor.

## Passe e VIP

Temporadas de 30 dias usam intervalos UTC contados desde o início do tempo Unix. Cada abate de mundo vale um ponto. Cada um dos 50 níveis exige mais 100 pontos. O servidor distribui os abates offline conforme o instante simulado. O passe premium custa 200 gemas e libera as recompensas da temporada atual em uma trilha separada. Resgate as recompensas antes da virada.

O VIP é pré-pago. Por 300 gemas, a conta ganha 30 dias contados a partir de agora ou do vencimento atual, o que ocorrer depois. O limite offline passa de 6 para 24 horas. A renovação é manual. Preços, prazos, recompensas e taxas ficam em `shared/data/balance-config.json`. Recompile o cliente após alterar o arquivo.

## Stripe Checkout

Defina as variáveis no ambiente do processo do servidor. Nunca coloque segredos nas variáveis públicas do Vite.

| Variável | Finalidade |
| --- | --- |
| `STRIPE_SECRET_KEY` | Chave secreta da conta Stripe. Comece com uma chave de teste |
| `STRIPE_WEBHOOK_SECRET` | Segredo de assinatura específico do endpoint |
| `PUBLIC_URL` | Origem HTTPS pública da aplicação. Em testes também aceita HTTP em localhost |
| `JWT_SECRET` | Segredo persistente para autenticação. Obrigatório em produção |
| `DB_PATH` | Caminho para SQLite em armazenamento persistente |

Registre `POST /api/stripe/webhook` no Stripe para `checkout.session.completed`, `checkout.session.async_payment_succeeded` e `checkout.session.expired`. O proxy precisa preservar o corpo HTTP e o cabeçalho `Stripe-Signature`. O checkout é hospedado pelo Stripe, em BRL. A tela de retorno consulta o pedido e não autoriza saldo.

O pedido é criado antes da chamada de rede. A sessão externa usa o UUID do pedido como chave de idempotência. Em caso de interrupção, retome o mesmo pedido na carteira. Uma criação sem resposta só pode ser repetida por 23 horas. Após esse período, reconcilie o pedido com o provedor. A assinatura é verificada no corpo bruto com tolerância de 300 segundos. O crédito exige pedido, sessão, ambiente, moeda, valor e referência correspondentes, além do estado pago. O evento e o identificador de pagamento possuem restrições de unicidade.

Sem configuração, a recarga permanece indisponível. Os testes locais usam respostas HTTP controladas e eventos assinados com segredo de teste. Não houve cobrança real. Antes de operar com dinheiro, valide a conta, as regras do provedor para RMT, a conciliação, os controles antifraude e as exigências aplicáveis. Reembolsos e contestações exigem tratamento operacional separado.

## Saques Pix

Em **Carteira → Saque**, o usuário informa os créditos e a chave. O padrão é R$ 1,00 por crédito, de 5 a 1.000 créditos, com taxa de 5%. A reserva é imediata. A transferência bancária é manual.

1. Um operador com papel `ADMIN` no banco acessa **Carteira → Revisão** e assume um pedido de outra conta. O cadastro público sempre gera `USER`.
2. O operador confere identidade, origem dos fundos, destinatário e eventual pagamento prévio. Registra o ID do saque na conciliação bancária.
3. Depois da transferência no banco, o mesmo operador registra a referência bancária única. Em caso de interrupção, confira o extrato bancário antes de qualquer nova tentativa.
4. Recuse apenas pedidos sem pagamento. A recusa devolve a reserva. O sistema não envia Pix nem valida a referência externamente.

As chaves Pix ficam armazenadas no SQLite e são acessíveis à própria conta e à fila administrativa. Restrinja acesso ao arquivo, proteja os backups e use armazenamento criptografado. A reserva é contábil interna, sem custódia externa.

## Contrato

Use o JWT da conta em `GET /api/economy` e `POST /api/economy`. No WebSocket autenticado, acrescente `"type":"economy"` ao mesmo objeto. A resposta de WebSocket contém `result`. O GET equivale a `{"action":"view"}` e retorna ofertas, saldos, passe, VIP, pedidos, saques e extrato. A fila de terceiros exige ADMIN.

Cada mutação exige `key` com um UUID novo. Reutilize o mesmo UUID e os mesmos dados ao repetir uma requisição incerta. A associação é por conta. As ações de leitura e retomada usam o próprio estado do servidor. O campo `version` vem do objeto consultado. Uma versão antiga ou operação incompatível retorna HTTP 409.

| action | Campos além de key |
| --- | --- |
| list | item (ID do herói), version do herói, price, currency (gold ou credits), buyout opcional |
| bid | id e version da oferta, amount |
| buy, cancel | id e version da oferta |
| premium | season |
| claim | season, tier a partir de zero, premium booleano |
| vip | version do VIP |
| checkout | pack a partir de zero |
| resume | id UUID do pedido, sem key |
| withdraw | amount, pix (destino), method (pix ou transfer) |
| lot | lot (10000, 50000 ou 100000), price |
| elite | season |
| view | filters opcional com rarity, p, band, nature, minTotal, minIV, minScore e shiny. Índices a partir de zero, exceto p de 1 a 5 |
| shop | product igual a bag |
| use | resource igual a chest |
| redeem | code |
| review | id, version, decision (processing, paid ou rejected), proof obrigatório para paid |

Toda mutação financeira local roda em transação imediata, com verificação de versão e gravação em `transaction_logs`. A chamada externa ao Stripe ocorre entre duas transações curtas. Os testes incluem corrida entre conexões WAL independentes, reenvio de comandos, falha de auditoria, verificação de assinatura e reservas simultâneas de saque e leilão.

## Unidades e integridade

A API e o SQLite preservam os saldos antigos em centésimos de crédito. A vista `rmt_wallets` expõe `available_balance` e `escrow_balance`. Um crédito contém 100 unidades e vale `centsPerCredit` centavos de real. O escrow soma lances, solicitações de saque e vendas em quarentena. Cada lote bloqueia ouro até a entrega ou devolução. Confira a cadeia SHA-256 e as reservas com `npm run reconcile`. Faça backup antes de migrar. O primeiro carregamento encadeia também o histórico anterior e não comprova a integridade de lançamentos anteriores à migração.

## Passe e automação

O Elite custa 500 gemas com desconto do Premium já pago e soma 15 níveis. As metas de abates são contabilizadas por dia e por semana UTC a partir da época Unix. Mascote e montaria são cosméticos. VIP concede mais tempo offline, desconto no leilão de ouro e bônus de encontro astral. O ranking fica em `GET /api/ranking`.
