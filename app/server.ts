import {env} from 'cloudflare:workers'
import {seed} from './data'
import {catalog} from '../lib/content/catalog'
export const db=()=>env.DB!
export function trusted(req:Request){return req.headers.get('x-sam-action')==='edit'&&req.headers.get('origin')===new URL(req.url).origin}
export async function state(ar=false){
 const {localized,epoch}=await catalog(db())
 return {data:{...seed,items:localized(ar?'ar':'en')},ar,owner:false,email:'',subscribed:false,rev:epoch,mail:false}
}
