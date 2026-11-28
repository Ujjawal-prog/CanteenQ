import{io}from'socket.io-client';
export const API=import.meta.env.VITE_API_URL||'http://localhost:5000/api';
export const socket=io(import.meta.env.VITE_SOCKET_URL||'http://localhost:5000',{autoConnect:true});
export async function api(path,options={}){const token=localStorage.getItem('cq_access');const res=await fetch(API+path,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{ }),...(options.headers||{})}});const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.message||'Request failed');return data}
