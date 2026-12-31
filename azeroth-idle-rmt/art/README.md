# Arte de combate

## Revisão de volumes e perspectiva

As novas pranchas foram geradas com assistência de IA a partir das referências enviadas. Cada personagem tem uma sequência própria de 20 poses. A importação removeu o fundo, recortou as poses e converteu as cores para os índices existentes. O desenho de cada quadro está em `cels/<sprite>/NN.xpm`. A tabela `astral.pal` altera a cor e conserva o contorno.

**Combate revisado (44)** — Malfurion Tempesfúria, Arthas, Illidan, Varian Wrynn, Hogger, Edwin VanCleef, Garona, Rexxar, Chen Malte do Trovão, Gazlowe, Sally Whitemane, Renault Mograine, Lady Liadrin, Darion Mograine, Genn Greymane, Muradin Barbabronze, Varok Saurfang, Lady Vashj, Kael'thas Andassol, Cairne Casco Sangrento, Vol'jin, Maiev Cantonegro, Anub'arak, Akama, Alleria Correventos, Turalyon, Grommash Grito Infernal, Thrall, Anduin Wrynn, Sylvanas Correventos, Uther o Arauto da Luz, Tyrande Murmuréolo, Jaina Proudmoore, Khadgar, Kel'Thuzad, Ragnaros, Archimonde, Kil'jaeden, Gul'dan, Medivh, Asa da Morte (Deathwing), Alexstrasza, Yogg-Saron, Ysera.

A tabela `sockets` em `client/render/presence.ts` acompanha o ponto de emissão de cada personagem nos quadros 00–15. As coordenadas pares partem do canto superior esquerdo de uma célula de 112 × 112. O rastro termina na posição atual da arma. O projétil conserva a origem do instante da soltura, mesmo durante a recuperação.

### Integração dos 24 desenhos

Cada diretório contém as matrizes indexadas 00 a 23. As cores normais ficam no próprio XPM e as astrais em `astral.pal`. As novas poses foram produzidas com assistência de IA a partir das referências de cada personagem e convertidas para a paleta dele.

| Imagem | Tamanho | Quadros na ordem de leitura |
| --- | --- | --- |
| `art/combat/{normal,astral}/<id>-<sprite>.png` | 448 × 560 | 00 a 19 |
| `client/public/passage/<id>[-astral].png` | 448 × 112 | 11, 12, 20 (elevação), 22 (queda) |
| `client/public/finales/<id>[-astral].png` | 224 × 112 | 21 (vitória), 23 (derrota) |

O último pixel da base dos encerramentos fica em y = 103. O atlas atual de Arthas olha à direita como os demais. A arte clássica mantém a inversão original. Ao revisar uma arma, confira os pontos de efeito em `client/render/presence.ts` e a correspondência com os pixels nos testes de renderização.

Cada PNG do atlas principal mede 448 × 560. São quatro colunas e cinco linhas de 112 × 112, lidas da esquerda para a direita. Os índices 00–03 são repouso, 04–15 são ataque com contato no 12 e 16–19 são reação. Preserve a linha dos pés, a margem transparente, os nomes dos arquivos e os mesmos contornos nas duas paletas.

O build lê os PNGs e empacota os pixels em WebP sem perdas. A arte dos retratos e a animação alternativa continuam em fluxos separados. Execute `npm test` para conferir o empacotamento e a continuidade dos contornos entre paletas.

## Histórico das versões anteriores

Os registros a seguir descrevem o processo anterior à revisão de volumes.

### Jaina

O quadro 00 reproduz o estudo de repouso em `studies/jaina.xpm`. Os demais arquivos em `cels/jaina` são quadros completos. Cada caractere na matriz representa um pixel. A animação reutiliza áreas da pintura inicial e recompõe trechos do desenho em posições diferentes. As alterações de mão, manga, capa, olhos e magia foram pintadas diretamente na grade. A variante astral usa os mesmos índices com a tabela `astral.pal`.

## Arthas

Os 20 quadros completos de `cels/lich_rei` reutilizam trechos de pintura como as grevas, o elmo e as placas da armadura. A lâmina tem desenhos diferentes para a guarda, a subida, o golpe e a recuperação. A paleta astral troca aço escuro e gelo por prata e ouro.

## Illidan

Os 20 quadros em `cels/illidan` combinam trechos de pintura indexada. As asas têm posições de guarda, abertura e recolhimento. Partes do par de asas e das armas usam cópias espelhadas. A investida muda o apoio das pernas e cruza as lâminas no quadro 12. A paleta astral traz branco e ouro.

