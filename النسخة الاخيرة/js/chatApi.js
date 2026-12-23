import {CHAT_API_CONFIG} from './config.js';
export async function sendMessageToAI({message,history=[],storeContext={}}){if(!CHAT_API_CONFIG.enabled)return null;const res=await fetch(CHAT_API_CONFIG.endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({message,history,storeContext})});if(!res.ok)throw new Error('chat api');return (await res.json()).reply}
