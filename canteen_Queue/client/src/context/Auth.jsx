import React,{createContext,useContext,useState}from'react';
import {socket}from'../api';
const C=createContext(null);export const useAuth=()=>useContext(C);
export function AuthProvider({children}){const[user,setUser]=useState(()=>JSON.parse(localStorage.getItem('cq_user')||'null'));const[access,setAccess]=useState(localStorage.getItem('cq_access')||'');
React.useEffect(()=>{const token=access||'';if(socket.auth?.token===token)return;socket.auth=token?{token}:{};if(socket.connected)socket.disconnect();socket.connect()},[access]);
const login=data=>{setUser(data.user);setAccess(data.accessToken);localStorage.setItem('cq_user',JSON.stringify(data.user));localStorage.setItem('cq_access',data.accessToken);localStorage.setItem('cq_refresh',data.refreshToken)};
const logout=()=>{setUser(null);setAccess('');['cq_user','cq_access','cq_refresh'].forEach(k=>localStorage.removeItem(k))};
const updateUser=next=>{setUser(current=>{const updated={...current,...next};localStorage.setItem('cq_user',JSON.stringify(updated));return updated})};
return <C.Provider value={{user,access,login,logout,updateUser}}>{children}</C.Provider>}
