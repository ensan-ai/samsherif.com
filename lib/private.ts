import {community} from './community'
import {studio} from './content/studio'
import {authorize,provider,type Config} from './auth/provider'
import {guarded,protect,reply} from './auth/gateway'
import {account} from './auth/account'
import avatars from '../public/avatars/catalog.json'
export function privateRoute(req:Request,env:Config){
 const path=new URL(req.url).pathname
 if(!/^\/api\/(auth|me|avatars|studio|submissions|imports)(\/|$)/.test(path))return
 return guarded(async()=>{
  const db=env.DB!
  if(path==='/api/avatars'){
   const ids=(await db.prepare('SELECT id FROM avatar_catalog WHERE active=1').all()).results.map(x=>x.id)
   return reply(avatars.avatars.filter(a=>ids.includes(a.id)))
  }
  if(path.startsWith('/api/auth/')){
   const auth=provider(env)
   if(!auth)return reply({error:'disabled'},503)
   if(!['/api/auth/sign-in/social','/api/auth/callback/google','/api/auth/sign-out','/api/auth/get-session'].includes(path))return reply({},404)
   return auth.handler(req)
  }
  if(path==='/api/submissions'&&req.method==='GET')return community(db,req)
  await protect(req,db)
  const actor=await authorize(req,env)
  if(path.includes('/submissions')||path.includes('/reactions/'))return community(db,req,actor)
  if(path.startsWith('/api/studio/'))return studio(db,req,actor)
  return account(db,req,actor)
 })
}
