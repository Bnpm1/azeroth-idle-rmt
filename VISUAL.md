# Direção visual

Coloque folhas de animação em `public/sprites/heroes/<heroId>.png` e reinicie o Vite ou gere o build. Cada folha tem quatro colunas e cinco linhas na ordem sul, oeste, leste, norte e ataque. As dimensões de cada quadro são a largura dividida por quatro e a altura dividida por cinco, arredondadas para baixo. A coluna zero é a pose de repouso. São aceitas, por exemplo, folhas de 128 × 160, 192 × 240 e 256 × 320.

As 44 folhas de 256 × 320 são geradas por `npm run sprites:pixel` a partir dos originais com máscaras e âncoras por personagem (ImageMagick 6). As vistas laterais usam espelhamento, as costas recebem camadas de cabelo, capa ou placas e a linha de ataque tem efeitos por tipo de arma. A galeria `/?sprites` usa o mesmo renderizador do mapa. `npm run tileset` grava retratos separados em `public/sprites/portraits`. Na ausência de PNG, o jogo usa desenhos indexados de 64 × 64 por espécie.

As listas `normalPalette` e `shinyPalette` seguem a ordem `outfitPrimary`, `outfitSecondary`, `trimColor`, `hairOrHelmColor` e `effectColor`. Nos PNGs o cache compara matiz circular, saturação e luminosidade com tolerâncias de 14°, 0,28 e 0,32. O canal mais próximo fornece o matiz e a saturação de destino. A luminosidade mantém o desvio em relação à base, limitada a 0,08–0,95. O alfa nunca muda. Pixels com alfa até 200 ou luminosidade abaixo de 0,10 ficam intactos.

## Recursos distribuídos localmente

- [Cinzel](https://github.com/google/fonts/tree/main/ofl/cinzel) e [Alegreya Sans](https://github.com/google/fonts/tree/main/ofl/alegreyasans) via Google Fonts, SIL Open Font License 1.1.
- [RPG Awesome](https://github.com/nagoshiashumari/Rpg-Awesome), de Daniela Howe e Ivan Montiel, com ícones de [Game-icons.net](https://game-icons.net/). O mapeamento dos símbolos usados está em client/Glyph.tsx.

Os arquivos de licença e os créditos acompanham as fontes em client/public/fonts e na compilação. A interface não faz chamadas ao Wowhead ou Google para exibir os recursos.
