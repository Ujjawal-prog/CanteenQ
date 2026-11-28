import {Router} from 'express';
import bcrypt from 'bcryptjs';
import Order from '../models/Order.js';
import User from '../models/User.js';
import {protect,allowRoles} from '../middleware/auth.js';
const router=Router();router.use(protect,allowRoles('admin'));
router.get('/reports',async(req,res)=>{
 const from=req.query.from?new Date(req.query.from):new Date(Date.now()-6*86400000);
 const to=req.query.to?new Date(req.query.to+'T23:59:59'):new Date();
 const match={createdAt:{$gte:from,$lte:to},status:{$nin:['cancelled']}};
 const [summary,daily,top]=await Promise.all([
  Order.aggregate([{$match:match},{$group:{_id:null,sales:{$sum:'$total'},orders:{$sum:1}}}]),
  Order.aggregate([{$match:match},{$group:{_id:'$dateKey',sales:{$sum:'$total'},orders:{$sum:1}}},{$sort:{_id:1}}]),
  Order.aggregate([{$match:match},{$unwind:'$items'},{$group:{_id:'$items.name',quantity:{$sum:'$items.quantity'}}},{$sort:{quantity:-1}},{$limit:5}])
 ]);
 const s=summary[0]||{sales:0,orders:0};res.json({sales:s.sales,orders:s.orders,averageOrderValue:s.orders?s.sales/s.orders:0,daily,top});
});
router.get('/users',async(req,res)=>res.json(await User.find().select('name email role createdAt').sort({createdAt:-1})));
router.get('/staff',async(req,res)=>{
 res.json(await User.find({role:'staff'}).select('name email phone isActive createdAt').sort({createdAt:-1}));
});
router.post('/staff',async(req,res)=>{
 const {name,email,password,phone=''}=req.body;
 const normalizedEmail=typeof email==='string'?email.trim().toLowerCase():'';
 if(typeof name!=='string'||!name.trim()||!/^.+@.+\..+$/.test(normalizedEmail)||typeof password!=='string'||password.length<8){
  return res.status(400).json({message:'Enter a name, valid email, and initial password with at least 8 characters.'});
 }
 if(typeof phone!=='string'||phone.length>30)return res.status(400).json({message:'Phone number must be 30 characters or fewer.'});
 try{
  const user=await User.create({name:name.trim(),email:normalizedEmail,phone:phone.trim(),password:await bcrypt.hash(password,12),role:'staff',isActive:true});
  res.status(201).json({id:user._id,name:user.name,email:user.email,phone:user.phone,role:user.role,isActive:user.isActive,createdAt:user.createdAt});
 }catch(error){
  if(error.code===11000)return res.status(409).json({message:'Email already registered.'});
  res.status(400).json({message:error.message});
 }
});
router.patch('/staff/:id/active',async(req,res)=>{
 if(typeof req.body.isActive!=='boolean')return res.status(400).json({message:'Choose whether this staff account is active.'});
 try{
  const user=await User.findOneAndUpdate({_id:req.params.id,role:'staff'},{$set:{isActive:req.body.isActive}},{new:true}).select('name email phone role isActive createdAt');
  if(!user)return res.status(404).json({message:'Staff account not found.'});
  if(!user.isActive)req.app.get('io').in(`user:${String(user._id)}`).disconnectSockets(true);
  res.json(user);
 }catch(error){res.status(400).json({message:'Could not update staff account.'});}
});
router.patch('/staff/:id/password',async(req,res)=>{
 const {password}=req.body;
 if(typeof password!=='string'||password.length<8)return res.status(400).json({message:'New password must contain at least 8 characters.'});
 try{
  const user=await User.findOne({_id:req.params.id,role:'staff'}).select('+password');
  if(!user)return res.status(404).json({message:'Staff account not found.'});
  user.password=await bcrypt.hash(password,12);
  user.refreshTokenHash=undefined;
  await user.save();
  res.json({message:'Staff password has been reset. They must sign in with the new password.'});
 }catch(error){res.status(500).json({message:'Could not reset staff password.'});}
});
router.patch('/users/:id/role',async(req,res)=>{
 if(!['student','staff','admin'].includes(req.body.role))return res.status(400).json({message:'Invalid role'});
 const user=await User.findByIdAndUpdate(req.params.id,{role:req.body.role},{new:true}).select('name email role');
 if(!user)return res.status(404).json({message:'User not found'});
 req.app.get('io').in(`user:${String(user._id)}`).disconnectSockets(true);
 res.json(user);
});
export default router;
