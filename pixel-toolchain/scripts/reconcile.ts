import Database from 'better-sqlite3'
import {reconcile} from '../server/reconcile'
const db=new Database(process.env.DB_PATH??'game.sqlite',{readonly:true,fileMustExist:true})
try{
  const result=reconcile(db)
  console.log(JSON.stringify(result,null,2))
  if(!result.ok) process.exitCode=1
}finally{db.close()}
