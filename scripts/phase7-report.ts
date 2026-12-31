import type {Study7} from './simulate-and-balance'
import {total,sum,burn,supplies,profiles} from './phase7'
import {metrics} from './phase7-pilot'
import {b,c} from '../server/combat'
import baseline from '../reports/phase7-astral-baseline.json'
import old from '../reports/phase7-original.json'

const fmt=(n:number,k=2)=>n.toLocaleString('pt-BR',{minimumFractionDigits:k,maximumFractionDigits:k})
const pct=(n:number,k=2)=>fmt(n*100,k)+'%'
function table(head:string,values:(number|string)[][]){
  return ['| '+head+' |','|'+'---|'.repeat(head.split('|').length),...values.map(row=>'| '+row.join(' | ')+' |')].join('\n')
}
export function report7({seed,before,history,matrix,rows,counts}:Study7){
  const subset=(cells:number[],rarity:number)=>cells.slice(rarity*1001,(rarity+1)*1001)
  const scoreTable=(cells:number[])=>table('Raridade | < 3,50 | 3,50–5,00 | 5,01–5,99 | 6 | 7 | 8 | 9+ | Total | Média | Máxima',
    [...c.rarities,'Total'].map((name,i)=>{
      const a=i===c.rarities.length?Array.from({length:1001},(_,k)=>sum(c.rarities.map((_,r)=>cells[r*1001+k]))):subset(cells,i)
      const n=sum(a),ends=[0,350,501,600,700,800,900,1001]
      return [name,...ends.slice(1).map((end,j)=>sum(a.slice(ends[j],end))),n,
        n?fmt(sum(a.map((v,k)=>v*k))/n/100):'—',n?fmt(a.map(Boolean).lastIndexOf(true)/100):'—']
    }))
  const daily=Array.from({length:30},(_,i)=>total(rows.map(p=>p.days[i])))
  const month=total(daily),late=total(daily.slice(14))
  const summary=metrics(rows),all=summary[3],after=history.at(-1)!.parameters
  const groups=profiles.map(p=>rows.filter(x=>x.profile===p.name))
  const changes:(string|number)[][]=[]
  function compare(name:string,x:unknown,y:unknown){
    if(typeof x==='number'){
      changes.push([name,x,Number(y)])
    }else if(Array.isArray(x)&&x.every(v=>typeof v==='number')){
      changes.push([name,x.join(' · '),(y as number[]).join(' · ')])
    }else{
      for(const [key,v] of Object.entries(x as object)){
        const label=Array.isArray(x)?name+' '+(Number(key)+1):[name,key].filter(Boolean).join('.')
        compare(label,v,(y as Record<string,unknown>)[key])
      }
    }
  }
  compare('',before,after)
  const hours=(210*14+90*24)*16
  const totals=groups.map(g=>total(g.flatMap(p=>p.days)))
  return `# Fase 7 · Economia em 30 dias

Semente **${seed}** · ${rows.length} contas · 30 grupos independentes de sete F2P, dois VIP com passe e um Whale. A formação começa com um raro P2 e chega a cinco. [Dados por conta e rodada](reports/phase7.json) · [Estudo histórico](reports/phase5.md).

## Chance Astral e Nota de Alma

Com os mesmos mapas e semente ${baseline.seed}, a chance base de Astral passou de 1/${fmt(baseline.denominator,0)} para 1/${fmt(b.shiny.denominator,0)}. O bônus VIP de ${pct(b.shiny.vipBonus,0)} resulta em 1/${fmt(b.shiny.denominator/(1+b.shiny.vipBonus),0)} fora de eventos. A manifestação normal continua em ${pct(b.manifest)}. Astrais sempre manifestam a alma. A tabela conta capturas antes de liberações e sacrifícios.

${table('Raridade | Capturas antes | Agora | P5 antes | Agora | Astrais antes | Agora | P5 Astral antes | Agora',
  [...c.rarities,'Total'].map((label,i)=>[label,...(['bins','p5','astral','both'] as const).flatMap(k=>[
    fmt(i<c.rarities.length?baseline[k][i]:sum(baseline[k]),0),
    fmt(sum(i<c.rarities.length?subset(counts[k],i):counts[k]),0)
  ])]))}

## Comparação com a primeira execução da Fase 7

${table('Indicador | Anterior | Atual | Variação',[
  ['Capturas',old.capturesTotal,month.captures],
  ['Astral',old.shinyTotal,month.rare[2]],
  ['P5',old.p5Total,month.p5],
  ['Oportunidades bloqueadas',old.fullTotal,month.full],
  ['Elegíveis por nota e variante',old.foodTotal,month.food],
  ['Rituais',old.ritualsTotal,month.rituals]
].map(([label,a,z])=>[label,fmt(Number(a),0),fmt(Number(z),0),pct(Number(z)/Number(a)-1)]))}

A comparação usa a mesma semente, população e calendário. A nova política libera automaticamente duplicatas recém-capturadas abaixo de ${fmt(b.temple.minScore)}. O primeiro exemplar, os Astrais, os P5, os Lendários e os Míticos ficam protegidos. A simulação contabiliza as capturas antes da liberação. As mudanças de frequência, genética e gestão de espaço foram aplicadas juntas.

${table('Pureza | Peso anterior normalizado | P1–P2 | P3–P5 | Capturas | Frequência observada',c.purity.map((name,i)=>[
  name,pct(old.weights[i]/sum(old.weights)),pct(after.purityWeights[i]/100),pct(after.purityAdvanced[i]/100),fmt(month.bands[i],0),pct(month.bands[i]/month.captures)
]))}

A taxa de manifestação após abate para alvos normais passou de ${pct(old.manifest)} a ${pct(b.manifest)}. Astrais sempre manifestam. A chance base de Astral passou de 1/${fmt(old.shiny,0)} a 1/${fmt(b.shiny.denominator,0)} e P5 passou de ${pct(old.p5)} a ${pct(b.awakening[4].probability)}. O volume de drops também depende de abates, espaço e estoque de orbes.

## Templo no nível máximo

Quatro de cada cinco grupos tentam ativar a ${c.wardName} quando há saldo e reservas suficientes. São ${fmt(month.wards,0)} ativações e ${fmt(month.wardGold,0)} de ouro retirado no mês. Esse valor já integra a coluna do Templo. Os demais ${fmt(month.rituals-month.wards,0)} rituais concederam XP.

## Indicadores de convergência

${table('Indicador | Meta | Resultado',[
 ['Ouro emitido / queimado D15–30','1,04 a 1,16',fmt(all.ratio,4)],
 ['Participação de poções e orbes D15–30','≥55%',pct(all.consume)],
 ['Participação de poções e orbes no mês','≥55%',pct(supplies(month)/burn(month))],
 ['Margem de caça D15–30','15% a 35%',pct(all.margin)],
 ['Entrada em zona 68+ F2P','12 a 16 dias',fmt(summary[0].hero)],
 ['Entrada em zona 68+ VIP','7 a 10 dias',fmt(summary[1].hero)],
 ['Wipe com desnível de 12','>80% em cada faixa',pct(Math.min(...matrix.map(m=>m.high/m.trials)))+' no mínimo'],
 ['Elegíveis por nota e variante','8% a 14%',pct(all.food,4)],
 ['P3 e P4 entre as elegíveis','>50%',pct(month.p34/month.food)],
 ['Nota ≥9,50, apenas P5','<0,05%',pct(month.elite/month.captures,6)],
 ['Épicos ou superiores em zonas iniciais','0',month.invalid]
])}

Entre D15 e D30 houve ${fmt(late.gold,0)} de emissão e ${fmt(burn(late),0)} de queima. Por hora creditada, ${fmt(late.gold/hours)} de receita e ${fmt(supplies(late)/hours)} de compras de consumíveis deixam ${fmt((late.gold-supplies(late))/hours)} para treino, Templo e mercado. A margem de caça usa receita menos poções e orbes, dividida pela receita. Depois de **todas** as queimas, o saldo agregado é ${pct(1-burn(late)/late.gold)}. O alvo de 15–35% após todas as queimas seria incompatível com a razão máxima de 1,16, que deixa no máximo 13,79%.

## Ritmo e orçamento

${table('Perfil | Contas | Dias até 68+ | Dias até 76+ | Dias até 80 | Chegaram a 80 | Razão D15–30 | Margem de caça | Cobertura XP | Rituais',groups.map((g,i)=>{
  const x=summary[i],d=total(g.flatMap(p=>p.days))
  return [x.name,g.length,fmt(x.hero),fmt(x.end),fmt(x.cap),g.filter(p=>p.cap).length,fmt(x.ratio,3),pct(x.margin),pct(x.xp),d.rituals]
}))}

O primeiro acesso a cada faixa mede tempo de calendário. Para marcos não alcançados, a média usa D31 como limite inferior convencional. Cobertura mede ticks de combate antes do nível 80 com a bênção ativa. O tempo até 76 e 80 é informado separadamente da entrada na faixa 68–80.

${table('Dia | Nível F2P | Nível VIP | Nível Whale | Abates | Wipes | Poções usadas | Orbes usados | Capturas | Ritos',daily.map((d,i)=>[i+1,...groups.map(g=>fmt(sum(g.map(p=>p.days[i].levels))/g.length)),d.kills,d.wipes,d.used,d.attempts,d.captures,d.rituals]))}

## Fluxos diários em ouro

As colunas T1–T6 e O1–O4 medem compras. O estoque pode atravessar a virada do dia. Missões concedem pontos de passe. Baús resgatados estão incluídos na emissão. Transferências entre contas se anulam e comissões em créditos ficam fora da queima de ouro.

${table('Dia | Emitido | Baús inclusos | T1 | T2 | T3 | T4 | T5 | T6 | O1 | O2 | O3 | O4 | Treino | Templo | Manutenção | Taxas AH | Queima | Saldo | Razão',
 [...daily,month].map((d,i)=>[i===30?'Total':i+1,d.gold,d.chests,...d.potions,...d.orbs,d.train,d.temple,d.upkeep,d.fees,burn(d),d.gold-burn(d),fmt(d.gold/burn(d),3)]))}

## Sobrevivência por nível mínimo da zona

${table('Faixa | Abates | Wipes no mês | Sobreviveu no nível | Wipe no nível | Sobreviveu +12 | Wipe +12 | Taxa +12',matrix.map((r,i)=>[r.name,month.zoneKills[i],month.zoneWipes[i],r.trials-r.normal,r.normal,r.trials-r.high,r.high,pct(r.high/r.trials)]))}

O servidor bloqueia o acesso antecipado. O ensaio separado usa 100 pares por mapa com mínimo acima de 12, equipe de cinco comuns P3, mesmos genes por par, estoque de 1.000 poções do tier permitido, limiar de 70%, recarga de três ticks e janela de 180 segundos. Compara o nível mínimo do mapa com uma equipe 12 níveis abaixo. Na primeira faixa só Minas Mortas admite esse ensaio. Wipes naturais e abates vêm das 300 contas simuladas. A comparação no nível mínimo usa uma equipe comum padronizada, sem a seleção progressiva de raros das contas do mês.

## Raridades por captura

Metas globais para as 300 contas, antes de descartes e rituais. Os pesos de encontro compensam a eficácia dos orbes e os níveis de acesso. A força mínima dos inimigos acompanha a faixa do mapa.

${table('Raridade | Meta | Observado | Capturas | P5 | Astrais | P5 Astral',c.rarities.map((name,i)=>{
  const n=sum(subset(counts.bins,i))
  return [name,fmt(b.captureTargets[i],3)+'%',pct(n/month.captures,4),n,...[counts.p5,counts.astral,counts.both].map(a=>sum(subset(a,i)))]
}))}

As colunas 6, 7 e 8 agrupam as notas pela parte inteira. P5 e Astral incluem a interseção.

### Todas as capturas

${scoreTable(counts.bins)}

### P5 normais · 0,00 a 6,00

${scoreTable(counts.p5.map((n,i)=>n-counts.both[i]))}

### P5 incluindo Astrais

${scoreTable(counts.p5)}

### Astrais · 6,00 a 10,00

${scoreTable(counts.astral)}

### P5 Astrais

${scoreTable(counts.both)}

## Genética e escassez

O Templo exige nota ≥ ${fmt(b.temple.minScore)} e exclui Astrais. A referência anterior usava 7,00 na escala antiga. Antes da liberação, ${pct(month.aboveFive/(month.captures-month.rare[2]),3)} dos normais passaram de 5,00. Cada coluna agrupa a parte inteira da nota.

${table('Raridade | '+month.hist.map((_,i)=>i).join(' | ')+' | Total',c.rarities.map((name,i)=>{
  const counts=month.rarityScores.slice(i*11,i*11+11)
  return [name,...counts,sum(counts)]
}).concat([['Astrais (subconjunto)',...month.astralHist,month.rare[2]]]))}

${table('Nota | Capturas | Participação',month.hist.map((n,i)=>[i===10?'10,00':i+',00 – '+i+',99',n,pct(n/month.captures,5)]))}

${table('Categoria | Encontros | Capturas',[
 ['Lendário',month.seen[0],month.rare[0]],['Mítico',month.seen[1],month.rare[1]],['Astral',month.seen[2],month.rare[2]],
 ['P5','sorteado na captura',month.p5],['Elegíveis por nota e variante','—',month.food],['Nota ≥9,50','—',month.elite]
])}

As categorias se sobrepõem. P1–P5 têm probabilidades de ${b.awakening.map(a=>pct(a.probability)).join(", ")}. O bônus VIP de Astral continua ativo. Foram consumidos ${month.rituals*10} heróis em ${month.rituals} rituais. Houve ${month.full} oportunidades bloqueadas por Box cheia.

### Capacidade da Box

${table('Perfil | Abates | Orbes usados | Capturas | Liberadas automaticamente | Bloqueios por lotação | Bloqueios por mil abates', [...totals,month].map((d,i)=>[
  profiles[i]?.name??'Total',fmt(d.kills,0),fmt(d.attempts,0),fmt(d.captures,0),fmt(d.released,0),fmt(d.full,0),fmt(1000*d.full/d.kills)
]))}

A Box tem 500 vagas. Durante a ausência, a regra de liberação permanece ativa. O gerenciador da sessão também organiza as reservas nas visitas. Quando a Box enche, o servidor recusa novas tentativas antes de gastar o orbe. Uma oportunidade bloqueada não equivale a uma captura garantida. A diferença de frequência de gestão entre perfis afeta tanto o consumo de orbes quanto a oferta de heróis.

### Mercado

O mercado registrou ${month.trades} vendas em ouro e ${month.rmt} vendas RMT, com ${month.rake} créditos de comissão. O escrow pendente em D30 soma ${sum(rows.map(p=>p.held))} créditos. As transações headless usam preços de cenário e a função de taxa do servidor. A escassez observada não determina preço ou demanda real.

${table('Mapa | Nível | Abates',c.zones.map((z,i)=>[z.name,z.min+'–'+z.max,month.zones[i]]))}

## Calibração

${table('Parâmetro | Antes | Depois',changes)}

${table('Rodada | Elegíveis na amostra de 100 mil | Razão populacional | Margem populacional',history.map(r=>[r.round,pct(r.genetic,3),r.metrics?fmt(r.metrics[3].ratio,4):'—',r.metrics?pct(r.metrics[3].margin):'—']))}

O comando \`npm run simulate\` parte da referência em scripts/phase7-base.json. A amostra genética usa 100 mil rolagens com semente fixa. A calibração ajusta a curva interna das faixas Reverenciada e Exaltada para P3–P5 e preserva os pesos das seis faixas. O limite por faixa na população é de 30%. A simulação completa verifica os indicadores antes de gravar resultados. Os ajustes econômicos automáticos têm limite de 20% por rodada. A referência anterior está em [relatório original](reports/phase7-original.md).

F2P e VIP fazem duas sessões diárias de uma hora. O limite por ausência é de 6 e 24 horas, respectivamente. Whale joga continuamente. A cada 15 minutos ativos há gestão da equipe e das compras com o ouro disponível. Fora da sessão não há reposição. Avanço só com nível legal e sem recuo recente. O treino concede dano por 12 horas. A simulação modela o passe por patamares de abates e resgate no próximo login diário, sem pagamentos externos. Os leilões fecham diariamente por grupo, com 8% para vendedor VIP e 15% para os demais. O Whale usa créditos de cenário para comprar exemplares escassos a 500 créditos, com 12% de comissão e liberação no dia seguinte. O teste integrado verifica a custódia e a concorrência no SQLite.
`
}
