import jwt from 'jsonwebtoken';
import User from '../models/User.js';
export async function protect(req,res,next){
  try{
    const token=(req.headers.authorization||'').replace(/^Bearer /,'');
    if(!token) return res.status(401).json({message:'Authentication required'});
    const payload=jwt.verify(token,process.env.JWT_ACCESS_SECRET);
    const user=await User.findById(payload.sub);
    if(!user) return res.status(401).json({message:'User no longer exists'});
    if(user.isActive===false) return res.status(403).json({message:'This account is deactivated. Contact an administrator.'});
    req.user=user; next();
  }catch(e){return res.status(401).json({message:'Invalid or expired access token'});}
}
export const allowRoles=(...roles)=>(req,res,next)=>{
  if(!req.user || !roles.includes(req.user.role)) return res.status(403).json({message:'You do not have permission'});
  next();
};
