# Azeroth Idle · Revisão das fases 8 a 10

## O que verificar no jogo

1. Na entrada, abra o Guia e ative **Arte individual**. Selecione Ataque, Vitória ou Derrota. A opção 0,33× desacelera a sequência. **Quadros** mostra as 20 células originais de cada personagem. A preferência de movimento reduzido do sistema esconde a reprodução automática e preserva a inspeção manual.
2. Em Combate, observe o indicador de vida do chefe. Os três cortes marcam a passagem por 75%, 50% e 25%. A coroa de entrada, o golpe crítico e a finalização respeitam a preferência de movimento. O som é opcional.
3. Abra **Diário de capturas** no painel de suprimentos. Use Destaques para filtrar Astrais, P5, Míticos e notas a partir de 8,50. A captura permanece no histórico mesmo após negociação ou sacrifício. O botão Box aparece enquanto o indivíduo continua na conta. Capturas antigas sem horário próprio usam a data do registro.
4. Para comparar o desenho nas duas escalas, abra o arquivo atelier810.html em um navegador. A galeria contém os atlas normais e astrais e funciona sem conexão.

## Evidência técnica

- Typecheck, 149 testes e build passaram. A regressão em Chromium passou em 320 × 568, 390 × 844, 667 × 375, 844 × 390 e 1366 × 768. O quadro de impacto coincidiu com a referência das fases 6 e 7 em todas as cinco janelas.

- A verificação contra a revisão 8df8826 conferiu os 146 arquivos de arte originais.
- As 880 células normais foram medidas a 112 e 56 px. Nenhuma vazia e nenhuma tocando a borda na resolução nativa. Os testes do projeto também comparam silhuetas normais e astrais.
- A inspeção visual por amostragem incluiu repouso, preparação, impacto e reação dos 44. Khadgar tem 36 px de altura visível na primeira pose de 56 px, diante de uma mediana próxima a 45 px. Asa da Morte tem 37 px nessa escala e baixo contraste sobre azul escuro. Priorizar o estudo de silhueta desses dois no próximo passe de desenho. As novas sequências reutilizam células do próprio personagem. Nenhuma repintura anatômica integral foi feita.
- O ensaio de cadência verificou a ordem dos quadros 4, 11, 12 e 15 a 15, 30 e 60 Hz, com janelas de 225, 285, 300, 395 e 500 ms e múltiplos deslocamentos iniciais. A garantia vale para amostragem regular. Travamentos de hardware ainda podem pular quadros.
- A simulação de 86.400 atualizações confirmou o limite de 60 amostras nas marcas de 2, 8 e 24 horas. Esse teste mede a janela de estatísticas em memória.
- Em um ensaio adicional de desenvolvimento, Chromium headless em 390 × 844, escala de dispositivo 2, seis aliados, 500 heróis e Arthas com vida ampliada em banco temporário, o modo Compacto registrou 1.760 ciclos de desenho em 60,04 s, cerca de 29,3 por segundo. A contagem usa a primeira chamada de save do contexto por quadro na arena ampliada. O heap JavaScript após coleta passou de 5.254.768 a 5.641.292 bytes. Os ouvintes de eventos permaneceram em 304. O contador parou com o diálogo de áudio aberto e voltou a avançar após fechar. A amostra curta não permite descartar vazamentos.
- O ensaio separado do Diário usou 23 registros de teste com páginas de 20 e 3, em larguras de 320, 390, 768, 844 e 1366 px. A verificação de isolamento de contas usa SQLite em memória.

## Limites da homologação

Permanecem abertas sessões de 2, 8 e 24 horas reais, Safari no iOS, Android de entrada e intermediário, tablets físicos, leitor de tela, teclado virtual, bateria e temperatura. Também faltam testes com jogadores novos e verificação documental dos direitos comerciais de cada material. Não há certificação de publicação.

## Reprodução

Use Node 22 e as dependências do projeto. A regressão visual requer Chromium e Playwright para Python. As pranchas requerem Pillow.

```sh
npm run typecheck
npm test
npm run build
npm run art:verify
python3 scripts/check-cels.py ../pranchas
npm run test:visual -- --output ../revisao
```

Para comparação determinística do quadro de impacto, acrescente --baseline com o diretório de uma execução anterior. As telas com conteúdo dinâmico são avaliadas por fluxo, dimensões e inspeção visual.
