import {state,identity,trusted,db} from '../../server'
import {env} from 'cloudflare:workers'
import {z} from 'zod'
export const dynamic='force-dynamic'
const txt=z.string().max(10000),link=z.string().max(2048).refine(s=>!s||/^https:\/\/[^\s]+$/i.test(s)&&URL.canParse(s)),media=z.union([link,z.string().regex(/^\/(?:[\w.-]+|api\/media\?id=[a-f0-9-]+)$/)])
const schema=z.object({band:z.object({visible:z.boolean(),speed:z.number().min(15).max(100),hidden:z.array(z.string().max(50)).max(150)}).optional(),title:txt.min(1),intro:txt,introAr:txt,role:txt,roleAr:txt,accent:z.string().regex(/^#[0-9a-f]{6}$/i),instagram:link,contact:link,poster:media,video:media,auto:z.boolean(),rows:z.array(z.enum(["tools","guides","projects"])).max(3),items:z.array(z.object({title:txt.min(1),ar:txt,desc:txt,arDesc:txt,kind:z.enum(['tools','guides','projects','about','news']),id:z.string().regex(/^[a-z0-9-]{1,80}$/),slide:z.number().int().min(0).max(999),image:media,url:link,reel:link.refine(s=>!s||/^https:\/\/(www\.)?instagram.com\//i.test(s)),prompt:txt,draft:z.boolean()})).max(1200)})
const out=(p:any,status=200)=>Response.json(p,{status,headers:{'Cache-Control':'private,no-store'}})
export async function GET(){return out(await state())}
export async function POST(req:Request){
 const {user,owner}=await identity()
 if(!user||!trusted(req))return out({error:'Sign in required'},403)
 const p:any=await req.json()
 if(p.action==='subscribe'){
 if(p.enabled===true)await db().prepare('INSERT OR REPLACE INTO readers VALUES (?,?,?,?)').bind(user.userId,user.email,p.lang==='ar'?'ar':'en',Date.now()).run()
 else await db().prepare('DELETE FROM readers WHERE id=?').bind(user.userId).run()
 return out({subscribed:p.enabled===true})
 }
 if(!owner)return out({error:'Owner only'},403)
 const current=await state()
 if(p.action==='notify'){
 if(!current.mail)return out({error:'Configure RESEND_API_KEY and MAIL_FROM'},400)
 const item=current.data.items.find((x:any)=>x.id===p.id&&!x.draft)
 if(!item)return out({error:'Publish first'},400)
 const results=await db().prepare('SELECT * FROM readers ORDER BY id LIMIT 41').all<any>()
 if(results.results.length>40)return out({error:'Use a bulk email provider for more than 40 readers.'},400)
 let sent=0
 const base=new URL(req.url).origin
 for(const reader of results.results){
 const ar=reader.lang==='ar',title=(ar&&item.ar)||item.title
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+(env as any).RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':item.id+'-'+p.rev+'-'+reader.id},body:JSON.stringify({from:(env as any).MAIL_FROM,to:[reader.email],subject:'Sam Sherif | '+title,text:title+'\n\n'+((ar&&item.arDesc)||item.desc)+'\n'+base+'/'+item.kind+'?lang='+reader.lang+'&item='+item.id+'\n\nManage subscription / إلغاء الاشتراك\n'+base+'/?account=1&lang='+reader.lang})})
 if(r.ok)sent++
 }
 return out({sent,total:results.results.length})
 }
 const parsed=schema.safeParse(p.data)
 if(!parsed.success)return out({error:'Check '+parsed.error.issues[0].path.join('.')+' · use HTTPS links and Instagram reel URLs.'},400)
 const body=JSON.stringify(parsed.data)
 if(body.length>1400000||new Set(parsed.data.items.map(x=>x.id)).size!==parsed.data.items.length)return out({error:'Check content size and duplicate IDs'},400)
 if(current.rev!==p.rev)return out({error:'Another edit was saved. Reload before saving.'},409)
 const result=await (p.rev?db().prepare("update records set body=?,rev=rev+1 where id='site' and rev=?").bind(body,p.rev):db().prepare("insert or ignore into records values('site',?,1)").bind(body)).run()
 return result.meta.changes?out({rev:p.rev+1}):out({error:'Refresh before editing'},409)
}
