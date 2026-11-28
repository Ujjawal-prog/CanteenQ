import {Router} from 'express';
import Order from '../models/Order.js';
import {protect,allowRoles} from '../middleware/auth.js';
import {dateKey} from '../utils.js';

const router=Router();
router.use(protect,allowRoles('staff','admin'));
const asyncRoute=handler=>(req,res,next)=>Promise.resolve(handler(req,res,next)).catch(next);
const validDate=value=>{
 if(typeof value!=='string'||! /^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(`${value}T00:00:00Z`);
 return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===value;
};
function getRange(req,res){
 const today=dateKey();
 const from=req.query.from||today;
 const to=req.query.to||today;
 if(!validDate(from)||!validDate(to)||from>to){
  res.status(400).json({message:'Choose a valid date range.'});
  return null;
 }
 return {from,to};
}

router.get('/dashboard',asyncRoute(async(req,res)=>{
 const today=dateKey();
 const [orders,sales,completed,pending,preparing,ready,recent,topItems]=await Promise.all([
  Order.countDocuments({dateKey:today,status:{$ne:'cancelled'}}),
  Order.aggregate([{$match:{dateKey:today,status:{$ne:'cancelled'}}},{$group:{_id:null,total:{$sum:'$total'}}}]),
  Order.countDocuments({dateKey:today,status:'completed'}),
  Order.countDocuments({dateKey:today,status:'placed'}),
  Order.countDocuments({dateKey:today,status:'preparing'}),
  Order.countDocuments({dateKey:today,status:'ready'}),
  Order.find({dateKey:today}).populate('user','name').sort({createdAt:-1}).limit(6),
  Order.aggregate([{$match:{dateKey:today,status:{$ne:'cancelled'}}},{$unwind:'$items'},{$group:{_id:'$items.name',quantity:{$sum:'$items.quantity'}}},{$sort:{quantity:-1}},{$limit:5}])
 ]);
 res.json({date:today,orders,revenue:sales[0]?.total||0,completed,pending,preparing,ready,recent,topItems});
}));

router.get('/orders',asyncRoute(async(req,res)=>{
 const range=getRange(req,res);
 if(!range)return;
 const query={dateKey:{$gte:range.from,$lte:range.to}};
 if(req.query.status){
  if(!['placed','preparing','ready','completed','cancelled'].includes(req.query.status))return res.status(400).json({message:'Choose a valid order status.'});
  query.status=req.query.status;
 }
 const orders=await Order.find(query).populate('user','name email').sort({createdAt:-1});
 res.json(orders);
}));

router.get('/reports',asyncRoute(async(req,res)=>{
 const range=getRange(req,res);
 if(!range)return;
 const match={dateKey:{$gte:range.from,$lte:range.to},status:{$ne:'cancelled'}};
 const [summary,daily,topItems,statusTotals]=await Promise.all([
  Order.aggregate([{$match:match},{$group:{_id:null,sales:{$sum:'$total'},orders:{$sum:1},completed:{$sum:{$cond:[{$eq:['$status','completed']},1,0]}}}}]),
  Order.aggregate([{$match:match},{$group:{_id:'$dateKey',sales:{$sum:'$total'},orders:{$sum:1}}},{$sort:{_id:1}}]),
  Order.aggregate([{$match:match},{$unwind:'$items'},{$group:{_id:'$items.name',quantity:{$sum:'$items.quantity'},sales:{$sum:{$multiply:['$items.price','$items.quantity']}}}},{$sort:{quantity:-1}},{$limit:10}]),
  Order.aggregate([{$match:match},{$group:{_id:'$status',orders:{$sum:1},sales:{$sum:'$total'}}}])
 ]);
 const totals=summary[0]||{sales:0,orders:0,completed:0};
 res.json({from:range.from,to:range.to,sales:totals.sales,orders:totals.orders,completedOrders:totals.completed,averageOrderValue:totals.orders?totals.sales/totals.orders:0,daily,topItems,statusTotals});
}));

export default router;
