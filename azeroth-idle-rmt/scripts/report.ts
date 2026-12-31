import step from '../reports/phase5-step.json'
import {dailyXPFactor} from '../shared/progression'
import type {Study} from './simulate-and-balance'
import {add,counters,spent,type Row} from './population'
import {b,required} from '../server/combat'

const num=(v:number,digits=0)=>v.toLocaleString('pt-BR',{minimumFractionDigits:digits,maximumFractionDigits:digits})
const percent=(v:number)=>num(v*100,2)+'%'
const total=(days:Row[])=>days.reduce(add,counters())
const ratio=(d:Row)=>d.gold/spent(d)
const mean=(values:number[])=>values.reduce((n,v)=>n+v,0)/values.length
const p90=(values:number[])=>values.sort((a,b)=>a-b)[Math.ceil(values.length*.9)-1]
const day=86400
const days=(seconds:number)=>num(seconds/day,2)
type Player=Study['withTemple']['profiles'][number]['players'][number]
const completed=(p:Player)=>p.eighty>0
const finish=(p:Player)=>p.eighty||30*day
const elapsed=(p:Player)=>finish(p)-p.sixty
const all=(s:Study['withTemple'])=>s.profiles.flatMap(g=>g.players)
function table(header:string,rows:(string|number)[][]){
  return ['| '+header+' |','|'+ '---|'.repeat(header.split('|').length),...rows.map(row=>'| '+row.join(' | ')+' |')].join('\n')
}

export function checks({cfg,withTemple,withoutTemple}:Study){
  const t=cfg.targets,players=all(withTemple)
  function check(label:string,value:number,[low,high]:number[],digits=2){
    return {label,value,display:num(value,digits),goal:low===high?num(low):num(low,digits)+' a '+num(high,digits),ok:value>=low&&value<=high}
  }
  const count=cfg.groups*cfg.profiles.reduce((n,p)=>n+p.size,0)
  const results=[
    check('1–10 · minutos ativos',mean(players.map(p=>p.ten))/60,t.minutesTo10),
    check('60–80 · dias, geral',mean(players.map(elapsed))/day,t.days60to80),
    check('Nível 80 até D30',players.filter(completed).length,[count,count],0)
  ]
  for(const [i,g] of withTemple.profiles.entries()){
    const target=t.daysTo60[g.name as keyof typeof t.daysTo60]
    if(target)results.push(check(g.name+' 1–60 · dias',mean(g.players.map(p=>p.sixty))/day,target))
    results.push(check(g.name+' 60–80 · dias',mean(g.players.map(elapsed))/day,t.days60to80))
    results.push(check(g.name+' · emissão/gasto D15–30',ratio(total(g.days.slice(14))),t.lateGoldRatio,3))
    const diff=mean(withoutTemple.profiles[i].players.map(finish))-mean(g.players.map(finish))
    results.push({label:g.name+' · tempo médio poupado com Templo',value:diff/day,display:days(diff)+' d',goal:'> 0 d',ok:diff>0})
  }
  return results
}

