import {env} from 'cloudflare:workers'
import {identity,trusted} from '../../server'
export async function POST(req:Request){
 if(!trusted(req)||!(await identity()).owner)return new Response(null,{status:403})
 const type=req.headers.get('content-type')||''
 if(!['image/png','image/jpeg','image/webp','image/gif','video/mp4','video/webm'].includes(type)||Number(req.headers.get('content-length'))>32000000)return new Response(null,{status:415})
 const bytes=await req.arrayBuffer()
 if(bytes.byteLength>32000000)return new Response(null,{status:413})
 const id=crypto.randomUUID()
 await env.BUCKET!.put(id,bytes,{httpMetadata:{contentType:type}})
 return Response.json({url:'/api/media?id='+id})
}
export async function GET(req:Request){
 const id=new URL(req.url).searchParams.get('id')||''
 if(!/^[a-f0-9-]{36}$/.test(id))return new Response(null,{status:404})
 const file=await env.BUCKET!.get(id,{range:req.headers})
 if(!file)return new Response(null,{status:404})
 const headers=new Headers({'Content-Type':file.httpMetadata?.contentType||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'private,max-age=86400','Accept-Ranges':'bytes'})
 const range=file.range as any
 if(req.headers.has('range')&&range?.offset!=null){headers.set('Content-Range','bytes '+range.offset+'-'+(range.offset+range.length-1)+'/'+file.size);return new Response(file.body as any,{status:206,headers})}
 return new Response(file.body as any,{headers})
}