## Sylvanas

Os 20 quadros em `cels/sylvanas` usam pintura indexada. A guarda, a puxada da flecha, a mira e a reação reaproveitam trechos do capuz e da armadura. Os braços, a tensão da corda e a capa variam durante o disparo. No quadro 12 a corda volta à posição de repouso. O verde-floresta e o dourado identificam a paleta astral.

## Thrall

Os 20 quadros em `cels/thrall` combinam blocos pintados em pixels indexados. As tranças, grevas e ombreiras reaparecem em várias poses, com cópias espelhadas. O pé avança durante o golpe e o raio atinge o solo no quadro 12. A versão astral troca o azul da armadura por verde-claro e preserva o contorno.

## Varian Wrynn

Os 20 quadros em `cels/varian` retomam a ombreira de leão, o cabelo preso e a espada larga do retrato original. A lâmina aparece em diagonal, erguida e em perspectiva na investida. O passo se abre no contato (12) e a guarda volta no 15. Blocos pintados de rosto e armadura se repetem entre poses, com espelhamento nas pernas e no braço. A paleta astral mantém o aço em tons de carmim.

## Anduin Wrynn

Os 20 quadros em `cels/anduin` combinam blocos pintados em pixels indexados. O rosto, o peitoral e as grevas se repetem entre poses, com espelhamento de peças da armadura. Anduin concentra a Luz com os olhos fechados e estende a mão no quadro 12. A espada baixa muda de inclinação e o manto acompanha o avanço e o recuo. A variante astral usa aço azul e tecido branco.

## Tyrande

Os 20 quadros em `cels/tyrande` usam blocos de pixels indexados. A tiara, o peitoral e a túnica se repetem entre poses. As orelhas e as grevas usam partes espelhadas. Tyrande abre a mão para formar a lua crescente e avança no quadro 12. A paleta normal combina prata e turquesa. A astral usa verde e luz dourada.

## Malfurion

Os 20 quadros em `cels/malfurion` combinam blocos pintados em pixels indexados. A galhada, as penas e as pernas usam partes espelhadas. Malfurion ergue as garras, desloca o peso e invoca raízes no quadro 12. A barba acompanha a mudança de postura. A paleta astral usa tons violeta e azul com magia celeste.

## Lotes com recortes dos originais

As demais sequências indexadas combinam pixels dos retratos recortados com as máscaras já revisadas, redução de paleta e pintura de detalhes, armas ou efeitos na grade. As poses reutilizam áreas do mesmo personagem. Os arquivos XPM guardam os pixels finais, sem depender de uma animação por esqueleto ou de iluminação em tempo de execução.

Hogger, Edwin VanCleef, Garona, Rexxar, Chen Malte do Trovão, Gazlowe, Sally Whitemane, Renault Mograine, Lady Liadrin, Darion Mograine, Genn Greymane, Muradin Barbabronze, Varok Saurfang, Lady Vashj, Kael'thas Andassol, Cairne Casco Sangrento, Vol'jin, Maiev Cantonegro, Anub'arak, Akama, Alleria Correventos, Turalyon, Grommash Grito Infernal, Uther o Arauto da Luz, Khadgar, Kel'Thuzad, Ragnaros, Archimonde, Kil'jaeden, Gul'dan, Medivh, Asa da Morte (Deathwing), Alexstrasza, Yogg-Saron, Ysera.

## Exportação

Para reempacotar após edição, use ImageMagick 7 na raiz do projeto. O comando só troca a paleta e reúne os quadros em ordem.

```bash
set -e
for file_png in art/combat/normal/*.png; do
sheet=$(basename "$file_png" .png)
source_dir=art/cels/${sheet#*-}
tmp=$(mktemp -d)
for file in "$source_dir"/*.xpm; do
  awk -v pal="$source_dir/astral.pal" 'NR==4 {while ((getline color < pal)>0) print "\"" color "\","} NR<4 || NR>32' "$file" > "$tmp/$(basename "$file")"
done
magick montage "$source_dir"/*.xpm -background none -tile 4x5 -geometry 112x112+0+0 -depth 8 PNG32:art/combat/normal/"$sheet".png
magick montage "$tmp"/*.xpm -background none -tile 4x5 -geometry 112x112+0+0 -depth 8 PNG32:art/combat/astral/"$sheet".png
done
```

