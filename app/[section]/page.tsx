import Site from '../site'
import {state} from '../server'
import {pages} from '../data'
import {notFound} from 'next/navigation'
import {chatGPTSignInPath,chatGPTSignOutPath} from '../chatgpt-auth'
export const dynamic='force-dynamic'
export default async function Page({params}:any){const {section}=await params;const initial=await state();if(!pages.includes(section)&&!(section==='studio'&&initial.owner))notFound();return <Site page={section} initial={initial} login={chatGPTSignInPath('/?account=1')} logout={chatGPTSignOutPath('/')}/>}
