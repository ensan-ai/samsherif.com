'use client'
import {useEffect,useState} from 'react'
export async function api(path:string,method='GET',data?:unknown,version?:number){
 const response=await fetch('/api/'+path,{method,cache:'no-store',headers:{...(version===undefined?{}:{'If-Match':String(version)}),'Content-Type':'application/json','x-sam-action':'edit'},body:JSON.stringify(data)})
 if(!response.ok)throw Error(String(response.status))
 return await response.json() as any
}
export default function Account({ar}:{ar:boolean}){
 const t=(a:string,b:string)=>ar?b:a
 const [me,set]=useState<any>(),[message,status]=useState('')
 const refresh=()=>api('me').then(set).catch(()=>set(null))
 useEffect(()=>{refresh()},[])
 async function run(fn:()=>Promise<unknown>){
  try{status('…');await fn();status('');await refresh()}catch{status(t('Action unavailable. Please try again later.','الخدمة غير متاحة حاليًا. حاول لاحقًا.'))}
 }
 return <div className="account"><h2>{t('Your account','حسابك')}</h2>
 {me===undefined?'…':!me?<button className="primary" onClick={()=>run(async()=>{
  const result=await api('auth/sign-in/social','POST',{provider:'google',callbackURL:ar?'/ar/account':'/account'})
  if(new URL(result.url).origin!=='https://accounts.google.com')throw Error()
  location.assign(result.url)
 })}>{t('Continue with Google','الدخول بحساب جوجل')}</button>:<>
 <strong>{me.alias}</strong>
 {me.role!=='member'&&<a href="/studio">Studio</a>}
 <button onClick={()=>run(()=>api('me/saves/merge','POST',{confirm:true,ids:JSON.parse(localStorage.saves||'[]')}))}>{t('Add device bookmarks to account','ضم محفوظات الجهاز للحساب')}</button>
 {me.saves.map((id:string)=><a key={id} href={(ar?'/ar':'')+'/?item='+encodeURIComponent(id)}>{id}</a>)}
 <button onClick={()=>run(async()=>{
  if(!confirm(t('Download your profile?','تنزيل ملفك؟')))return
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(await api('me/export','POST',{confirm:true}))],{type:'application/json'}))
  link.download='profile.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
 })}>{t('Export profile','تصدير الملف')}</button>
 {me.role==='member'&&<button onClick={()=>run(async()=>{if(confirm(t('Request account deletion and sign out?','طلب حذف الحساب وتسجيل الخروج؟')))await api('me/delete-request','POST',{confirm:true})})}>{t('Request deletion','طلب الحذف')}</button>}
 <button onClick={()=>run(async()=>{await api('auth/sign-out','POST',{});set(null);location.replace(ar?'/ar/':'/')})}>{t('Sign out','خروج')}</button>
 </>}
 <p role="status">{message}</p></div>
}