## Revisão de leitura em combate

Os quadros 04–15 receberam retoques indexados nos 44 personagens. A revisão inclui gestos de conjuração, dobras de tecido, detalhes de armadura e mudanças de silhueta. O movimento ainda reutiliza partes da pintura e dos recortes. Os quadros de repouso e reação permanecem iguais aos da revisão f286f88.

O inimigo acerta em 300 ms, a cura aparece em 410 ms e a equipe acerta em 500 ms. O modo Econômico prioriza 04, 07, 11, 12 e 15. O modo Compacto sustenta o quadro 12 por pelo menos 17% da duração da preparação. O modo Reduzido mantém a pose fixa. Esses tempos controlam somente a apresentação.

## Acabamento dos 24 quadros ativos

O Guia numera a partir de 1. Os quadros 1–11 e 14–20 vêm dos XPM de base e receberam detalhes de material, com motivos individuais acompanhando o deslocamento de cada personagem. Os índices XPM 11 e 12 ficam disponíveis para a carga inicial da folha. As poses definitivas de preparação e contato vêm das colunas 1 e 2 de `client/public/passage`. As colunas 3 e 4 contêm a elevação e a queda. Vitória e derrota ficam em `client/public/finales`. Essas duas folhas adicionais são PNGs de edição direta e não fazem parte da exportação XPM. A revisão de proporções usa medidas escolhidas por pose, reamostragem por vizinho mais próximo, retoques em pixels e apoio na linha 103.

A revisão aproveita as poses assistidas por IA da etapa anterior. As correções localizadas não equivalem a repintar integralmente cada quadro. O teste de paridade protege os índices e as máscaras, mas a continuidade da empunhadura e a rotação do corpo exigem inspeção visual.

## Repintura integral em grade de pixels

Na sequência de Jaina, `10.xpm`, `13.xpm` e `14.xpm` passaram por pintura integral a partir de grades vazias. São os quadros 11, 14 e 15 no Guia. A preparação leva o cristal para trás do ombro, a saída mantém a base aberta e o segundo quadro de retorno recolhe os cotovelos e eleva o cajado. A paleta Astral usa os mesmos índices. As poses centrais do golpe continuam em `client/public/passage`.

### Jaina · repouso, preparo e reação

As grades 00–09 e 15–19 foram substituídas em uma segunda etapa. A pintura em camadas usa novos desenhos de rosto, cabelos, luvas, manto, botas, túnica e cajado da própria Jaina. As posições foram escolhidas quadro a quadro, reutilizando partes entre poses. Cada arquivo XPM contém o desenho completo, sem interpolação ou montagem em tempo de execução. A tabela Astral continua compartilhando o contorno normal. O repouso traz respiração e piscada. Na preparação o cristal cruza a linha dos ombros, e na reação o antebraço se ergue para proteger o rosto.

Os índices 11 e 12 do atlas base permanecem como reserva de carregamento. Para ver os quadros 12 e 13 efetivamente usados no Guia, consulte as duas primeiras colunas de `client/public/passage/77.png`.

### Arthas · O Lich Rei

Em `art/cels/lich_rei`, as grades 00–10 e 13–19 correspondem aos quadros 1–11 e 14–20 do Guia. A pintura manual em grade de 112 × 112 reutiliza partes do próprio Arthas entre poses. A mão livre fecha a empunhadura no preparo, a lâmina passa da diagonal à vertical e a perna traseira se estende na recuperação. As folhas `80-lich_rei.png` normal e Astral compartilham a silhueta. As grades 11–12 de reserva e os quadros em `passage` e `finales` permanecem intactos.

### Illidan · Tempesfúria

As grades 00–10 e 13–19 de `art/cels/illidan` compõem os quadros 1–11 e 14–20 do Guia. A composição manual reutiliza partes do próprio personagem e espelha elementos bilaterais. A flexão dos joelhos acompanha o recolhimento das asas. As lâminas sobem em tempos diferentes e o rosto vira de perfil na recuperação. Os atlas normal e Astral `85-illidan.png` usam as mesmas grades de 112 × 112. Os quadros 12–13 e 21–24 continuam vindo de `passage` e `finales`.

### Sylvanas Correventos

