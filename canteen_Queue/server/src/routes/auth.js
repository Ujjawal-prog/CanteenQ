import {Router} from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import {protect} from '../middleware/auth.js';
import {accessToken,refreshToken,hashToken} from '../utils.js';
const router=Router();
router.post('/register',async(req,res)=>{
 try{
  const body=req.body||{};
  const {name,email,password}=body;
  const role=body.role===undefined?'student':body.role;
  const normalizedEmail=typeof email==='string'?email.trim().toLowerCase():'';
  if(!['student','staff'].includes(role)) return res.status(400).json({message:'Public registration is limited to student and staff accounts.'});
  if(typeof name!=='string'||!name.trim()||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)||typeof password!=='string'||password.length<8) return res.status(400).json({message:'Enter a name, valid email, and password (8+ characters).'});
  if(await User.findOne({email:normalizedEmail})) return res.status(409).json({message:'Email already registered'});
  const user=await User.create({name:name.trim(),email:normalizedEmail,password:await bcrypt.hash(password,12),role});
  return issue(user,res,201);
 }catch(e){if(e.code===11000)return res.status(409).json({message:'Email already registered'});res.status(500).json({message:'Registration failed'});}
});
router.post('/login',async(req,res)=>{
 try{
  const email=typeof req.body.email==='string'?req.body.email.trim().toLowerCase():'';
  const user=await User.findOne({email}).select('+password');
  if(!user||user.isActive===false||!await bcrypt.compare(req.body.password||'',user.password)) return res.status(401).json({message:'Invalid email or password'});
  // Enforce the selected login portal on the server, not just in the UI.
  const portal=req.body.portal;
  if(portal==='student' && user.role!=='student') return res.status(403).json({message:'This account is not registered as a Student. Please use Staff Login.'});
  if(portal==='staff' && !['staff','admin'].includes(user.role)) return res.status(403).json({message:'This account is not registered as Staff. Please use Student Login.'});
  return issue(user,res);
 }catch(e){res.status(500).json({message:'Login failed'});}
});
async function issue(user,res,status=200){
 const access=accessToken(user), refresh=refreshToken(user);
 user.refreshTokenHash=hashToken(refresh); await user.save();
 res.status(status).json({accessToken:access,refreshToken:refresh,user:{id:user._id,name:user.name,email:user.email,phone:user.phone||'',profileImage:user.profileImage||'',role:user.role}});
}
router.post('/refresh',async(req,res)=>{
 try{
  const payload=jwt.verify(req.body.refreshToken,process.env.JWT_REFRESH_SECRET);
  const user=await User.findById(payload.sub).select('+refreshTokenHash');
  if(!user||user.isActive===false||user.refreshTokenHash!==hashToken(req.body.refreshToken)) return res.status(401).json({message:'Refresh token revoked'});
  return issue(user,res);
 }catch(e){res.status(401).json({message:'Invalid refresh token'});}
});
router.get('/me',protect,(req,res)=>{
 res.json({id:req.user._id,name:req.user.name,email:req.user.email,phone:req.user.phone||'',profileImage:req.user.profileImage||'',role:req.user.role});
});
router.patch('/profile',protect,async(req,res)=>{
 try{
  const update={};
  if(Object.prototype.hasOwnProperty.call(req.body,'name')){
   if(typeof req.body.name!=='string'||!req.body.name.trim())return res.status(400).json({message:'Name is required.'});
   update.name=req.body.name.trim();
  }
  if(Object.prototype.hasOwnProperty.call(req.body,'phone')){
   if(typeof req.body.phone!=='string'||req.body.phone.length>30)return res.status(400).json({message:'Phone number must be 30 characters or fewer.'});
   update.phone=req.body.phone.trim();
  }
  if(Object.prototype.hasOwnProperty.call(req.body,'profileImage')){
   if(typeof req.body.profileImage!=='string'||req.body.profileImage.length>1000)return res.status(400).json({message:'Profile image URL is invalid.'});
   update.profileImage=req.body.profileImage.trim();
  }
  const user=await User.findByIdAndUpdate(req.user._id,{$set:update},{new:true,runValidators:true});
  res.json({id:user._id,name:user.name,email:user.email,phone:user.phone||'',profileImage:user.profileImage||'',role:user.role});
 }catch(error){res.status(400).json({message:error.message});}
});
router.patch('/password',protect,async(req,res)=>{
 try{
  const {currentPassword,newPassword}=req.body;
  if(typeof currentPassword!=='string'||typeof newPassword!=='string'||newPassword.length<8)return res.status(400).json({message:'Enter your current password and a new password with at least 8 characters.'});
  const user=await User.findById(req.user._id).select('+password');
  if(!await bcrypt.compare(currentPassword,user.password))return res.status(400).json({message:'Current password is incorrect.'});
  user.password=await bcrypt.hash(newPassword,12);
  user.refreshTokenHash=undefined;
  await user.save();
  res.json({message:'Password updated. Please sign in again.'});
 }catch(error){res.status(500).json({message:'Could not update password.'});}
});
router.post('/logout',async(req,res)=>{
 try{
  const payload=jwt.verify(req.body.refreshToken,process.env.JWT_REFRESH_SECRET);
  const user=await User.findById(payload.sub).select('+refreshTokenHash');
  if(user){user.refreshTokenHash=undefined;await user.save();}
 }catch{}
 res.json({message:'Logged out'});
});
export default router;
