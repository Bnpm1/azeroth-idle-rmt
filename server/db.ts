import {teamLimit} from '../shared/data/balance-config.json'
import {move,audit} from './ledger'
import {createHash} from 'node:crypto'
import Database from 'better-sqlite3'

export type DB = Database.Database
export function openDB(file = ':memory:') {
  const db = new Database(file)
  db.function('log_hash',(previous,user,time,action,details)=>createHash('sha256')
    .update(JSON.stringify([previous,user,time,action,details])).digest('hex'))
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.pragma('synchronous = FULL')
  db.pragma('recursive_triggers = ON')
  db.exec(`
    CREATE TABLE IF NOT EXISTS users(
      id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'USER' CHECK(role IN ('USER','ADMIN')),
      last_ms INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS wallets(
      user INTEGER PRIMARY KEY REFERENCES users, gold INTEGER NOT NULL DEFAULT 0 CHECK(gold>=0),
      gems INTEGER NOT NULL DEFAULT 0 CHECK(gems>=0), credits INTEGER NOT NULL DEFAULT 0 CHECK(credits>=0),
      escrow INTEGER NOT NULL DEFAULT 0 CHECK(escrow>=0), version INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS vip(user INTEGER PRIMARY KEY REFERENCES users, expires_ms INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS battle_pass(user INTEGER REFERENCES users, season INTEGER, xp INTEGER DEFAULT 0,
      premium INTEGER DEFAULT 0, claimed TEXT DEFAULT '[]', PRIMARY KEY(user,season));
    CREATE TABLE IF NOT EXISTS transaction_logs(
      id INTEGER PRIMARY KEY, user INTEGER NOT NULL REFERENCES users, at_ms INTEGER NOT NULL,
      action TEXT NOT NULL, details TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS latest_command ON transaction_logs(user,id) WHERE action<>'rewards';
    CREATE TRIGGER IF NOT EXISTS immutable_update BEFORE UPDATE ON transaction_logs
      BEGIN SELECT RAISE(ABORT,'immutable'); END;
    CREATE TRIGGER IF NOT EXISTS immutable_delete BEFORE DELETE ON transaction_logs
      BEGIN SELECT RAISE(ABORT,'immutable'); END;
  `)
  db.transaction(()=>{
    // Preserve existing accounts when migrating a phase 1/2 database.
    const add=(table:string,name:string,definition:string)=>{
      const columns=db.prepare<[],{name:string}>('PRAGMA table_info('+table+')').all()
      if(!columns.some(c=>c.name===name)) db.exec('ALTER TABLE '+table+' ADD COLUMN '+name+' '+definition)
    }
    for(const table of ['battle_pass','vip']) add(table,'version','INTEGER NOT NULL DEFAULT 0')
    add('wallets','heldGold','INTEGER NOT NULL DEFAULT 0 CHECK(heldGold>=0)')
    add('users','revision','INTEGER NOT NULL DEFAULT 0')
    add('users','banned','INTEGER NOT NULL DEFAULT 0')
    add('users','perks',`TEXT NOT NULL DEFAULT '{}'`)

    add('transaction_logs','previous',"TEXT NOT NULL DEFAULT ''")
    add('transaction_logs','hash',"TEXT NOT NULL DEFAULT ''")
    if(db.prepare("SELECT 1 FROM transaction_logs WHERE hash='' LIMIT 1").get()){
      db.exec('DROP TRIGGER immutable_update')
      for(const {id} of db.prepare<[],{id:number}>("SELECT id FROM transaction_logs WHERE hash='' ORDER BY id").all()){
        db.prepare(`UPDATE transaction_logs SET previous=@prev,hash=log_hash(@prev,user,at_ms,action,details)
          WHERE id=@id`).run({id,prev:db.prepare('SELECT hash FROM transaction_logs WHERE id<? ORDER BY id DESC LIMIT 1').pluck().get(id)??''})
      }
      db.exec("CREATE TRIGGER immutable_update BEFORE UPDATE ON transaction_logs BEGIN SELECT RAISE(ABORT,'immutable'); END")
    }
    const legacy=!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='inventory'").get()
    if(legacy){
      for(const table of ['auctions','inventory','heroes','zones','professions','dungeons']){
        if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table))
          db.exec('ALTER TABLE '+table+' RENAME TO legacy_'+table)
      }
      db.exec('DROP INDEX IF EXISTS expirations')
    }
    db.exec(`
      CREATE TABLE IF NOT EXISTS hunts(user INTEGER PRIMARY KEY REFERENCES users,
        state TEXT NOT NULL CHECK(json_valid(state)),version INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS heroes(id INTEGER PRIMARY KEY AUTOINCREMENT,user INTEGER NOT NULL REFERENCES users,
        data TEXT NOT NULL CHECK(json_valid(data)),hp INTEGER NOT NULL CHECK(hp>=0),
        position INTEGER CHECK(position BETWEEN 0 AND ${teamLimit-1}),locked INTEGER NOT NULL DEFAULT 0,
        version INTEGER NOT NULL DEFAULT 0,UNIQUE(user,position));
      CREATE INDEX IF NOT EXISTS box ON heroes(user);
      CREATE UNIQUE INDEX IF NOT EXISTS recruit ON heroes(user) WHERE json_extract(data,'$.species')=-1;
      CREATE TRIGGER IF NOT EXISTS permanent BEFORE UPDATE OF data ON heroes
        BEGIN SELECT RAISE(ABORT,'immutable'); END;
      CREATE TRIGGER IF NOT EXISTS collection_insert AFTER INSERT ON heroes
        BEGIN UPDATE users SET revision=revision+1 WHERE id=NEW.user; END;
      CREATE TRIGGER IF NOT EXISTS collection_update AFTER UPDATE OF version,user ON heroes
        BEGIN UPDATE users SET revision=revision+1 WHERE id IN (OLD.user,NEW.user); END;
      CREATE TRIGGER IF NOT EXISTS collection_delete AFTER DELETE ON heroes
        BEGIN UPDATE users SET revision=revision+1 WHERE id=OLD.user; END;
      -- Legacy teams may have a sixth slot. Keep the sole survivor active
      -- when all the first five are down so the next combat tick has a front.
      UPDATE heroes SET position=NULL,version=version+1
      WHERE position=${teamLimit-1} AND user IN (
        SELECT user FROM heroes WHERE position IS NOT NULL GROUP BY user
        HAVING max(position)>=${teamLimit} AND min(CASE WHEN hp>0 THEN position END)>=${teamLimit}
      );
      UPDATE heroes SET position=CASE WHEN hp>0 AND NOT EXISTS(
        SELECT 1 FROM heroes active WHERE active.user=heroes.user AND active.position<${teamLimit} AND active.hp>0
      ) THEN ${teamLimit-1} ELSE NULL END,version=version+1 WHERE position>=${teamLimit};
      CREATE TRIGGER IF NOT EXISTS team_insert BEFORE INSERT ON heroes WHEN NEW.position>=${teamLimit}
        BEGIN SELECT RAISE(ABORT,'team limit'); END;
      CREATE TRIGGER IF NOT EXISTS team_update BEFORE UPDATE OF position ON heroes WHEN NEW.position>=${teamLimit}
        BEGIN SELECT RAISE(ABORT,'team limit'); END;
      CREATE TABLE IF NOT EXISTS auctions(id INTEGER PRIMARY KEY,seller INTEGER REFERENCES users,
        item INTEGER UNIQUE REFERENCES heroes,price INTEGER CHECK(price>0),
        currency TEXT CHECK(currency IN ('gold','credits')),expires_ms INTEGER,version INTEGER DEFAULT 0,
        lot INTEGER DEFAULT 0,bidder INTEGER REFERENCES users,bid INTEGER DEFAULT 0,buyout INTEGER,itemVersion INTEGER DEFAULT 0);
    `)
    add('heroes','bond','INTEGER NOT NULL DEFAULT 0 CHECK(bond>=0)')
    add('heroes','battles','INTEGER NOT NULL DEFAULT 0 CHECK(battles>=0)')
    db.exec(`
      CREATE TRIGGER IF NOT EXISTS bond_transfer AFTER UPDATE OF user ON heroes
        WHEN OLD.user<>NEW.user BEGIN UPDATE heroes SET bond=0,battles=0 WHERE id=NEW.id; END;
      CREATE TABLE IF NOT EXISTS guilds(
        id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL UNIQUE COLLATE NOCASE,
        leader INTEGER NOT NULL REFERENCES users,gold INTEGER NOT NULL DEFAULT 0 CHECK(gold>=0),
        version INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS guild_members(
        user INTEGER PRIMARY KEY REFERENCES users,guild INTEGER NOT NULL REFERENCES guilds,
        donated INTEGER NOT NULL DEFAULT 0 CHECK(donated>=0));
      CREATE INDEX IF NOT EXISTS guild_roster ON guild_members(guild);
      CREATE TABLE IF NOT EXISTS expeditions(
        day INTEGER NOT NULL,scope INTEGER NOT NULL,user INTEGER NOT NULL REFERENCES users,
        damage INTEGER NOT NULL,PRIMARY KEY(day,scope,user));
      CREATE TABLE IF NOT EXISTS weekly_hunts(
        week INTEGER NOT NULL,user INTEGER NOT NULL REFERENCES users(id),guild INTEGER NOT NULL,
        damage INTEGER NOT NULL CHECK(damage>0),PRIMARY KEY(week,user));
      CREATE INDEX IF NOT EXISTS hunts_by_guild ON weekly_hunts(guild,week);
      CREATE TABLE IF NOT EXISTS encounters(
        day INTEGER NOT NULL,scope INTEGER NOT NULL,damage INTEGER NOT NULL,version INTEGER NOT NULL,
        PRIMARY KEY(day,scope));
    `)
    if(legacy){
      add('legacy_auctions','lot','INTEGER DEFAULT 0')
      add('legacy_auctions','bidder','INTEGER REFERENCES users')
      add('legacy_auctions','bid','INTEGER DEFAULT 0')
      add('legacy_auctions','buyout','INTEGER')
      db.exec(`INSERT INTO auctions(id,seller,price,currency,expires_ms,version,lot,bidder,bid,buyout)
        SELECT id,seller,price,currency,expires_ms,version,lot,bidder,bid,buyout FROM legacy_auctions WHERE lot>0`)
      for(const a of db.prepare<[],{id:number,seller:number,bidder:number|null,bid:number,currency:string}>(
        'SELECT * FROM legacy_auctions WHERE lot=0').all()){
        if(a.bidder)move(db,a.bidder,a.currency==='gold'?{heldGold:-a.bid,gold:a.bid}:{escrow:-a.bid,credits:a.bid},'release',a.id)
        audit(db,a.seller,'legacy_cancel',{id:a.id})
      }
      db.prepare('UPDATE users SET last_ms=?').run(Date.now())
    }
    db.exec(`
      CREATE TABLE IF NOT EXISTS holds(id INTEGER PRIMARY KEY,user INTEGER REFERENCES users,amount INTEGER,until INTEGER);
      CREATE INDEX IF NOT EXISTS maturity ON holds(until);
      CREATE TABLE IF NOT EXISTS event_history(at INTEGER PRIMARY KEY,xp INTEGER,drops INTEGER);
      CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,xp INTEGER,drops INTEGER);
      INSERT OR IGNORE INTO events VALUES(1,1,1);
      CREATE TABLE IF NOT EXISTS coupons(code TEXT PRIMARY KEY,gems INTEGER);
      CREATE TABLE IF NOT EXISTS redemptions(code TEXT REFERENCES coupons,user INTEGER REFERENCES users,PRIMARY KEY(code,user));
      CREATE VIEW IF NOT EXISTS rmt_wallets AS SELECT user,credits available_balance,escrow escrow_balance,version FROM wallets;
      CREATE INDEX IF NOT EXISTS expirations ON auctions(expires_ms);
      CREATE TABLE IF NOT EXISTS requests(
        user INTEGER NOT NULL REFERENCES users, key TEXT NOT NULL, payload TEXT NOT NULL,
        response TEXT NOT NULL, PRIMARY KEY(user,key));
      CREATE TABLE IF NOT EXISTS payments(
        id TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users,
        cents INTEGER NOT NULL CHECK(cents>0), credits INTEGER NOT NULL, gems INTEGER NOT NULL,
        state TEXT NOT NULL CHECK(state IN ('creating','open','paid','expired')),
        session TEXT UNIQUE, intent TEXT UNIQUE, url TEXT, created INTEGER NOT NULL,
        version INTEGER NOT NULL DEFAULT 0, UNIQUE(user,id));
      CREATE TABLE IF NOT EXISTS payment_events(
        id TEXT PRIMARY KEY, payment TEXT NOT NULL REFERENCES payments, created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS withdrawals(
        id INTEGER PRIMARY KEY AUTOINCREMENT, user INTEGER NOT NULL REFERENCES users,
        amount INTEGER NOT NULL CHECK(amount>0), cents INTEGER NOT NULL CHECK(cents>0),
        pix TEXT NOT NULL, created INTEGER NOT NULL, admin INTEGER REFERENCES users,
        state TEXT NOT NULL CHECK(state IN ('pending','processing','paid','rejected')),
        proof TEXT UNIQUE, version INTEGER NOT NULL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS orders_by_user ON payments(user,created);
      CREATE INDEX IF NOT EXISTS withdrawals_by_user ON withdrawals(user,created);
    `)
    add('withdrawals','method',"TEXT NOT NULL DEFAULT 'pix'")
    add('withdrawals','fee','INTEGER NOT NULL DEFAULT 0')
    add('payments','provider',"TEXT NOT NULL DEFAULT 'stripe'")
    db.exec(`
      CREATE TABLE IF NOT EXISTS processed_webhooks(idempotency_key TEXT PRIMARY KEY,payment TEXT REFERENCES payments);
      INSERT OR IGNORE INTO processed_webhooks SELECT id,payment FROM payment_events;
    `)
  }).immediate()
  return db
}
