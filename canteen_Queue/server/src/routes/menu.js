import {Router} from 'express';
import mongoose from 'mongoose';
import MenuItem from '../models/MenuItem.js';
import {protect,allowRoles} from '../middleware/auth.js';
import {normalizeMenuAvailability} from '../availability.js';
const router=Router();
router.get('/',async(req,res)=>{const q={};if(req.query.category)q.category=req.query.category;if(req.query.search)q.name={$regex:req.query.search,$options:'i'};res.json(await MenuItem.find(q).sort({category:1,name:1}));});
router.post('/',protect,allowRoles('staff','admin'),async(req,res)=>{try{const item=await MenuItem.create(normalizeMenuAvailability(req.body));req.app.get('io').emit('menu:changed');res.status(201).json(item);}catch(e){res.status(400).json({message:e.message});}});
router.patch('/availability',protect,allowRoles('staff','admin'),async(req,res)=>{
 const {ids,availabilityStatus}=req.body;
 const allowed=['available','sold_out','temporarily_unavailable'];
 if(!Array.isArray(ids)||!ids.length||ids.some(id=>!mongoose.isValidObjectId(id))||!allowed.includes(availabilityStatus)){
  return res.status(400).json({message:'Select menu items and choose a valid bulk availability status.'});
 }
 try{
  const uniqueIds=[...new Set(ids.map(String))];
  const result=await MenuItem.updateMany(
   {_id:{$in:uniqueIds}},
   {$set:{availabilityStatus,isAvailable:availabilityStatus==='available',availabilityStart:null,availabilityEnd:null}}
  );
  if(result.matchedCount!==uniqueIds.length)return res.status(404).json({message:'One or more selected menu items no longer exist. Refresh and try again.'});
  req.app.get('io').emit('menu:changed');
  res.json({updated:result.modifiedCount});
 }catch(error){res.status(400).json({message:error.message});}
});
router.put('/:id',protect,allowRoles('staff','admin'),async(req,res)=>{try{
 const current=await MenuItem.findById(req.params.id);
 if(!current)return res.status(404).json({message:'Item not found'});
 const update=normalizeMenuAvailability(req.body,current);
 current.set(update);
 const item=await current.save();
 req.app.get('io').emit('menu:updated',item);
 res.json(item);
}catch(e){res.status(400).json({message:e.message});}});
router.delete('/:id',protect,allowRoles('staff','admin'),async(req,res)=>{await MenuItem.findByIdAndDelete(req.params.id);req.app.get('io').emit('menu:changed');res.json({message:'Menu item deleted'});});
export default router;
