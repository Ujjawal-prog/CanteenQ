import {Router} from 'express';
import Order from '../models/Order.js';
import MenuItem from '../models/MenuItem.js';
import CanteenSettings from '../models/CanteenSettings.js';
import {protect,allowRoles} from '../middleware/auth.js';
import {dateKey} from '../utils.js';
import {getCanteenState,getItemAvailability} from '../availability.js';
const router=Router();
const slots=['11:00','11:30','12:00','12:30','1:00','1:30','2:00'];
router.get('/slots',protect,async(req,res)=>{
 const counts=await Order.aggregate([{$match:{dateKey:dateKey(),status:{$nin:['cancelled','completed']}}},{$group:{_id:'$pickupSlot',count:{$sum:1}}}]);
 const map=Object.fromEntries(counts.map(x=>[x._id,x.count]));
 res.json(slots.map(time=>({time,count:map[time]||0,capacity:10,remaining:Math.max(0,10-(map[time]||0))})));
});
router.post('/',protect,async(req,res)=>{
 try{
  const {items,pickupSlot}=req.body;
  if(!Array.isArray(items)||!items.length||!slots.includes(pickupSlot))return res.status(400).json({message:'Valid items and pickup slot required'});
  const canteen=getCanteenState(await CanteenSettings.findOne({key:'main'}).lean());
  if(!canteen.isOpen)return res.status(409).json({message:canteen.message||'Ordering is currently unavailable.'});
  const currentDate=dateKey();
  const count=await Order.countDocuments({dateKey:currentDate,pickupSlot,status:{$nin:['cancelled','completed']}});
  if(count>=10)return res.status(409).json({message:'This pickup slot is full'});
  const ids=items.map(i=>i.id);
  const docs=await MenuItem.find({_id:{$in:ids}});
  const byId=new Map(docs.map(doc=>[String(doc._id),doc]));
  const unavailable=[...new Set(ids)].map(id=>byId.get(String(id))).filter(doc=>!doc||!getItemAvailability(doc).available);
  if(unavailable.length){
   const names=unavailable.map(doc=>doc?.name||'An item in your cart');
   return res.status(409).json({message:`Unavailable items: ${names.join(', ')}. Update your cart and try again.`});
  }
  const normalized=items.map(i=>{const d=docs.find(x=>String(x._id)===String(i.id));const qty=Math.max(1,Math.min(20,Number(i.quantity)||1));return {menuItem:d._id,name:d.name,price:d.price,quantity:qty};});
  const total=normalized.reduce((s,i)=>s+i.price*i.quantity,0);
  const last=await Order.findOne({dateKey:currentDate}).sort({token:-1});
  const order=await Order.create({token:(last?.token||0)+1,user:req.user._id,items:normalized,total,pickupSlot,status:'placed',dateKey:currentDate});
  const populated=await order.populate('user','name email');
  req.app.get('io').to('role:staff').to('role:admin').emit('order:new',populated);
  res.status(201).json(populated);
 }catch(e){res.status(500).json({message:'Could not place order',detail:e.message});}
});
router.get('/mine',protect,async(req,res)=>res.json(await Order.find({user:req.user._id}).sort({createdAt:-1})));
router.get('/board',protect,allowRoles('staff','admin'),async(req,res)=>{
 const q={status:{$in:['placed','preparing','ready']}};if(req.query.slot)q.pickupSlot=req.query.slot;
 res.json(await Order.find(q).populate('user','name').sort({createdAt:1}));
});
router.patch('/:id/status',protect,allowRoles('staff','admin'),async(req,res)=>{
 try{
  const transitions={placed:'preparing',preparing:'ready',ready:'completed'};
  const previousStatus=Object.keys(transitions).find(status=>transitions[status]===req.body.status);
  if(!previousStatus)return res.status(400).json({message:'Invalid order status transition.'});
  const order=await Order.findOneAndUpdate(
   {_id:req.params.id,status:previousStatus},
   {$set:{status:req.body.status}},
   {new:true}
  ).populate('user','name');
  if(!order){
   const current=await Order.findById(req.params.id);
   if(!current)return res.status(404).json({message:'Order not found'});
   return res.status(409).json({message:`Order is already ${current.status}; refresh the board before changing it again.`});
  }
  const io=req.app.get('io');
  io.to(`user:${String(order.user._id||order.user)}`).to('role:staff').to('role:admin').emit('order:updated',order);
  res.json(order);
 }catch(error){
  res.status(400).json({message:error.message});
 }
});
export default router;