Os arquivos 00–10 e 13–19 de `art/cels/sylvanas` correspondem aos quadros 1–11 e 14–20 do Guia. A composição manual em 112 × 112 reutiliza partes da personagem entre poses e espelha verticalmente os braços do arco. O manto se abre durante a puxada, a corda recua em três etapas e o rosto passa ao perfil na recuperação. Os dois atlas `74-sylvanas.png` mantêm a mesma silhueta. As grades de reserva 11–12 e as sequências em `passage` e `finales` foram preservadas.

### Thrall

As grades 00–10 e 13–19 de `art/cels/thrall` correspondem aos quadros 1–11 e 14–20 do Guia. A composição manual de 112 × 112 reutiliza partes do próprio personagem entre poses e espelha algumas peças de armadura. Na preparação, os joelhos flexionam e o martelo sobe em diagonal. Na recuperação, o rosto vira, a trança acompanha o movimento e a segunda mão apoia o cabo. As folhas `71-thrall.png` normal e Astral usam os mesmos contornos. Os quadros de reserva 11–12 e as folhas em `passage` e `finales` foram preservados.

### Varian Wrynn

As grades 00–10 e 13–19 de `art/cels/varian` correspondem aos quadros 1–11 e 14–20 do Guia. A composição manual de 112 × 112 reutiliza partes de Varian e espelha algumas peças entre poses. A ombreira com cabeça de leão acompanha o braço da espada. A lâmina passa da guarda baixa à vertical e, após o golpe, o rosto vira de perfil e a perna traseira se estende. Os atlas `72-varian.png` normal e Astral compartilham os contornos. As grades de reserva 11–12 e as sequências em `passage` e `finales` permanecem intactas.

### Anduin Wrynn

As grades 00–10 e 13–19 de `art/cels/anduin` correspondem aos quadros 1–11 e 14–20 do Guia. A composição manual de 112 × 112 reutiliza partes do próprio Anduin e espelha algumas peças de armadura. A mão se abre durante a conjuração, a luz cresce sobre a palma e se dissipa com o braço estendido. A perna traseira acompanha o avanço e a ponta do manto se eleva. Os atlas `73-anduin.png` normal e Astral compartilham o contorno. As grades de reserva 11–12 e as folhas de `passage` e `finales` foram preservadas.

### Tyrande Murmuréolo

As grades 00–10 e 13–19 de `art/cels/tyrande` correspondem aos quadros 1–11 e 14–20 do Guia. A composição manual de 112 × 112 reutiliza partes da própria Tyrande e espelha algumas peças entre poses. A palma se abre sob a lua crescente, o cabelo se projeta para trás e a túnica acompanha a flexão do joelho na recuperação. As folhas `76-tyrande.png` normal e Astral compartilham a silhueta. As grades de reserva 11–12 e as sequências de `passage` e `finales` permanecem intactas.

### Malfurion Tempesfúria

As grades 00–10 e 13–19 de `art/cels/malfurion` correspondem aos quadros 1–11 e 14–20 do Guia. A composição manual em 112 × 112 reutiliza partes do próprio Malfurion e espelha elementos bilaterais. As mãos sobem em tempos diferentes e as penas se abrem. Na recuperação, a cabeça vira de perfil e as raízes recuam em três etapas. As duas folhas `79-malfurion.png` compartilham a silhueta. As grades 11–12 de reserva e os quadros em `passage` e `finales` permanecem intactos.

### Khadgar

As grades 00–10 e 13–19 de `art/cels/khadgar` correspondem aos quadros 1–11 e 14–20 do Guia. O desenho em 112 × 112 reaproveita peças do próprio Khadgar, algumas espelhadas. O cajado passa pela horizontal antes de subir, a mão livre se abre e a túnica acompanha a passada. As duas folhas `78-khadgar.png` usam a mesma silhueta. As grades de reserva 11–12 e os quadros de `passage` e `finales` foram preservados.

### Grommash Grito Infernal

Os 18 quadros do roteiro estão nas grades 00–10 e 13–19 de `art/cels/grommash`. A composição manual reutiliza e espelha peças do próprio Grommash. O braço da ombreira levanta o machado, enquanto a braçadeira vermelha identifica o braço livre. Para preservar a arma durante o contato, as grades 11 e 12 também foram redesenhadas. Ao atualizar as folhas `70-grommash.png`, copie as células de 112 × 112 em (336, 224) e (0, 336) para as duas primeiras colunas de `client/public/passage/70.png` e `70-astral.png` na paleta correspondente. Preserve as duas últimas colunas.

### Uther

