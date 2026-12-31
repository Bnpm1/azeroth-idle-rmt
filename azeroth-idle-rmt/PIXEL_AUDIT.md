# Azeroth Idle · revisão das quatro fases

## Revisão dos menus após a auditoria sênior

A implementação mantém os 23 mapas, os sprites e as regras do jogo. O relatório de capturas agora associa cada destaque ao ID individual na Box. O campo adicional não altera a geração de heróis, o preço de venda nem o saldo.

| Área | Entrega verificada |
|---|---|
| Entrada e navegação | Composição compacta, quatro grupos no desktop, quatro atalhos e menu Mais no celular. Escape retorna o foco ao acionador do Guia. |
| Combate | Arena dimensionada pela altura e largura, indicadores de amostra em preparação, suprimentos ao lado da arena em notebook, preparação escalonada e sons com três volumes. |
| Mapas, Box e Guia | Contagem regional, filtro de acesso por nível, raridades, prévia do encontro selecionado e atalho da captura para sua ficha. A consulta do mapa não inicia viagem. |
| Alquimia e Templo | Lotes de até 1.000 unidades conforme o saldo, revisão do custo, contador de reservas e alerta para sacrifício de unidades especiais. |
| Mercado e Carteira | Filtros recolhíveis, prévia da comissão e líquido estimado no lance inicial, extrato por moeda e revisão do saque. |
| Passe e VIP | Trilha de cinco níveis por página, atalho para a faixa atual, confirmações e tabela comparativa de benefícios. |
| Administração | Volume da fila de saques e revisão da decisão com número do pedido. |

### Medições da demonstração

- Em 1366 × 768, o botão de reposição terminou em 595 px e a barra de experiência começou em 737 px. Na auditoria anterior, o botão terminava em 1.007 px.
- Em 390 × 844, o botão terminou em 733 px e a barra começou em 758 px. A página do Passe passou de 4.881 para 1.310 px nessa mesma largura.
- Em 320 × 568, a ação principal da entrada terminou em 490 px. Os rendimentos aparecem acima da arena. Ainda é preciso rolar para reabastecer.
- Passaram 74 testes Vitest, a verificação de tipos e a compilação. A verificação adicional de layout percorreu nove abas em seis dimensões no Chromium emulado. Para reproduzir, inicie a demonstração local com banco em memória após o build e execute `python tests/menu-layout.py` com Chromium e Playwright Python. A variável PORT deve corresponder à porta do servidor.
- A revisão não inclui homologação de pagamentos reais, dispositivos físicos, consumo de bateria ou ensaio contínuo de oito horas. Não foram criadas novas poses ou artes individuais para as 48 espécies sem fonte fornecida.

## Histórico da avaliação anterior à revisão dos menus

Esta avaliação editorial usa a experiência de jogo no navegador, os recursos presentes e a inspeção do código. As notas são estimativas de qualidade visual, sem pesquisa de satisfação.

| Pilar | Nota | Evidências e limites |
|---|---:|---|
| Renderização | 9,0/10 | O build prepara 88 retratos WebP de recorte verificado e 470.006 bytes no total. HUD e arena compartilham tempos de impacto. O cache descarta o cenário anterior. A abertura usa cobertura inteira e recorte. Falta medir consumo prolongado em dispositivos físicos. |
| Direção de arte | 8,2/10 | Abertura com brasão, portal rúnico e 15 personagens em cinco composições. O guia usa os 44 retratos fornecidos e detalhes ambientais sobre os 23 mapas. As 48 espécies sem fontes próprias e o recruta mantêm a aparência anterior. |
| Combate e efeitos | 8,3/10 | Efeitos de preparação com origem personalizada para 16 heróis. Trajetórias, flashes, antecipação, sinais de captura e som opcional. Ações de equipe continuam agregadas. Ainda faltam poses ilustradas de ataque específicas de cada personagem. |
| Interface | 9,1/10 | Guia acessível antes do login, progresso da coleção local, equipe compacta no celular e confirmação visual de libertação. Filtros genéticos, comparação, revisão do altar, custos de reposição, destaques offline e busca por zona. Há controles nativos e o texto responsivo depende do navegador. |

**Média de 8,7/10**, arredondada a uma casa decimal. A próxima etapa artística de maior retorno é receber desenhos individuais para as primeiras regiões e poses adicionais dos originais.

## Verificações

- O manifesto SHA-256 verifica os 146 arquivos históricos. A comparação com o início da rodada também cobre os 238 PNGs da apresentação e os dois arquivos de dados compartilhados.
- A verificação TypeScript, os 73 testes em dez arquivos e o build de produção passaram. Há regressões para o relógio de exibição, os filtros, os custos de reposição e a cobertura de tela.
- No Chromium sem janela, as nove abas foram percorridas a 1366, 1024, 768, 390 e 320 pixels CSS. As cinco composições iniciais foram conferidas em tamanhos diferentes.
- Uma sessão em memória com seis integrantes e Box de 500 confirmou a virtualização, busca, comparação e retorno à arena. O ensaio do Templo usou reservas criadas só na base de teste, com nota suficiente. Foram exercitados seleção, cancelamento, revisão e confirmação. Os 23 mapas foram visitados na prévia do atlas.
- O contador observou 294 desenhos do cenário em cinco segundos em um ensaio no modo Completo. Mede chamadas no Canvas de uma máquina virtual. Não mede apresentação física de quadros, bateria ou estabilidade por oito horas.

## Limites da rodada

Não foram criados sprites substitutos, modificadas tabelas de encontros ou alterados valores de jogo. Os detalhes arquitetônicos são sobreposições feitas em Canvas. A estimativa líquida exclui comércio e considera o custo equivalente dos insumos usados. Nesta rodada, o servidor e a simulação permaneceram intactos. Os retratos grandes são derivados para visualização. As poses de morte e as versões astrais continuam usando as folhas de animação existentes. A 320 × 740, é preciso rolar para ver o rodapé da entrada.

[Guia técnico](VISUAL.md) · [Inventário dos PNGs](PIXEL_ASSETS.md) · [Artes da entrada](art-source/ENTRADA.md)
