# Arte e renderização 2D

## Execução

Com Node 22 e as dependências do repositório, execute `npm run dev` ou `npm run build` seguido de `npm start`. A instalação padrão de demonstração usa o acesso descrito no README. Para ensaiar sem modificar uma base existente, use `DEMO=1 DB_PATH=:memory: npm start` após compilar. Não use esse modo em produção.

Abra Combate e alterne os quatro modos pelo seletor abaixo da arena. O modo Compacto limita o desenho a 30 FPS. Completo tenta 60 e Econômico tenta 15. Reduzido usa até 8, sem tremor, flashes ou deslocamento dos atores. A preferência do sistema por redução de movimento prevalece. O HUD continua acessível fora do canvas.

## Contrato de renderização

- O servidor mantém as fórmulas, relógio, persistência e transações. O campo transitório `progress.beat` registra o inimigo antes do golpe, hora do tick, zona, alvo, dano efetivo recebido e causado e cura efetiva. A captura e o gasto de orbe vêm dos totais desse mesmo segundo. Ausências de vários segundos devolvem só totais.
- A camada visual descarta duplicatas por tempo de servidor, não enfileira ataques atrasados e mantém até 60 amostras. As taxas usam o intervalo observado entre amostras de luta, não incluem comércio e não constituem previsão garantida. A janela expira após cinco segundos e reinicia em viagens e reconexões.
- A equipe ataca em conjunto. A celeridade afeta a duração da animação e a fórmula original de contribuição. O azul identifica equipes em que todos os atacantes vivos usam a animação de conjuração. Não há nova escola de dano, mana, crítico aleatório, árvore de talentos nem slots BoE. A barra azul curta indica a fase visual da conjuração. O campo opcional `critical` só ativa o destaque se o servidor o enviar.
- `client/render/core.ts` escolhe 480 × 270 ou 320 × 180, com ampliação inteira em pixels físicos disponíveis, filtro desligado e proporção fixa. Abaixo de 320 pixels físicos é necessário reduzir proporcionalmente. O HUD é DOM responsivo. A fonte do sistema, zoom e subpixels do navegador podem influenciar texto e molduras. A câmera varia em até dois pixels lógicos. O desenho pausa com a aba oculta ou a arena fora da tela.
- O cache da arena guarda até 24 imagens. Os efeitos comportam oito textos e 64 partículas. Ao sair de Combate são liberados observadores, eventos e a referência às imagens. A coleção desenha no máximo sete linhas de cartões mais os detalhes selecionados.
- A camada de arte não decide se o ataque acertou. As notificações visuais podem ser abreviadas quando a conexão atrasa. O resumo offline e o estado de servidor têm prioridade.

## Como substituir os PNGs

Consulte a [lista individual com dimensões](PIXEL_ASSETS.md). A compilação usa os PNGs prontos de `client/public/pixel`. A edição manual desses arquivos precisa ser preservada em uma cópia antes de executar `npm run art`, que os regera. Uma alteração puramente visual não exige reindexar espécies nem migrar o banco.

1. Para imagens-fonte dos 44 personagens, substitua o arquivo em `public/sprites` pelo nome `sprite` do catálogo. Use fundo transparente. `npm run tileset` requer Sharp da versão declarada no projeto e atualiza os recortes e o atlas intermediário de 48 px. Máscaras vinculadas ao conteúdo anterior deixam de valer quando a imagem muda.
2. Com Python 3 e Pillow, `npm run art` reconstrói as cenas, personagens, efeitos, ícones, inventário e testes de consistência. Não é uma dependência do cliente nem do servidor. O atlas intermediário fica fora de dist. O Vite processa as [fontes da entrada](art-source/ENTRADA.md) com Sharp. A geração de PNGs é independente dessa etapa.
3. Para substituir animações prontas, mantenha a grade de seis colunas e cinco linhas. Em ordem, use repouso (4), ataque (6), conjuração (6), dano (2) e morte (6). As células ociosas ficam transparentes. Centralize os pés no limite inferior. Por padrão o inimigo é espelhado. A espécie 80 tem orientação invertida na arte original. Nas 44 espécies com material fornecido, a investida e a conjuração usam a pose de repouso com deslocamento para evitar sobrepor uma arma ao equipamento original. As versões de aliados grandes terminam em `-ally` e as astrais em `-astral`. Verifique também o retrato correspondente. O recruta ocupa a primeira célula. A espécie de ID interno N ocupa N+1. São 12 colunas e a versão astral começa na linha de índice 8.
4. Em cada zona, a ordem vertical é céu, horizonte, arquitetura e vegetação, piso e primeiro plano. O piso é pré-composto com módulos de 16 px. O centro de 480 ou 320 px fica visível. Preserve a margem horizontal para paralaxe e confira a leitura em tela estreita. As prévias do mapa e o fundo de entrada podem ser refeitos com `python3 scripts/pixel/hud.py`.
5. Os efeitos são oito quadros de 64 px por linha, nas linhas de corte, projétil, cura e manifestação de alma. A moldura tem nove partes com cantos de 8 px. A ordem dos ícones está em `client/Glyph.tsx`.
6. Depois da troca manual, execute `python3 scripts/pixel/check.py`, `npm run typecheck`, `npm test` e `npm run build`. Confira contornos, sombras e sobreposições nas duas resoluções. Não execute o gerador completo sobre uma arte final sem antes incorporá-la à fonte de produção.

