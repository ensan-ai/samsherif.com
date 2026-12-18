import {getChatGPTUser} from './chatgpt-auth'
import {env} from 'cloudflare:workers'
import {seed} from './data'
export const db=()=>env.DB!
export async function identity(){
 const user=await getChatGPTUser()
 const hash=user?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user.email.toLowerCase())))).map(n=>n.toString(16).padStart(2,'0')).join(''):''
 return {user,owner:false}
}
export function trusted(req:Request){return req.headers.get('x-sam-action')==='edit'&&(!req.headers.get('origin')||req.headers.get('origin')===new URL(req.url).origin)}
export async function state(){
 const {user,owner}=await identity()
 const row=await db().prepare("select * from records where id='site'").first<any>()
 const data=row?JSON.parse(row.body):structuredClone(seed)
 if(!owner)data.items=data.items.filter((i:any)=>!i.draft)
 const subscribed=user?!!await db().prepare("select id from readers where id=?").bind(user.userId).first():false
 return {data,owner,email:user?.email||'',subscribed,rev:row?.rev||0,mail:!!((env as any).RESEND_API_KEY&&(env as any).MAIL_FROM)}
}