As grades 00–10 e 13–19 de `art/cels/uther` correspondem aos quadros 1–11 e 14–20 do Guia. Na preparação do ataque, Uther fecha o livro e libera a segunda mão. A face do martelo aparece durante o giro. A composição em 112 × 112 reutiliza peças desenhadas para Uther, algumas espelhadas. As folhas `75-uther.png` normal e Astral preservam as grades de reserva 11–12. Os quadros de contato em `passage` e os desfechos permanecem intactos.

### Revisão parcial dos personagens 13 a 24

Foram editadas as grades 00–10 e 13–19 de cada personagem. A contagem do roteiro registra quadros revisados. Os desenhos conservam partes das poses anteriores, inclusive porções das pernas, vestes e armas. Foram compostas peças de pixels indexados próprias para cada personagem, com reutilização e espelhamento entre poses. Os quadros de reserva 11 e 12, as passagens e os desfechos foram preservados. Ainda há mudanças de proporção nos cortes para as passagens, especialmente em Alleria e Turalyon.

| Folha normal e Astral (448 × 560) | Áreas revistas |
|---|---|
| 68-alleria.png | Orelha, cabelo, couraça, arco vertical e pernas na mira |
| 69-turalyon.png | Rosto, asas das ombreiras, espada e mão dominante |
| 81-kelthuzad.png | Crânio, mandíbula, costelas e falanges |
| 82-ragnaros.png | Elmo, boca, peito e punho incandescente |
| 83-archimonde.png | Chifres, tronco, manopla e dedos |
| 84-kiljaeden.png | Chifres recurvos, gola, espinhos e mão de conjuração |
| 86-guldan.png | Capuz, presas, crânios e mãos |
| 87-medivh.png | Penas dos ombros, capuz, estola e palma |
| 88-asa_da_morte.png | Cristas, maxilar metálico e abertura da boca |
| 89-alexsztrasza.png | Chifres, cabelo, peitoral, pulso e palma |
| 90-yogg_saron.png | Pálpebra, tentáculos e arcadas dentárias |
| 91-ysera.png | Galhadas, rosto, escamas e gesto das mãos |

### Revisão parcial dos personagens 25 a 44

O lote cobre 18 grades de 112 × 112 por personagem, de 00 a 10 e de 13 a 19. As duas folhas de cada um medem 448 × 560. A revisão preserva as poses existentes como base. Os detalhes foram desenhados em camadas de pixels indexados próprias de cada personagem, com montagem por script, reaproveitamento, espelhamento e deslocamentos entre poses. As mãos, os rostos e as placas receberam mais trabalho do que as pernas. As grades completas em `art/cels` são as fontes editáveis. A variante Astral usa os mesmos índices e a paleta local.

| Personagem | Arquivo em cada paleta | Áreas revistas |
|---|---|---|
| Hogger | 38-hogger.png | Focinho, dentes, ombreira e correia |
| Edwin VanCleef | 40-edwin_vancleef.png | Olhos, máscara, gola e punho |
| Garona | 42-garona.png | Orelha, presas, ombro e abdômen |
| Rexxar | 43-rexxar.png | Máscara, pele, peitoral e braço |
| Chen | 46-chen.png | Manchas do rosto, gola, faixas e medalhão |
| Gazlowe | 47-gazlowe.png | Óculos, orelhas, mandíbula e colete |
| Whitemane | 50-whitemane.png | Mitra, véu, pulso e cajado |
| Renault Mograine | 51-r_mograine.png | Barba, tabardo, medalha e punhos |
| Liadrin | 54-liadrin.png | Orelhas, cabelo, placas e cintura |
| Darion Mograine | 55-mograine.png | Elmo, órbitas, caveira e manoplas |
| Greymane | 56-greymane.png | Sobrancelhas, barba, lapelas e mãos |
| Muradin | 57-muradin.png | Elmo, trança, barba e junções dos ombros |
| Saurfang | 59-saurfang.png | Presas, maxilar, deltoide e braçadeiras |
| Vashj | 61-vashj.png | Serpentes, garras, nadadeiras e escamas |
| Kael’thas | 62-kaelthas.png | Cabelo, orelhas, antebraço e palma |
| Cairne | 63-cairne.png | Chifres, focinho, argola e peito |
| Vol’jin | 64-voljin.png | Crista, orelhas, presas e mão |
| Maiev | 65-maiev.png | Viseira, lâminas da armadura e cintura |
| Anub’arak | 66-anubarak.png | Mandíbulas, carapaça e garras |
| Akama | 67-akama.png | Capuz, tentáculos, caveira e fivela |

