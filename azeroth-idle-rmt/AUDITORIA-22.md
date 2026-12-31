# Auditoria visual e de experiência · Ciclo de 22 quadros

**Nota de direção de arte e experiência — 7,8/10.** O melhor resultado está nas silhuetas de encerramento. O problema mais visível é a passagem entre os dois estilos de desenho. Uma mudança brusca no tamanho da cabeça ou na direção da arma denuncia a troca de folha em menos de um segundo.

## Escopo e evidência

Revisei os 20 quadros anteriores de cada um dos 44 personagens em pranchas nas escalas de 112 e 56 px, depois comparei as 88 poses novas. Os desenhos novos foram produzidos com geração de imagem a partir das referências fornecidas, separados por transparência, dimensionados por personagem e convertidos às paletas do respectivo atlas. Cada herói recebeu duas poses-chave. As sequências usam quadros anteriores na preparação e recuperação. Os 880 desenhos anteriores permanecem intactos.

O Guia numera de 1 a 22. Repouso ocupa 1–4, preparação 5–12, contato 13, retorno 14–16, reação 17–20, vitória 21 e derrota 22. A reprodução em câmera lenta facilita a inspeção das transições. Movimento reduzido permite inspeção manual.

A planilha gerada por `python3 scripts/anatomy.py ../anatomia.csv` mede 968 silhuetas, incluindo armas, mantos e efeitos pintados. As faixas verticais 0–39, 40–77 e 78–111 são aproximações espaciais. A diferença de contorno compara com o quadro anterior, exceto no começo de cada sequência, quando a referência é o primeiro repouso. O centro X é a média dos pixels opacos. Essas medidas localizam mudanças e descontinuidades. A avaliação de anatomia é visual.

## Parecer por pilar

| Pilar | Nota | Diagnóstico |
|---|---:|---|
| Renderização | 8,7 | A malha de 112 px, a escala 1/2 e a ancoragem dos finais em Y 103 são previsíveis. A redução perde detalhes de 1 px em lâminas e rostos. Faltam medições prolongadas em aparelhos físicos. |
| Direção de arte | 7,9 | As silhuetas de Vashj, Malfurion e Illidan são distintas. A densidade de detalhe varia entre as poses antigas e as novas. |
| Anatomia e movimento | 6,9 | Os encerramentos são identificáveis mesmo sem texto. Os ataques de parte do elenco ainda dependem muito da arma ou da magia. A transição do apoio em pé para o joelho é abrupta. |
| Combate e efeitos | 7,8 | A antecipação e os cortes de vida ajudam a ler chefes. O gesto de vitória dura 255 ms e o desenho principal aparece por cerca de 163 ms, pouco para os aliados da última fileira. |
| Interface e mobile | 7,7 | Entrada temática, navegação consistente e Guia funcional. Os painéis econômicos continuam densos. Em 320 px, o herói disputa espaço com os controles e a faixa da zona. |

A nota geral é a média simples dos cinco pilares. É um parecer de revisão interna. A equipe ainda precisa observar jogadores novos e verificar aparelhos físicos antes de considerar o produto homologado.

## Auditoria da interface

| Tela | Ponto de atrito | Mudança recomendada |
|---|---|---|
| Entrada | O cenário e o chefe competem com cinco miniaturas e o formulário. | Dar mais contraste ao herói central e mostrar a legenda da seleção antes da moldura de acesso. |
| Guia | A navegação por quadros é precisa, mas o modo estreito deixa pouco espaço para a imagem. | Oferecer inspeção em tela cheia com o controle de quadros abaixo do desenho. |
| Combate | Seis números, duas reservas e a barra inferior disputam atenção. | Destacar DPS, saldo líquido e autonomia. Manter os demais indicadores sob expansão. |
| Mercado | Mesmo com a primeira oferta visível cedo, duas fileiras de abas e a busca têm peso visual parecido. | Fazer a moeda ativa acompanhar o preço. Enfatizar a compra imediata e reduzir a ênfase do lance mínimo. |
| Box | Retratos escuros e pequenos deixam a cor da raridade mais legível que a identidade. | Ampliar a área útil do retrato e clarear a borda do rosto selecionado. |
| Templo | O círculo ritual é claro, mas o acesso à busca fica baixo quando faltam reservas. | Exibir a ação junto do contador de elegíveis. |
| Mapas | A viagem compete com a prévia animada. | Mostrar risco da zona e custo estimado antes da viagem. |
| Alquimia | Listas repetem texto de preço e quantidade. | Dar prioridade ao item equipado e ao tempo de uso previsto. |
| Carteira | A cronologia é clara, mas disponível e retido merecem distinção mais forte. | Separar visualmente crédito livre e custódia, incluindo prazo de liberação. |
| VIP e Passe | O benefício e o prêmio disputam espaço com estatísticas e navegação. | Mostrar primeiro o benefício ativo ou o próximo prêmio resgatável. |