export function report(study:Study){
  const {cfg,live,progression,withTemple,withoutTemple}=study
  const players=all(withTemple),control=all(withoutTemple)
  const month=total(withTemple.daily),late=total(withTemple.daily.slice(14))
  const n=players.length
  const times=[withTemple,withoutTemple].flatMap((run,i)=>run.profiles.map(({name,players:p})=>[
    i?'Sem':'Com',name,p.filter(completed).length+'/'+p.length,num(mean(p.map(v=>v.ten))/60,2),
    days(mean(p.map(v=>v.sixty))),days(mean(p.map(elapsed))),days(mean(p.map(finish))),days(p90(p.map(finish)))
  ]))
  const temple=withTemple.profiles.map(({players:p,days:daily,name},i)=>{
    const d=total(daily),used=p.filter(v=>v.firstRitual>0),baseline=withoutTemple.profiles[i].players
    const gains=p.map((v,j)=>finish(baseline[j])-finish(v))
    return [name,used.length,days(mean(used.map(v=>v.firstRitual))),num(mean(used.map(v=>v.firstLevel)),1),
      num(d.rituals/p.length,1),num(d.temple/p.length),percent(d.bonusXP/d.xp),days(mean(gains)),gains.filter(v=>v>0).length]
  })
  const flows=withTemple.profiles.map(({name,days,players:p})=>{
    const d=total(days),size=p.length
    return [name,...[d.gold,d.potions,d.orbs,d.temple,d.transfer].map(v=>num(v/size)),num(mean(p.map(v=>v.gold))),
      num(ratio(d),3),num(ratio(total(days.slice(14))),3)]
  })
  return `# Fase 5 · Progressão e economia em 30 dias

**${players.filter(completed).length} de ${n} jogadores alcançaram o nível 80 com o Templo.** Sem o ritual, ${control.filter(completed).length} alcançaram o mesmo nível no mês. O tempo médio observado até o nível máximo caiu de ${days(mean(control.map(finish)))} para ${days(mean(players.map(finish)))} dias. O ganho médio observado foi de **${days(mean(control.map(finish))-mean(players.map(finish)))} dias**.

## Efeito da redução gradual

Comparamos a [rodada anterior com corte imediato](reports/phase5-step.json) à redução linear, ambas com Templo, mesma semente, preços e agendas. A última coluna mostra a diferença entre as médias sem arredondamento prévio. O tempo de 1 a 60 permanece igual porque a redução começa no nível ${progression.fatigueLevel}.

${table('Perfil | 60–80 com corte (dias) | 60–80 gradual (dias) | Horas poupadas',withTemple.profiles.map(({name,players:p})=>{
  const previous=mean(step.withTemple.profiles.find(g=>g.name===name)!.players.map(elapsed))
  const current=mean(p.map(elapsed))
  return [name,days(previous),days(current),num((previous-current)/3600,2)]
}))}

Com a nova curva, ${players.filter(p=>p.firstRitual).length} contas usaram o Templo antes do limite, num total de ${num(month.rituals)} rituais. Os preços de suprimentos e a taxa de ${num(live.temple)} de ouro permaneceram iguais nas duas execuções atuais.

## Metas de progressão

${table('Indicador | Referência | Resultado | Avaliação',checks(study).map(t=>[t.label,t.goal,t.display,t.ok?'Atingida':'Fora da faixa']))}

As [metas da Fase 4](reports/phase4-balance.md) se aplicam às médias, com conclusão individual até o dia 30. A referência de 1–60 abrange F2P e VIP. Mantivemos também a faixa econômica de 1,03 a 1,18 por perfil. A comparação de tempo poupado é um teste adicional da Fase 5.

## Com e sem o Templo

${table('Templo | Perfil | Nv. 80 | 1–10 min | 1–60 dias | 60–80 dias | 1–80 dias | P90 1–80 dias',times)}

O relógio inclui as ausências. Para trajetórias incompletas, o tempo observado termina no dia 30. A coluna de conclusão indica quem realmente chegou. Essa convenção limita a economia de tempo observada quando o controle ainda estava progredindo. O P90 é o percentil 90 do tempo observado.

${table('Perfil | Usuários | Dia médio do 1º ritual | Nível médio do 1º ritual | Rituais por jogador | Ouro por jogador | XP adicional / XP ganho | Dias poupados | Chegaram antes',temple)}

Os pares usam o mesmo perfil, agenda e sementes. O controle não paga a taxa e pode manter os heróis elegíveis até a próxima limpeza da Box. A diferença de tempo inclui os efeitos dessas decisões e as mudanças de equipe e rota. A parcela de XP adicional mede apenas o acréscimo direto nos abates beneficiados, já com arredondamento. O bônus de 35% dura quatro horas de relógio por ritual. A ativação só ocorre durante visitas. Ao sair, o jogador pode acumular até 12 horas para cobrir o primeiro segundo de combate creditado. Por exemplo, em 11 horas de ausência, o servidor credita as últimas seis ao F2P. Um bônus isolado de quatro horas expiraria antes do primeiro abate.

## Curva aplicada pelo servidor

${table('Nível atual | Abates equivalentes sem bônus | XP até o próximo nível',progression.killsByLevel.map(([level,kills])=>[level,num(kills),num(required(level))]))}

Entre os pontos da tabela, o servidor interpola linearmente os abates equivalentes e multiplica pelo XP base do nível (${b.xpKill[0]} + ${b.xpKill[1]} × nível). A partir do nível ${progression.fatigueLevel}, os primeiros ${num(progression.fullKills)} abates que rendem XP por dia UTC pagam o valor integral. Nos ${num(progression.taperKills)} seguintes, a fração da XP base cai linearmente até ${percent(progression.tail)} e permanece nesse piso pelo restante do dia. O contador reinicia à meia-noite UTC e segue a hora de cada abate offline. A regra é igual para todos os perfis. O Templo multiplica o ganho após a redução e antes do arredondamento.

### XP por abate a partir do nível ${progression.fatigueLevel}

${table('Abate do dia | Fração da base | XP sem Templo | XP com Templo',[0,1,...[1,2,3,4].map(i=>Math.round(progression.taperKills*i/4))].map(offset=>{
  const kill=progression.fullKills+offset
  const factor=dailyXPFactor(kill,progression)
  const gain=(b.xpKill[0]+b.xpKill[1]*progression.fatigueLevel)*factor
  return [num(kill),percent(factor),Math.round(gain),Math.round(gain*(1+b.temple.bonus))]
}))}

A tabela usa o nível ${progression.fatigueLevel} como exemplo. O arredondamento para XP inteira pode dar o mesmo ganho em abates consecutivos. Em relação ao corte imediato, completar a transição acrescenta o equivalente a ${num((progression.taperKills-1)*(1-progression.tail)/2,2)} abates de XP integral, antes de bônus e arredondamento, mantendo o nível fixo.

A redução limita a vantagem de jogar 24 horas seguidas. Os abates no teto da zona continuam gerando ouro e oportunidades de captura sem consumir a franquia de XP. O ritual fica indisponível ao atingir o nível 80. Os coeficientes de dano, vida, captura e preços foram preservados.

## Ouro por jogador

${table('Perfil | Emitido | Poções | Orbes | Templo | Lotes líquidos | Saldo D30 | Razão mensal | Razão D15–30',flows)}

A população gerou ${num(month.gold)}, gastou ${num(spent(month))} e reteve ${num(month.gold-spent(month))} de ouro. A razão entre emissão e gasto de D15 a D30 foi ${num(ratio(late),3)}. As ${num(month.lots)} transferências de lotes conservam o ouro total. O Templo respondeu por ${percent(month.temple/spent(month))} dos gastos. As razões usam somas sem arredondamento.

${table('Perfil | Abates | Recuos | Poções usadas | Orbes usados | Capturas | Nota ≥ 7 | Almas sem espaço | Tempo sem poção',withTemple.profiles.map(g=>{
    const d=total(g.days)
    return [g.name,...[d.kills,d.wipes,d.used,d.attempts,d.drops,d.eligible,d.full].map(v=>num(v/g.players.length)),percent(d.empty/d.ticks)]
  }))}

As quantidades são médias por jogador. O tempo sem poção conta segundos de combate sem estoque dividido pelo tempo processado, incluindo repouso. Em média houve ${num(month.combat/month.kills,2)} segundos de combate por abate, incluindo ataques de tentativas perdidas. A meta histórica de 3 a 6 segundos se referia ao tempo para matar em encontros amostrados. Esta rodada calibra XP e preserva o combate.

## Fluxo diário com Templo

${table('Dia | Gerado | Poções | Orbes | Templo | Líquido | Rituais | Capturas | XP adicional',withTemple.daily.map((d,i)=>[i+1,...[d.gold,d.potions,d.orbs,d.temple,d.gold-spent(d),d.rituals,d.drops,d.bonusXP].map(v=>num(v))]))}

## Método e limites

- **npm run simulate** reproduz as duas rodadas com Node 22. A [configuração](scripts/phase5-scenario.json) usa semente ${cfg.seed}, ${cfg.groups} grupos de sete F2P, dois VIP e um Whale. Os [dados](reports/phase5.json) trazem os marcos individuais, a curva e os fluxos por dia e perfil. Os [dados anteriores](reports/phase5-prices.json) permitem consultar a rodada de preços.
- Cada jogador começa com o recruta, sem ouro, com os estoques iniciais. O motor executa cada segundo creditado, com sorteios separados para encontros e capturas. F2P e VIP entram duas vezes por dia por uma hora, com 90 minutos na primeira sessão. Limite por ausência de ${b.offlineHours.free}h no F2P e ${b.offlineHours.vip}h no VIP. O Whale tem VIP, joga continuamente e tenta comprar um lote diário de ${num(cfg.lot)} de ouro de um F2P em rodízio, com orçamento inicial de ${num(cfg.whaleCredits)} unidades de crédito.
- A cada ${cfg.visitMinutes} minutos online e antes de sair, a conta completa o estoque conforme o saldo, primeiro poções e depois orbes, visando ${cfg.potionStockPerHour} e ${cfg.orbStockPerHour} unidades por hora. Auto-poção a 70% com o maior tier da faixa. Orbes comuns até o nível 19, grandes até 49, ultra a partir de 50 e mestre para Whales a partir de 76.
- A equipe prioriza ataque, velocidade e vida. O jogador libera excedentes, mantém até 30 heróis quando possível e preserva recruta, equipe e astrais. O ritual usa dez reservas com nota mínima ${b.temple.minScore.toFixed(2)} quando houver saldo e a duração atual for insuficiente. A viagem ocorre na visita seguinte ao teto local, fora do repouso. A rota usa os índices ${cfg.route.join(', ')}.
- A simulação pressupõe gestão frequente da Box. Não inclui mercado de heróis, resgates do passe, eventos ou telemetria real. Acompanhe o uso do Templo, os abandonos após a redução diária de XP e as perdas por Box cheia em produção.
`
}
