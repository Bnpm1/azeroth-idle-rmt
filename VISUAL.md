# Direção visual

A Box e a arena usam os 44 PNGs de `client/public/sprites` indicados por `heroes[].sprite` no catálogo. A variante astral recolore o sprite pela luminosidade usando a paleta astral. As unidades sem sprite usam os oito retratos e mantos em SVG. A régua marca os limites das seis faixas de pureza e as barras mostram os quatro IVs.

## Recursos distribuídos localmente

- [Cinzel](https://github.com/google/fonts/tree/main/ofl/cinzel) e [Alegreya Sans](https://github.com/google/fonts/tree/main/ofl/alegreyasans) via Google Fonts, SIL Open Font License 1.1.
- [RPG Awesome](https://github.com/nagoshiashumari/Rpg-Awesome), de Daniela Howe e Ivan Montiel, com ícones de [Game-icons.net](https://game-icons.net/). O mapeamento dos símbolos usados está em client/Glyph.tsx.

Os arquivos de licença e os créditos acompanham as fontes em client/public/fonts e na compilação. A interface não faz chamadas ao Wowhead ou Google para exibir os recursos.
