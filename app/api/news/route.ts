import {db} from '../../server'
import {headlines} from '../../data'
export const dynamic='force-dynamic'
const feeds=[['OpenAI','https://openai.com/news/rss.xml'],['TechCrunch','https://techcrunch.com/category/artificial-intelligence/feed/'],['The Verge','https://www.theverge.com/rss/index.xml']]
function clean(s:string){return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&#8217;|&apos;/g,"'").replace(/&quot;|&#8220;|&#8221;/g,'"').trim()}
async function source([source,url]:string[]){
 const res=await fetch(url,{signal:AbortSignal.timeout(4500)})
 if(!res.ok)return []
 const xml=await res.text()
 return xml.split(/<(?:item|entry)\b[^>]*>/i).slice(1,15).map(x=>{
 const tag=(s:string)=>clean(x.match(new RegExp('<'+s+'[^>]*>([\\s\\S]*?)</'+s+'>','i'))?.[1]||'')
 const url=clean(x.match(/<link\b[^>]*href="([^"]+)"/i)?.[1]||tag('link'))
 const date=Date.parse(tag('pubDate')||tag('published')||tag('updated'))
 return {source,title:tag('title'),url,date:date&&date<Date.now()+3600000?new Date(date).toISOString().slice(0,10):''}
 }).filter(n=>n.title&&n.date&&/^https:\/\//.test(n.url))
}
export async function GET(){
 const cached=await db().prepare("select * from records where id='feed'").first<any>()
 if(cached&&Date.now()-cached.rev<600000)return Response.json(JSON.parse(cached.body))
 const fresh=(await Promise.all(feeds.map(f=>source(f).catch(()=>[])))).flat()
 const data={items:fresh.length?fresh.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,18):cached?JSON.parse(cached.body).items:headlines,updated:fresh.length?Date.now():cached?JSON.parse(cached.body).updated:0}
 await db().prepare("insert or replace into records values('feed',?,?)").bind(JSON.stringify(data),Date.now()).run()
 return Response.json(data)
}
