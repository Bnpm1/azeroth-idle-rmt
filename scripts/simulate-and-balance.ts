import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {b} from '../server/combat'
import before from '../reports/burn-before.json'
import {simulate,burned,spending,type Spending} from './population'
import {accepted,meetsGameplayTargets,targets,balanced,burnRange,type Metrics} from './targets'

const p=b.progression
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n))
type Round=ReturnType<typeof simulate>
const periods=(r:Round)=>[spending(r.days),spending(r.days.slice(14))]
const passes=(r:Round)=>accepted(r.metrics)&&periods(r).every(balanced)

function adjustGold(r:Round){
  const [month,late]=periods(r)
  const costs=!balanced(late)?late:month
  const ratio=r.metrics.gold
  if(balanced(costs)&&ratio>=targets.gold[1]&&ratio<=targets.gold[2])return
  // Scale all three costs together for inflation. Correct concentration
  // toward equal shares, leaving auction fees and mandatory upgrades alone.
  const target=(burned(costs)-costs.fees)/3
  const factor=(amount:number)=>clamp(ratio/1.1*Math.sqrt(target/Math.max(1,amount)),.5,2)
  p.repairShare=clamp(p.repairShare*factor(costs.repair),.01,.96)
  b.economy.craft=Math.max(1,Math.round(b.economy.craft*factor(costs.craft)))
  for(let i=p.minPlus;i<b.upgradeGold.length;i++){
    b.upgradeGold[i]=Math.max(b.upgradeGold[i-1]+1,Math.round(b.upgradeGold[i]*factor(costs.upgrade)))
  }
}
function adjust(m:Metrics){
  const scale=clamp(4.1/m.ttk,.6,2.5)
  if(m.ttk<3||m.ttk>6)b.mobGrowth*=scale**1.45
  else if(m.complete<300&&m.ttk>4.5)b.mobGrowth*=.96
  p.early*=clamp(44/m.ten,.5,2)
  p.middle*=clamp(Math.sqrt(12/m.free*7/m.vip),.5,2)
  p.late*=clamp((m.complete<300?14.6:15.2)/m.late,.6,1.5)
  if(m.lateWhale<12&&m.lateFree>14)p.fatigue*=.8
  b.legendRate=clamp(b.legendRate*Math.sqrt(.055/Math.max(m.fraction,1/300)),.00008,.0002)
  if(m.fraction<.02||m.fraction>.10)p.legendEvery=Math.max(1,Math.round(p.legendEvery*clamp(Math.sqrt(m.fraction/.055),.5,3)))
  if(m.zoneLow>=.1||m.raidLow>=.1)p.bossPenalty*=1+Math.max(m.zoneLow,m.raidLow)
  if(m.zoneHigh<=.85)b.bossHp*=Math.max(.5,m.zoneHigh/.93)
  if(m.raidHigh<=.85)b.instanceHp*=Math.max(.5,m.raidHigh/.93)
}
const tuning=()=>({...p,craft:b.economy.craft,mobGrowth:b.mobGrowth,legendRate:b.legendRate,bossHp:b.bossHp,instanceHp:b.instanceHp})
const initial=tuning()
const initialPrices=b.upgradeGold.slice()
const rounds=[]
for(let i=1;i<=15;i++){
  const result=simulate()
  rounds.push(result)
  console.log(i,result.metrics,result.groups.map(g=>[g.sixty,g.late,g.complete]))
  if(passes(result)||i===15)break
  adjustGold(result)
  if(!meetsGameplayTargets(result.metrics))adjust(result.metrics)
}
const last=rounds.at(-1)!
const ok=passes(last)
if(ok){
  const file='shared/data/balance-config.json'
  const values:Record<string,number>=tuning()
  const output=readFileSync(file,'utf8').replace(/"([a-zA-Z]+)"\s*:\s*[0-9.e+-]+/g,(match,key)=>
    Object.hasOwn(values,key)?JSON.stringify(key)+':'+values[key]:match)
    .replace(/"upgradeGold"\s*:\s*\[[^\]]*\]/,'"upgradeGold":'+JSON.stringify(b.upgradeGold))
  if(JSON.stringify(JSON.parse(output))!==JSON.stringify(b))throw Error('Configuração inconsistente')
  writeFileSync(file+'.tmp',output)
  renameSync(file+'.tmp',file)
}else process.exitCode=1

