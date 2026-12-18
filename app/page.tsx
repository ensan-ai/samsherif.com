import Site from './site'
import {state} from './server'
import {chatGPTSignInPath,chatGPTSignOutPath} from './chatgpt-auth'
export const dynamic='force-dynamic'
export default async function Home(){return <Site page="home" initial={await state()} login={chatGPTSignInPath('/?account=1')} logout={chatGPTSignOutPath('/')}/>}