## Recursos e limites

Pixelify Sans e Alegreya Sans sob SIL Open Font License, distribuídas localmente com as licenças em `client/public/fonts`. Arte de personagens fornecida no projeto e adaptada por processamento de pixels. As 48 unidades restantes e o recruta usam desenhos procedurais compartilhando anatomias. Os quadros de movimento exportados são uma base de produção. A revisão artística individual de armas, mãos, asas, poses e sombras continua recomendada.

## Entrada e atlas interativo

Escolha uma das cinco miniaturas da entrada para trocar o cenário e os três personagens. A escolha é uma prévia local. Não muda a zona da conta. O navegador solicita somente três retratos da galeria para a cena inicial, com o atlas local de 48 × 48 como alternativa. A composição usa o protagonista em 144 × 144 e dois acompanhantes em 96 × 96, em escala 1× ou 2×. O plugin em `scripts/portraits.ts` gera 88 arquivos WebP com transparência binária no build. Em desenvolvimento o mesmo processamento ocorre sob demanda. Cada arte exige uma máscara de dimensões idênticas identificada pelo hash da fonte.

Abra **Guia de Azeroth** para buscar os 92 heróis sem autenticação. **Astral** alterna a aparência da prévia. As regiões e raridades vêm do catálogo. Depois de entrar, use **Coleção local** no computador para consultar os encontros do mapa atual ou abra o guia pela Box em qualquer largura. **Só os que faltam** considera a posse atual, inclusive reservas. Uma espécie libertada pode voltar a aparecer como ausente.

Em Combate, clique em um integrante para consultar sua ficha. Em Mapas, busque pelo nome de uma região ou de um herói. Selecione um retrato e alterne a prévia astral. Os pesos da tabela representam encontros na zona, antes do abate e da tentativa de captura. A ampliação no atlas serve para inspecionar a arte.

Use `npm run art:verify` para comparar o conteúdo com os 146 hashes da revisão `8df8826`. O manifesto cobre 44 fontes, 44 recortes, 44 máscaras, atlas PNG e JSON, mais 11 ilustrações WebP e o brasão SVG recuperados em `art-source/legacy`. A pasta de referência fica fora do build. Uma alteração intencional de fonte exige revisar a máscara correspondente e o manifesto.

## Revisão de apresentação

- A entrada guarda a cena escolhida apenas no navegador. O brasão vetorial usa uma ampulheta alada. O fundo ocupa o viewport por recorte em escala inteira. O cenário móvel tem enquadramento próprio. A redução de movimento desativa as animações decorativas.
- Os acréscimos ambientais em `client/render/scenery.ts` são desenhados uma vez por região em memória. O renderer mantém a paisagem atual. A ficha de encontro e a arena compartilham a mesma composição.
- O relógio em `client/render/timing.ts` define impacto recebido em 145 ms, cura em 270 ms, dano da equipe em 500 ms e revelação em 760 ms. Os efeitos programáticos de áudio começam desligados. Para ativar, clique em **Sem som** e depois em **Ativar som**. Combate, ambiente e interface têm volumes independentes salvos no navegador. A saída do combate interrompe o ambiente e os efeitos de batalha. A saída da conta encerra o contexto de áudio.
- Na Box, abra **Filtros da coleção**, selecione uma unidade, clique em **Fixar para comparar** e escolha outra. O contador de espécies é calculado sobre a posse atual. A lista do altar tem busca e paginação de 12 itens. A confirmação enumera as dez reservas antes do consumo permanente.
- **Líquido/h** projeta o ouro dos abates descontando o preço de reposição das unidades de poção e orbe efetivamente consumidas durante a janela. A projeção pode ser negativa. O saldo real é controlado pelo servidor.