const lines=[
  '# Economia em 30 dias',
  '',
  'Seed '+b.simulation.seed+' · 300 jogadores · '+rounds.length+(rounds.length===1?' rodada · ':' rodadas · ')+(ok?'Metas atingidas.':'Sem convergência. Configuração original preservada.'),
  '',
  '## Antes vs. Depois',
  '',
  'A referência anterior à redistribuição está em [reports/burn-before.json](reports/burn-before.json), com seed '+before.seed+'. Os tempos são médias. As probabilidades e as frações vão de 0 a 1.',
  ''
]
const fmt=(n:number)=>Number.isFinite(n)?String(+n.toFixed(7)):'—'
function table(headers:string[],rows:(string|number)[][]){
  lines.push('| '+headers.join(' | ')+' |','|'+headers.map(()=>'---').join('|')+'|')
  for(const row of rows)lines.push('| '+row.join(' | ')+' |')
  lines.push('')
}
table(['Indicador','Antes','Depois','Meta'],(Object.keys(targets) as (keyof Metrics)[]).map(k=>{
  const [label,lo,hi]=targets[k]
  const target=k.endsWith('Low')?'< '+hi:k.endsWith('High')?'> '+lo:lo===hi?String(lo):lo+' a '+hi
  return [label,fmt(before.metrics[k]),fmt(last.metrics[k]),target]
}))
lines.push('## Distribuição da queima de ouro','',
  'A meta adotada para cada uma das três despesas principais é de '+burnRange[0]*100+'% a '+burnRange[1]*100+'% do ouro queimado em cada período. As taxas em ouro entram no denominador. O rake em créditos fica fora.','')
const categories={repair:'Reparos',upgrade:'Encantamentos',craft:'Profissões',fees:'Taxas de leilão'}
function comparison(label:string,old:Spending,current:Spending){
  const percent=(costs:Spending,key:keyof Spending)=>(100*costs[key]/burned(costs)).toFixed(3)+'%'
  return (Object.keys(categories) as (keyof Spending)[]).map(k=>
    [label,categories[k],old[k],percent(old,k),current[k],percent(current,k)])
}
const [month,late]=periods(last)
table(['Período','Despesa','Ouro antes','% antes','Ouro depois','% depois'],[
  ...comparison('Dias 1–30',before.month,month),...comparison('Dias 15–30',before.late,late)
])
lines.push('A parcela variável de reparo equivale a '+fmt(p.repairShare*100)+'% do ouro de cada bloco de '+b.economy.wearEvery+' abates. A taxa fixa é de '+b.economy.repair+' por reparo. Cada poção fabricada custa '+b.economy.craft+' de ouro.','',
  '### Ouro por tentativa de encantamento','')
table(b.upgradeGold.map((_,i)=>'+'+(i+1)),[b.upgradeGold])
lines.push('## Ajustes automáticos nesta execução','')
const final=tuning()
const keys=(Object.keys(initial) as (keyof typeof initial)[]).filter(k=>initial[k]!==final[k])
if(keys.length)table(['Parâmetro','Antes','Depois'],keys.map(k=>[k,initial[k],final[k]]))
if(initialPrices.some((v,i)=>v!==b.upgradeGold[i]))lines.push('Preços iniciais dos encantamentos em ouro — '+initialPrices.join(', ')+'.','')
else if(!keys.length)lines.push(ok?'A configuração de entrada passou em todas as metas.':'Sem alteração de coeficientes.','')
lines.push('## Calibração','')
table(['Rodada','Min 1–10','F2P 60','VIP 60','Dias 60–80','TTK','Razão','Ganhadores BoE','Nível 80'],
  rounds.map(({metrics:m},i)=>[i+1,...[m.ten,m.free,m.vip,m.late,m.ttk,m.gold].map(fmt),Math.round(m.fraction*300),m.complete]))