A contagem de 792 quadros considera os 18 quadros de cada um dos 44 personagens comparados com a revisão 45a1adc. As duas passagens de Grommash são extras. Neste lote, os quadros de contato, vitória e derrota permaneceram intactos. Ainda há diferenças de volume e posição entre as novas poses e os quadros de contato.

### Contato e retorno dos 44 personagens

Esta revisão substitui a orientação anterior sobre as grades de reserva. Os índices 11 e 12 de cada folha de combate (quadros 12 e 13 do Guia) são também as fontes das colunas 0 e 1 das folhas de passagem, nas versões normal e Astral. São recortes de 112 × 112 nas posições (336, 224) e (0, 336). As colunas 2 e 3 continuam exclusivas das transições de vitória e derrota.

Os contatos usam como base o corpo das grades 10 e 13 do próprio personagem, com deslocamentos em pixels inteiros, ajustes de apoio e detalhes compostos em grade indexada. Grommash conserva como base o ataque com machado das grades 11 e 12. Os efeitos e as armas entram no cálculo da silhueta. O teste em `tests/sequences.test.ts` compara os pixels das duas fontes, exige a mesma margem de apoio nas duas paletas e alerta quando a área opaca varia 16% ou mais em relação ao vizinho. A revisão artística ainda deve conferir a trajetória das mãos, os pontos de articulação e o volume em movimento.

### Apoio e transferência de peso

Os 44 ciclos usam os índices 04–15 (5–16 no Guia). A revisão parte das pinturas indexadas anteriores. As curvas de deslocamento de quadril, tronco e flexão foram definidas por personagem e aplicadas por script aos pixels existentes, com atraso dos braços e tratamento das armas longas. As oito linhas inferiores a partir de y=96 até y=103 preservam a base de cada desenho. Isso conserva também os passos já presentes na pintura. Não há interpolação da textura durante o jogo.

Em movimento, confira o preparo, a abertura do ombro e o retorno em velocidade normal e lenta. Os movimentos apoiados usam a flexão do desenho para baixar o centro de massa. Saltos e flutuação podem deslocar a figura inteira em altura. O índice 12 mantém o deslocamento de impacto até o fim de `contactHold`. O relógio de apresentação considera a duração do golpe e o modo de exibição. Nos golpes mais rápidos a 15 Hz pode faltar tempo para exibir as duas poses intermediárias de retorno.

### Pintura localizada nas juntas do ataque

A partir da revisão `267f547`, as grades 04–15 receberam retoques em cor indexada. Cada quadro tem posição de retoque e traços escolhidos manualmente. Há reaproveitamento de segmentos de cor entre poses próximas do mesmo personagem. As intervenções se concentram nas dobras de braço, nas junções de placas e nas transições entre luz e sombra dos músculos. Criaturas como Anub’arak, Asa da Morte e Yogg-Saron usam as articulações da carapaça, asas ou tentáculos.

Grommash, Thrall, Varian, Uther, Arthas, Illidan, Rexxar, Muradin, Saurfang, Cairne, Ragnaros e Archimonde têm uma segunda área de retoque por pose. A montagem por script preservou os pixels transparentes e recompôs as duas paletas e as colunas de contato. O contorno, o apoio, o tempo de exposição e os demais estados da animação foram preservados.

### Registro e armas duplas

Depois de substituir desenhos XPM, rode `node scripts/register-cels.mjs` na raiz e confira com `node scripts/register-cels.mjs --check`. O arquivo `client/render/registration.json` guarda o ajuste horizontal dos 24 quadros em passos de dois pixels na matriz de 112 × 112 e os pesos de duração da preparação. Os quadros 00 e 12 são referências fixas. O registro mede a continuidade dos contornos e apoios. Alterar proporções internas exige editar o desenho. Nesta revisão, os desenhos 07–10 de Illidan receberam novas poses com auxílio de geração de imagem.

Ao mudar armas, revise `sockets` e `offhand` em `client/render/presence.ts` nas coordenadas da matriz antes do espelhamento e do deslocamento. Nos quadros 00–15 siga cada arma pela mão que a segura mesmo quando elas se cruzam. Confira também o ataque espelhado em escala de chefe. Os testes verificam opacidade e posição dos efeitos, mas o artista precisa confirmar qual lâmina ocupa cada ponto.
