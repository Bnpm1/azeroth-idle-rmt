# Fase 5 · Progressão e economia em 30 dias

**300 de 300 jogadores alcançaram o nível 80 com o Templo.** Sem o ritual, 279 alcançaram o mesmo nível no mês. O tempo médio observado até o nível máximo caiu de 26,13 para 23,35 dias. O ganho médio observado foi de **2,78 dias**.

## Efeito da redução gradual

Comparamos a [rodada anterior com corte imediato](reports/phase5-step.json) à redução linear, ambas com Templo, mesma semente, preços e agendas. A última coluna mostra a diferença entre as médias sem arredondamento prévio. O tempo de 1 a 60 permanece igual porque a redução começa no nível 60.

| Perfil | 60–80 com corte (dias) | 60–80 gradual (dias) | Horas poupadas |
|---|---|---|---|
| F2P | 15,15 | 14,52 | 15,16 |
| VIP | 13,13 | 12,86 | 6,46 |
| Whale | 12,56 | 12,10 | 11,08 |

Com a nova curva, 300 contas usaram o Templo antes do limite, num total de 18.101 rituais. Os preços de suprimentos e a taxa de 15.500 de ouro permaneceram iguais nas duas execuções atuais.

## Metas de progressão

| Indicador | Referência | Resultado | Avaliação |
|---|---|---|---|
| 1–10 · minutos ativos | 35,00 a 60,00 | 41,42 | Atingida |
| 60–80 · dias, geral | 12,00 a 18,00 | 13,94 | Atingida |
| Nível 80 até D30 | 300 | 300 | Atingida |
| F2P 1–60 · dias | 10,00 a 14,00 | 10,76 | Atingida |
| F2P 60–80 · dias | 12,00 a 18,00 | 14,52 | Atingida |
| F2P · emissão/gasto D15–30 | 1,030 a 1,180 | 1,120 | Atingida |
| F2P · tempo médio poupado com Templo | > 0 d | 2,58 d | Atingida |
| VIP 1–60 · dias | 6,00 a 8,00 | 6,82 | Atingida |
| VIP 60–80 · dias | 12,00 a 18,00 | 12,86 | Atingida |
| VIP · emissão/gasto D15–30 | 1,030 a 1,180 | 1,133 | Atingida |
| VIP · tempo médio poupado com Templo | > 0 d | 2,91 d | Atingida |
| Whale 60–80 · dias | 12,00 a 18,00 | 12,10 | Atingida |
| Whale · emissão/gasto D15–30 | 1,030 a 1,180 | 1,039 | Atingida |
| Whale · tempo médio poupado com Templo | > 0 d | 3,88 d | Atingida |

As [metas da Fase 4](reports/phase4-balance.md) se aplicam às médias, com conclusão individual até o dia 30. A referência de 1–60 abrange F2P e VIP. Mantivemos também a faixa econômica de 1,03 a 1,18 por perfil. A comparação de tempo poupado é um teste adicional da Fase 5.

## Com e sem o Templo

| Templo | Perfil | Nv. 80 | 1–10 min | 1–60 dias | 60–80 dias | 1–80 dias | P90 1–80 dias |
|---|---|---|---|---|---|---|---|
| Com | F2P | 210/210 | 41,33 | 10,76 | 14,52 | 25,27 | 26,77 |
| Com | VIP | 60/60 | 42,31 | 6,82 | 12,86 | 19,68 | 20,11 |
| Com | Whale | 30/30 | 40,27 | 5,12 | 12,10 | 17,22 | 18,34 |
| Sem | F2P | 189/210 | 41,33 | 11,74 | 16,12 | 27,86 | 29,45 |
| Sem | VIP | 60/60 | 42,31 | 7,46 | 15,13 | 22,59 | 23,20 |
| Sem | Whale | 30/30 | 40,27 | 6,39 | 14,71 | 21,10 | 22,12 |

O relógio inclui as ausências. Para trajetórias incompletas, o tempo observado termina no dia 30. A coluna de conclusão indica quem realmente chegou. Essa convenção limita a economia de tempo observada quando o controle ainda estava progredindo. O P90 é o percentil 90 do tempo observado.

