import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {readFileSync,readdirSync} from 'node:fs'

const heroDir=new URL('./public/sprites/heroes/',import.meta.url)
const sprites=readdirSync(heroDir).filter(name=>/^\d+\.png$/.test(name))

// Existing 48×48 portraits have a separate animated version. Any new
// four-by-five sheet takes precedence over those legacy assets.
const spritePaths=Object.fromEntries(sprites.map(name=>{
  const file=readFileSync(new URL(name,heroDir))
  const legacy=file.length>=24&&file.readUInt32BE(16)===48&&file.readUInt32BE(20)===48
  return [name.slice(0,-4),'/sprites/'+(legacy?'pixel/':'heroes/')+name]
}))

export default defineConfig({
  define:{__SPRITE_PATHS__:JSON.stringify(spritePaths)},
  root:'client',
  plugins:[react(),{
    name:'hero-sprites',
    configureServer(server){
      server.middlewares.use('/sprites/heroes',(req,res,next)=>{
        const name=req.url?.split('?')[0].slice(1)
        if(!name||!sprites.includes(name))return next()
        res.setHeader('Content-Type','image/png')
        res.end(readFileSync(new URL(name,heroDir)))
      })
    },
    generateBundle(){
      for(const name of sprites)this.emitFile({
        type:'asset',fileName:'sprites/heroes/'+name,source:readFileSync(new URL(name,heroDir))
      })
    }
  }],
  build:{outDir:'../dist',emptyOutDir:true},
  server:{proxy:{
    '/api':'http://localhost:3000',
    '/ws':{target:'ws://localhost:3000',ws:true}
  }}
})
