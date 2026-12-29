import {chromium,webkit} from '@playwright/test'
import fs from 'node:fs'
const b=await (process.env.WEBKIT?webkit:chromium).launch(),out=process.env.OUT||'.local/shots/'
fs.mkdirSync(out,{recursive:true})
const p=await b.newPage({viewport:{width:1440,height:900}})
p.setDefaultTimeout(12500)
p.on('pageerror',e=>console.log(e.message))
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,140))})
const button=name=>p.getByRole('button',{name,exact:typeof name==='string'})
async function shots(scene){
 for(const [width,height] of [[1440,900],[390,844],[360,800],[1366,768]]){
 await p.setViewportSize({width,height})
 await p.waitForTimeout(540)
 await p.screenshot({path:out+scene+'-'+width+'.png'})
 }
 await p.setViewportSize({width:1440,height:900})
 console.log(scene,(await p.locator('body').innerText()).slice(0,100))
}
try{
await p.goto(process.env.BASE||'http://127.0.0.1:5173')
await button('Entrar').waitFor()
await shots('torre')
await button('Entrar').click()
await button('Elevador').waitFor()
await shots('salao')
await button('Elevador').click()
await button(/Meu apartamento/).click()
await button('Computador').waitFor()
await shots('ape')
await button('Elevador').click()
await button(/Abrir estúdio/).click()
await p.getByLabel('Nome da empresa').fill('Estúdio Ipê')
await button('Fundar empresa').click()
await button(/Estúdio Ipê/).click()
await button('Mural').waitFor()
await p.waitForTimeout(1900)
await shots('estudio')
}finally{await b.close()}