| Perfil | Usuários | Dia médio do 1º ritual | Nível médio do 1º ritual | Rituais por jogador | Ouro por jogador | XP adicional / XP ganho | Dias poupados | Chegaram antes |
|---|---|---|---|---|---|---|---|---|
| F2P | 210 | 0,59 | 20,2 | 65,2 | 1.011.264 | 8,96% | 2,58 | 197 |
| VIP | 60 | 0,56 | 20,8 | 39,0 | 603.725 | 13,36% | 2,91 | 60 |
| Whale | 30 | 0,29 | 19,1 | 68,8 | 1.065.883 | 19,81% | 3,88 | 30 |

Os pares usam o mesmo perfil, agenda e sementes. O controle não paga a taxa e pode manter os heróis elegíveis até a próxima limpeza da Box. A diferença de tempo inclui os efeitos dessas decisões e as mudanças de equipe e rota. A parcela de XP adicional mede apenas o acréscimo direto nos abates beneficiados, já com arredondamento. O bônus de 35% dura quatro horas de relógio por ritual. A ativação só ocorre durante visitas. Ao sair, o jogador pode acumular até 12 horas para cobrir o primeiro segundo de combate creditado. Por exemplo, em 11 horas de ausência, o servidor credita as últimas seis ao F2P. Um bônus isolado de quatro horas expiraria antes do primeiro abate.

## Curva aplicada pelo servidor

| Nível atual | Abates equivalentes sem bônus | XP até o próximo nível |
|---|---|---|
| 1 | 40 | 400 |
| 9 | 320 | 8.320 |
| 15 | 2.600 | 98.800 |
| 25 | 5.000 | 290.000 |
| 45 | 6.800 | 666.400 |
| 59 | 8.050 | 1.014.300 |
| 65 | 8.400 | 1.159.200 |
| 79 | 9.100 | 1.510.600 |

Entre os pontos da tabela, o servidor interpola linearmente os abates equivalentes e multiplica pelo XP base do nível (8 + 2 × nível). A partir do nível 60, os primeiros 9.900 abates que rendem XP por dia UTC pagam o valor integral. Nos 800 seguintes, a fração da XP base cai linearmente até 5,00% e permanece nesse piso pelo restante do dia. O contador reinicia à meia-noite UTC e segue a hora de cada abate offline. A regra é igual para todos os perfis. O Templo multiplica o ganho após a redução e antes do arredondamento.

### XP por abate a partir do nível 60

| Abate do dia | Fração da base | XP sem Templo | XP com Templo |
|---|---|---|---|
| 9.900 | 100,00% | 128 | 173 |
| 9.901 | 99,88% | 128 | 173 |
| 10.100 | 76,25% | 98 | 132 |
| 10.300 | 52,50% | 67 | 91 |
| 10.500 | 28,75% | 37 | 50 |
| 10.700 | 5,00% | 6 | 9 |

A tabela usa o nível 60 como exemplo. O arredondamento para XP inteira pode dar o mesmo ganho em abates consecutivos. Em relação ao corte imediato, completar a transição acrescenta o equivalente a 379,53 abates de XP integral, antes de bônus e arredondamento, mantendo o nível fixo.

A redução limita a vantagem de jogar 24 horas seguidas. Os abates no teto da zona continuam gerando ouro e oportunidades de captura sem consumir a franquia de XP. O ritual fica indisponível ao atingir o nível 80. Os coeficientes de dano, vida, captura e preços foram preservados.

## Ouro por jogador

| Perfil | Emitido | Poções | Orbes | Templo | Lotes líquidos | Saldo D30 | Razão mensal | Razão D15–30 |
|---|---|---|---|---|---|---|---|---|
| F2P | 36.139.916 | 19.371.741 | 5.258.597 | 1.011.264 | -42.857 | 10.455.456 | 1,409 | 1,120 |
| VIP | 63.018.173 | 38.519.843 | 6.281.455 | 603.725 | 0 | 17.613.150 | 1,388 | 1,133 |
| Whale | 65.848.448 | 41.821.613 | 12.663.729 | 1.065.883 | 300.000 | 10.597.222 | 1,185 | 1,039 |

