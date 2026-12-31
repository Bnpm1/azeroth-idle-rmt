import type {DB} from './db'

// One SQLite snapshot keeps ledger and account comparisons consistent with concurrent sales.
export function reconcile(db:DB){
  return db.transaction(()=>{
    const problems:{kind:string,ref:string|number}[]=[]
    function inspect(kind:string,query:string){
      for(const row of db.prepare<[],{ref:string|number}>(query).iterate()) problems.push({kind,ref:row.ref})
    }
    if(db.pragma('quick_check',{simple:true})!=='ok') problems.push({kind:'sqlite',ref:0})
    inspect('foreign_key','SELECT rowid ref FROM pragma_foreign_key_check')
    inspect('missing_wallet','SELECT id ref FROM users WHERE NOT EXISTS(SELECT 1 FROM wallets WHERE user=users.id)')
    inspect('hash',`SELECT id ref FROM transaction_logs l WHERE
      hash<>log_hash(previous,user,at_ms,action,details) OR
      previous<>coalesce((SELECT hash FROM transaction_logs WHERE id<l.id ORDER BY id DESC LIMIT 1),'')`)
    inspect('ledger',`
      WITH sums AS (SELECT user,
        sum(coalesce(json_extract(details,'$.delta.gold'),0)
          +CASE action WHEN 'rewards' THEN coalesce(json_extract(details,'$.gold'),0)
                       WHEN 'enchant' THEN -json_extract(details,'$.result.cost') ELSE 0 END) gold,
        sum(coalesce(json_extract(details,'$.delta.gems'),0)) gems,
        sum(coalesce(json_extract(details,'$.delta.credits'),0)) credits,
        sum(coalesce(json_extract(details,'$.delta.escrow'),0)) escrow,
        sum(coalesce(json_extract(details,'$.delta.heldGold'),0)) heldGold
        FROM transaction_logs GROUP BY user)
      SELECT w.user ref FROM wallets w LEFT JOIN sums s USING(user)
      WHERE w.gold<>coalesce(s.gold,0) OR w.credits<>coalesce(s.credits,0)
        OR w.gems<>coalesce(s.gems,0) OR w.escrow<>coalesce(s.escrow,0)
        OR w.heldGold<>coalesce(s.heldGold,0)`)
    inspect('reserve',`
      WITH obligations AS (
        SELECT bidder user,CASE WHEN currency='credits' THEN bid ELSE 0 END credits,
          CASE WHEN currency='gold' THEN bid ELSE 0 END gold FROM auctions WHERE bidder IS NOT NULL
        UNION ALL SELECT user,amount,0 FROM holds
        UNION ALL SELECT seller,0,lot FROM auctions WHERE lot>0
        UNION ALL SELECT user,amount,0 FROM withdrawals WHERE state IN ('processing','pending'))
      SELECT w.user ref FROM wallets w LEFT JOIN obligations o USING(user)
      GROUP BY w.user HAVING w.escrow<>coalesce(sum(o.credits),0) OR w.heldGold<>coalesce(sum(o.gold),0)`)
    inspect('auction',`SELECT a.id ref FROM auctions a JOIN heroes i ON i.id=a.item
      WHERE a.itemVersion<>i.version OR a.seller<>i.user OR i.locked<>0 OR i.position IS NOT NULL
        OR json_extract(i.data,'$.species')<0 OR a.seller=a.bidder OR (a.bidder IS NULL)<>(a.bid=0)`)
    inspect('payment',`
      WITH deposits AS (SELECT json_extract(details,'$.ref') id,user,
        json_extract(details,'$.delta.credits') credits,json_extract(details,'$.delta.gems') gems
        FROM transaction_logs WHERE action='deposit')
      SELECT p.id ref FROM payments p LEFT JOIN deposits d USING(id)
        GROUP BY p.id HAVING count(d.id)<>(p.state='paid') OR
        (p.state='paid' AND (d.user<>p.user OR d.credits<>p.credits OR d.gems<>p.gems OR p.intent IS NULL))
      UNION ALL SELECT d.id FROM deposits d LEFT JOIN payments p USING(id) WHERE p.id IS NULL`)
    inspect('withdrawal',`SELECT w.id ref FROM withdrawals w LEFT JOIN transaction_logs l
      ON l.user=w.user AND l.action IN ('withdrawal_request','withdrawal_rejected','withdrawal_paid')
        AND json_extract(l.details,'$.ref')=w.id
      GROUP BY w.id HAVING count(*) FILTER (WHERE l.action='withdrawal_request')<>1
        OR count(*) FILTER (WHERE l.action='withdrawal_paid')<>(w.state='paid')
        OR count(*) FILTER (WHERE l.action='withdrawal_rejected')<>(w.state='rejected')
        OR (w.state='paid' AND w.proof IS NULL)`)
    const totals=db.prepare<[],{accounts:number,credits:number,gems:number,gold:number,heldGold:number,escrow:number}>(`
      SELECT count(*) accounts,total(credits) credits,total(gems) gems,total(gold) gold,
        total(heldGold) heldGold,total(escrow) escrow FROM wallets`).get()!
    return {ok:!problems.length,totals,problems}
  })()
}
