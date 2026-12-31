import Database from 'better-sqlite3'
import {mkdirSync,mkdtempSync,chmodSync} from 'node:fs'
import {join} from 'node:path'
import {reconcile} from '../server/reconcile'
const root=process.env.BACKUP_DIR??'backups'
const db=new Database(process.env.DB_PATH??'game.sqlite',{readonly:true,fileMustExist:true})
try{
  mkdirSync(root,{recursive:true,mode:0o700})
  const output=join(mkdtempSync(join(root,Date.now()+'-')),'game.sqlite')
  await db.backup(output)
  chmodSync(output,0o600)
  const copy=new Database(output,{readonly:true,fileMustExist:true})
  try{
    const integrity=copy.pragma('integrity_check',{simple:true})
    const result=reconcile(copy)
    console.log(JSON.stringify({output,integrity,...result},null,2))
    if(!result.ok||integrity!=='ok') process.exitCode=1
  }finally{copy.close()}
}finally{db.close()}