A população gerou 13.345.926.152, gastou 9.775.574.748 e reteve 3.570.351.404 de ouro. A razão entre emissão e gasto de D15 a D30 foi 1,111. As 900 transferências de lotes conservam o ouro total. O Templo respondeu por 2,87% dos gastos. As razões usam somas sem arredondamento.

| Perfil | Abates | Recuos | Poções usadas | Orbes usados | Capturas | Nota ≥ 7 | Almas sem espaço | Tempo sem poção |
|---|---|---|---|---|---|---|---|---|
| F2P | 608.858 | 3.877 | 385.157 | 68.584 | 32.074 | 786 | 17.597 | 8,56% |
| VIP | 960.977 | 8.237 | 672.440 | 75.316 | 33.597 | 827 | 68.232 | 8,26% |
| Whale | 956.321 | 8.466 | 670.539 | 121.312 | 91.424 | 2.236 | 0 | 8,45% |

As quantidades são médias por jogador. O tempo sem poção conta segundos de combate sem estoque dividido pelo tempo processado, incluindo repouso. Em média houve 2,46 segundos de combate por abate, incluindo ataques de tentativas perdidas. A meta histórica de 3 a 6 segundos se referia ao tempo para matar em encontros amostrados. Esta rodada calibra XP e preserva o combate.

## Fluxo diário com Templo

| Dia | Gerado | Poções | Orbes | Templo | Líquido | Rituais | Capturas | XP adicional |
|---|---|---|---|---|---|---|---|---|
| 1 | 325.202.560 | 20.949.209 | 11.983.702 | 5.797.000 | 286.472.649 | 374 | 379.622 | 47.911.849 |
| 2 | 426.702.088 | 42.110.458 | 16.832.464 | 14.275.500 | 353.483.666 | 921 | 427.415 | 120.520.778 |
| 3 | 414.309.937 | 64.401.728 | 16.774.752 | 14.151.500 | 318.981.957 | 913 | 405.852 | 109.830.009 |
| 4 | 392.164.361 | 84.467.127 | 22.967.102 | 14.120.500 | 270.609.632 | 911 | 393.358 | 106.775.084 |
| 5 | 370.023.949 | 106.199.009 | 31.577.640 | 13.454.000 | 218.793.300 | 868 | 378.544 | 95.347.160 |
| 6 | 361.759.928 | 131.557.121 | 36.745.004 | 13.252.500 | 180.205.303 | 855 | 364.589 | 82.015.289 |
| 7 | 369.152.736 | 145.236.194 | 47.089.216 | 13.082.000 | 163.745.326 | 844 | 363.068 | 76.191.335 |
| 8 | 391.390.385 | 164.495.584 | 60.435.834 | 13.051.000 | 153.407.967 | 842 | 366.293 | 70.984.760 |
| 9 | 404.793.192 | 171.411.218 | 65.225.218 | 12.849.500 | 155.307.256 | 829 | 366.670 | 68.802.339 |
| 10 | 412.667.820 | 178.288.504 | 66.278.114 | 12.787.500 | 155.313.702 | 825 | 359.966 | 69.725.250 |
| 11 | 428.684.771 | 204.359.040 | 66.247.176 | 12.322.500 | 145.756.055 | 795 | 353.965 | 64.026.150 |
| 12 | 444.882.373 | 230.489.964 | 66.349.112 | 12.307.000 | 135.736.297 | 794 | 349.991 | 59.454.296 |
| 13 | 460.218.591 | 246.788.668 | 67.636.100 | 12.167.500 | 133.626.323 | 785 | 349.163 | 58.024.916 |
| 14 | 483.512.028 | 267.785.288 | 69.744.716 | 12.477.500 | 133.504.524 | 805 | 363.222 | 63.248.720 |
| 15 | 482.340.810 | 282.706.392 | 72.192.840 | 12.896.000 | 114.545.578 | 832 | 394.929 | 72.060.469 |
| 16 | 463.905.446 | 284.701.828 | 74.339.258 | 12.043.500 | 92.820.860 | 777 | 412.684 | 64.340.306 |
| 17 | 453.731.724 | 294.544.940 | 75.355.764 | 10.462.500 | 73.368.520 | 675 | 402.391 | 58.724.342 |
| 18 | 464.543.806 | 320.296.680 | 75.823.316 | 9.842.500 | 58.581.310 | 635 | 390.443 | 53.703.504 |
| 19 | 479.152.972 | 349.436.858 | 75.255.508 | 9.145.000 | 45.315.606 | 590 | 384.772 | 44.570.050 |
| 20 | 489.736.410 | 361.480.414 | 75.461.856 | 8.819.500 | 43.974.640 | 569 | 385.989 | 41.155.654 |
| 21 | 482.990.423 | 366.523.314 | 76.230.256 | 8.106.500 | 32.130.353 | 523 | 388.001 | 35.746.944 |
| 22 | 476.469.329 | 368.382.960 | 76.314.824 | 7.595.000 | 24.176.545 | 490 | 388.011 | 33.390.841 |
| 23 | 476.717.990 | 368.411.520 | 76.522.898 | 7.533.000 | 24.250.572 | 486 | 389.672 | 34.109.945 |
| 24 | 479.474.241 | 368.411.520 | 76.830.768 | 7.068.000 | 27.163.953 | 456 | 390.616 | 31.299.995 |
| 25 | 481.402.158 | 368.411.520 | 76.970.574 | 5.890.000 | 30.130.064 | 380 | 391.206 | 25.779.279 |
| 26 | 482.579.715 | 368.411.520 | 76.764.130 | 3.363.500 | 34.040.565 | 217 | 390.048 | 14.935.507 |
| 27 | 484.155.828 | 368.411.520 | 76.682.640 | 1.224.500 | 37.837.168 | 79 | 390.279 | 5.020.840 |
| 28 | 485.747.872 | 368.411.520 | 76.694.494 | 341.000 | 40.300.858 | 22 | 390.570 | 1.575.826 |
| 29 | 487.442.153 | 368.411.520 | 76.826.720 | 124.000 | 42.079.913 | 8 | 390.671 | 645.000 |
| 30 | 490.070.556 | 368.411.520 | 76.952.594 | 15.500 | 44.690.942 | 1 | 392.091 | 51.388 |