lines.push('## Distribuição por perfil no dia 30','')
table(['Perfil','N','Min 1–10','Dias 1–60','Dias 60–80','Nível × jogadores'],last.groups.map(g=>
  [g.name,g.n,fmt(g.ten),fmt(g.sixty),fmt(g.late),Object.entries(g.levels).map(([level,n])=>level+' × '+n).join(', ')]))
const total=(key:keyof typeof last.days[number])=>last.days.reduce((n,d)=>n+d[key],0)
lines.push('## Ouro e drops por dia','',
  'A razão dos dias 15 a 30 divide as somas do período. O saldo diário desconta as quatro despesas. A coluna de épicos inclui recompensas vinculadas.','')
table(['Dia','Emitido','Upgrades','Reparos','Profissões','Leilão','Queimado','Saldo','Razão','Épicos','Lend. BoE','Lend. BoP'],
  last.days.map((d,i)=>[i+1,d.issued,d.upgrade,d.repair,d.craft,d.fees,burned(d),d.issued-burned(d),fmt(d.issued/burned(d)),d.epic,d.legend,d.bop]))
lines.push('## Totais e hipóteses','',
  '- Drops em 30 dias — '+total('epic')+' épicos, '+total('legend')+' lendários BoE e '+total('bop')+' lendários BoP. A faixa adotada para ganhadores de BoE é 2% a 10% da população.',
  '- Há uma tentativa de lendário a cada '+p.legendEvery+' abates a partir do nível '+p.legendLevel+'. A chance aumenta após '+p.softPity+' tentativas e a de número '+b.pity+' garante o drop.',
  '- O modelo registrou '+total('raids')+' vitórias em raids e '+total('missions')+' metas diárias ou semanais. Os Whales compraram '+total('lots')+' lotes e '+total('boes')+' BoEs. O rake foi de '+total('rake')+' unidades de crédito, fora da queima de ouro.',
  '- F2P e VIP entram duas vezes ao dia por uma hora, com 90 minutos na primeira sessão. O teto offline por intervalo é de 6 ou 24 horas. Whales jogam continuamente. VIP e Whales usam montaria, pet, reciclagem e priorização de upgrades por custo. O modelo contabiliza metas do passe sem resgatar baús ou boosts.',
  '- O simulador sorteia 12 combates por bloco de nível ou sessão e pondera o TTK pelos abates estimados. Sorteia os drops por intervalos geométricos. A simulação agrega coleta, fabricação e trocas, sem simular a capacidade da mochila, a latência ou o tempo de custódia.',
  '- Cada cenário de chefe usa 540 encontros com vida cheia. O grupo abaixo da recomendação usa três peças comuns. O equipado usa doze épicos +10. As raids de referência usam tanque, cura e três DPS. As trajetórias individuais tentam instâncias solo.',
  '- A progressão após 60 exige vitória em instância, uma peça +'+p.minPlus+' e GearScore de '+p.endGear+' por nível. Em rodadas incompletas o dia 30 limita o tempo observado. Apenas rodadas com 300 conclusões são aceitas.',
  '- A fabricação usa '+b.herbCost+' ervas por poção e depende do saldo após reparos e encantamentos. O volume simulado foi de '+total('craft')/b.economy.craft+' poções em 30 dias.',
  '- O modelo pressupõe que os jogadores pagam os reparos quando têm saldo e fabricam poções com as ervas disponíveis. A razão de ouro depende desse comportamento. Liquidez e preços reais exigem telemetria de mercado.',
  '')
writeFileSync('BALANCE_REPORT.md',lines.join('\n'))
