export const dynamic='force-dynamic'
import Page,{generateMetadata as meta} from '../../../render'
const arabic=(props:any)=>({...props,searchParams:Promise.resolve({lang:'ar'})})
export const generateMetadata=(props:any)=>meta(arabic(props))
export default function Arabic(props:any){return Page(arabic(props))}