## Os três maiores gargalos

1. **Apoio e impulso.** Priorizar Whitemane, Renault, Edwin, Alleria e Turalyon. O contorno inferior de Whitemane muda zero pixels na preparação, contato e retorno. Em Renault a soma das alterações nessa faixa é de apenas seis pixels. Revisar quadril, perna de apoio e tecido, conferindo a ação sem partículas.
2. **Continuidade dos finais.** Desenhar uma passagem específica entre a reação e a queda e outra de elevação para a vitória. Começar por Uther, Varian, Anduin, Jaina e Yogg-Saron. Conservar comprimento dos membros, penteado, eixo do rosto e empunhadura. A nova silhueta deve ser identificável em 56 px.
3. **Leitura em telas estreitas.** Reservar espaço para ver a nova pose sem sobreposição do aviso de captura, reduzir a competição visual entre controles e validar os fluxos em iPhone e Android físicos. Qualquer prolongamento da celebração deve manter o relógio do servidor.

## Revisão individual

As recomendações abaixo descrevem o que permanece visível após a integração. Os números de quadro seguem o Guia.

| Personagem | Achado e direção de correção |
|---|---|
| Hogger | A ombreira mantém o peso à direita. No 13 a mão avançada se perde contra o peito. Afastar o cotovelo do flanco. |
| Edwin VanCleef | O braço avança nos 10–13, mas as botas quase não mudam. Flexionar o joelho da frente e girar a bacia. |
| Garona | A adaga fina perde conexão com a mão nos 12–14 em 56 px. Engrossar a guarda e abrir a passada. |
| Rexxar | A largura dos ombros sustenta a força. O machado no 13 precisa de separação entre punho e pelo. |
| Chen Malte do Trovão | O gesto cruza o casaco nos 11–13. O punho precisa de luz de recorte sobre o tecido escuro. |
| Gazlowe | O tamanho das botas identifica o goblin. Nos 12–14 os pontos de luz dividem a leitura da ferramenta. |
| Sally Whitemane | O contorno dos 34 px inferiores fica idêntico nos 5–16. Introduzir flexão de joelho e arrasto da barra ao erguer o braço. |
| Renault Mograine | O tabardo quase não acompanha a expansão dos braços nos 10–14. Deslocar a dobra central junto da cintura. |
| Lady Liadrin | A cabeça encaixa entre as ombreiras. A diagonal do golpe no 13 precisa de uma faixa clara entre antebraço e couraça. |
| Darion Mograine | As lâminas são claras no repouso. A aproximação nos 10–13 pede oclusão mais definida entre espada próxima e distante. |
| Genn Greymane | A camisa branca separa o tronco, mas domina a mão nos 11–14. Reforçar o punho e projetar o ombro. |
| Muradin Barbabronze | O corpo compacto lê bem. Na extensão do 13 a barba ocupa o espaço do braço. Afastar o punho da massa central. |
| Varok Saurfang | O gesto direito nos 12–14 é curto para o porte do orc. Aumentar a torção do tórax antes do contato. |
| Lady Vashj | A espiral da cauda dá apoio. Nos 10–14 os braços finos competem com o cabelo. Separar os planos por valor. |
| Kael'thas Andassol | A barra da túnica sobe na preparação e retorna no 16. Fazer a manga atrasar um quadro para evitar subida em bloco. |
| Cairne Casco Sangrento | Chifres e arma formam uma boa silhueta. A arma baixa cruza o apoio no retorno. Diferenciar casco e lâmina. |
| Vol'jin | A crista vermelha orienta a cabeça. Os antebraços se confundem com o tórax azul nos 11–13. |
| Maiev Cantonegro | O elmo domina o rosto. Abrir um intervalo entre a arma circular e o manto nos 12–14. |
| Anub'arak | A carapaça clara preserva volume. No 13, separar a ponta das patas frontais da sombra do abdome. |
| Akama | O pano alaranjado ajuda a leitura. O braço do golpe parece curto nos 12–13. Evidenciar o cotovelo externo. |
| Alleria Correventos | A linha do arco e o antebraço se sobrepõem na soltura. Dar mais tensão ao ombro traseiro antes do 13. |
| Turalyon | O brilho dourado une luva e peitoral no 13. Reservar dois tons de sombra sob a axila. |
| Grommash Grito Infernal | O tronco verde mantém massa. A mão luminosa nos 11–14 precisa de uma borda escura junto ao quadril. |
| Thrall | A elevação e o impacto do martelo são claros. A vitória tem braço mais longo e cintura mais fina que o repouso. Unificar a proporção. |
| Varian Wrynn | A espada cria boa diagonal entre 8 e 12. No 21 o rosto muda de escala e o cabelo perde destaque. |
| Anduin Wrynn | A capa ajuda a indicar a direção. O 21 repete o gesto de Varian. Uma saudação de espada junto ao peito diferenciaria os dois. |
| Sylvanas Correventos | A puxada do arco é legível. O capuz e o ombro próximo se unem no 22. Separar as duas bordas violetas. |
| Uther o Arauto da Luz | A extremidade inferior varia 22 px no ciclo original e inclui a arma. As pernas ficam parcialmente ocultas. A transição para o paladino em pé pede uma aterrissagem. |
| Tyrande Murmuréolo | O crescente destaca a mão. Entre 11 e 13 o tronco quase não acompanha a invocação. Inclinar a cintura na direção do feitiço. |
| Jaina Proudmoore | O cajado e o cabelo indicam o vetor do ataque. A postura ajoelhada funciona, mas a cabeça muda de proporção na vitória. |
| Khadgar | O repouso é pequeno. A vitória foi limitada a 84 px de altura. Os olhos e o punho do cajado continuam difíceis de ler a meia escala. |
| Malfurion Tempesfúria | A galhada preserva a identidade. No 21, o punho erguido encosta nos chifres. Separar o punho da ponta do galho. |
| Arthas (O Lich Rei) | A lâmina sobe e desce com clareza. No 22 ela sustenta o corpo. Falta uma pose de passagem do joelho até o chão. |
| Kel'Thuzad | A suspensão é coerente nos 5–16. Na derrota, o manto muda abruptamente de volume. Acrescentar o fechamento lateral. |
| Ragnaros | O vórtice comunica movimento. O punho no 13 se mistura às chamas. Concentrar o amarelo na face que recebe a luz. |
| Archimonde | Os dois braços têm volume, mas a cabeça some no peito no 22. Abrir um intervalo sob o queixo. |
| Kil'jaeden | As ombreiras vermelhas delimitam o corpo. As asas da vitória ganham envergadura de uma vez. Preparar a abertura. |
| Illidan Tempesfúria | O arco verde permanece legível. As asas fecham junto com o tronco no 22. Atrasar o fechamento para transmitir inércia. |
| Gul'dan | O cajado e os crânios dão altura. A cabeça baixa se confunde com os adornos na derrota. Reduzir o contraste dos crânios. |
| Medivh | A luz violeta orienta a mão, mas o manto escuro esconde o braço. Destacar a dobra do cotovelo nos 12–14. |
| Asa da Morte (Deathwing) | A asa próxima domina a silhueta. O tórax incandescente precisa de maior contraste sobre fundos frios. Vitória limitada a 82 px. |
| Alexstrasza | O brilho une joelho e coxa na derrota. Escurecer a face inferior da placa e manter a canela iluminada. |
| Yogg-Saron | A boca é o ponto focal. A nova vitória ergue o corpo a 81 px e revela tentáculos. Falta antecipar a abertura da mandíbula. |
| Ysera | O manto se abre bem no disparo. O bastão da pose final aparece sem preparação, o que enfraquece a continuidade. |

## Validação da entrega

- Typecheck, build e 150 testes passaram. Verificação de arte contra 8df8826 confirmou os 146 arquivos protegidos.
- A regressão de interface passou em Chromium nas janelas de 320 × 568, 390 × 844, 667 × 375, 844 × 390 e 1366 × 768. O quadro 13 coincidiu com a referência anterior nas cinco janelas.
- Após o ajuste de tamanho das folhas, o ensaio adicional no Guia em Chromium com movimento reduzido observou 176 combinações de arquivo e coluna efetivamente desenhadas pelo Canvas. A verificação cobre 44 personagens, duas poses e duas paletas. Ela verifica a seleção da imagem e não a qualidade artística.
- Os novos arquivos ficam em `client/public/finales/{id}.png` e `client/public/finales/{id}-astral.png`. Cada PNG RGBA ou indexado com transparência mede 224 × 112 px, com vitória à esquerda e derrota à direita. A linha inferior visível é Y 103. A produção das imagens não integra o build. O repositório já contém as folhas finais.
- As capturas de interface usam tamanhos emulados. Não houve medição térmica, de bateria ou de estabilidade por 24 horas nesta revisão. A nota não representa certificação de acessibilidade, licenciamento ou publicação.
