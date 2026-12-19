import {calendarLink} from '../lib/integrations/booking'
import {archive} from '../lib/integrations/news'
import {defaults} from '../lib/content/studio'
import {env} from 'cloudflare:workers'
import {seed} from './data'
import {catalog} from '../lib/content/catalog'
export const db=()=>env.DB!
export function trusted(req:Request){return req.headers.get('x-sam-action')==='edit'&&req.headers.get('origin')===new URL(req.url).origin}
export async function state(ar=false){
 const {localized,epoch}=await catalog(db())
 const settings=await db().prepare("SELECT draft_json FROM settings_live JOIN settings_history USING(key,seq) WHERE key='site'").first<string>('draft_json')
 return {calendar:calendarLink(env as Parameters<typeof calendarLink>[0]),news:archive(localized(ar?'ar':'en'),ar),data:{...seed,...(settings?JSON.parse(settings) as typeof defaults:defaults),items:localized(ar?'ar':'en')},ar,owner:false,email:'',subscribed:false,rev:epoch,mail:false}
}