## Método e limites

- **npm run simulate** reproduz as duas rodadas com Node 22. A [configuração](scripts/phase5-scenario.json) usa semente 42731, 30 grupos de sete F2P, dois VIP e um Whale. Os [dados](reports/phase5.json) trazem os marcos individuais, a curva e os fluxos por dia e perfil. Os [dados anteriores](reports/phase5-prices.json) permitem consultar a rodada de preços.
- Cada jogador começa com o recruta, sem ouro, com os estoques iniciais. O motor executa cada segundo creditado, com sorteios separados para encontros e capturas. F2P e VIP entram duas vezes por dia por uma hora, com 90 minutos na primeira sessão. Limite por ausência de 6h no F2P e 24h no VIP. O Whale tem VIP, joga continuamente e tenta comprar um lote diário de 10.000 de ouro de um F2P em rodízio, com orçamento inicial de 30.000 unidades de crédito.
- A cada 15 minutos online e antes de sair, a conta completa o estoque conforme o saldo, primeiro poções e depois orbes, visando 950 e 180 unidades por hora. Auto-poção a 70% com o maior tier da faixa. Orbes comuns até o nível 19, grandes até 49, ultra a partir de 50 e mestre para Whales a partir de 76.
- A equipe prioriza ataque, velocidade e vida. O jogador libera excedentes, mantém até 30 heróis quando possível e preserva recruta, equipe e astrais. O ritual usa dez reservas com nota mínima 7.00 quando houver saldo e a duração atual for insuficiente. A viagem ocorre na visita seguinte ao teto local, fora do repouso. A rota usa os índices 0, 2, 4, 6, 7, 8, 10, 11, 12, 15.
- A simulação pressupõe gestão frequente da Box. Não inclui mercado de heróis, resgates do passe, eventos ou telemetria real. Acompanhe o uso do Templo, os abandonos após a redução diária de XP e as perdas por Box cheia em produção.
