const BASE=import.meta.env.VITE_API_URL||'http://localhost:5003/api';
export const getToken=()=>localStorage.getItem('pm_token')||'';
export const getUser=()=>{try{return JSON.parse(localStorage.getItem('pm_user')||'null')}catch{return null}};
export function saveSession(data){localStorage.setItem('pm_token',data.token);localStorage.setItem('pm_user',JSON.stringify(data.user))}
export function clearSession(){localStorage.removeItem('pm_token');localStorage.removeItem('pm_user')}
export async function api(path,options={}){
 const headers={...(options.body?{'Content-Type':'application/json'}:{}),...(getToken()?{Authorization:`Bearer ${getToken()}`}:{})};
 const response=await fetch(BASE+path,{...options,headers:{...headers,...options.headers}});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.message||'Something went wrong');
 return data;
}
