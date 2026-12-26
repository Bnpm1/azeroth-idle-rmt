# Direção visual

A criação separa as facções e centraliza o herói. A ilustração muda com a raça. A classe e a especialização mudam os textos, a função e os ícones disponíveis. O equipamento altera os espaços do inventário e os atributos, sem trocar a roupa da ilustração.

## Referências consultadas

- [Wowhead, classes](https://www.wowhead.com/classes) para identificar especializações com ícones individuais.
- [Humano](https://www.wowhead.com/race=1/human) para o tema heráldico de metal e dourado e [Thunderfury](https://www.wowhead.com/item=19019/thunderfury-blessed-blade-of-the-windseeker) para o brilho frio em itens lendários.
- [Estrutura da criação de personagens](https://github.com/Gethe/wow-ui-source/blob/live/Interface/AddOns/Blizzard_CharacterCreate/Mainline/Blizzard_CharacterCreate.xml) para agrupar raças e facções.
- [BetterBags](https://github.com/Cidan/BetterBags) para destacar a qualidade dos itens.

As imagens de referência não fazem parte da distribuição. As ilustrações dos heróis são originais geradas para o projeto. Os quatro arquivos champions*.webp em client/public guardam duas ilustrações cada, na ordem do catálogo.

## Recursos distribuídos localmente

- [Cinzel](https://github.com/google/fonts/tree/main/ofl/cinzel) e [Alegreya Sans](https://github.com/google/fonts/tree/main/ofl/alegreyasans) via Google Fonts, SIL Open Font License 1.1.
- [RPG Awesome](https://github.com/nagoshiashumari/Rpg-Awesome), de Daniela Howe e Ivan Montiel, com ícones de [Game-icons.net](https://game-icons.net/). O mapeamento dos símbolos usados está em client/Glyph.tsx. Os identificadores da rotação ficam nas especializações do catálogo.

Os arquivos de licença e os créditos acompanham as fontes em client/public/fonts e na compilação. A interface não faz chamadas ao Wowhead ou Google para exibir os recursos.
