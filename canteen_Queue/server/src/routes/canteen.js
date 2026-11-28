import {Router} from 'express';
import CanteenSettings from '../models/CanteenSettings.js';
import {protect,allowRoles} from '../middleware/auth.js';
import {getCanteenState} from '../availability.js';

const router=Router();
const timePattern=/^(?:[01]\d|2[0-3]):[0-5]\d$/;

router.get('/',async(req,res)=>{
  const settings=await CanteenSettings.findOne({key:'main'}).lean();
  res.json(getCanteenState(settings));
});

router.put('/',protect,allowRoles('staff','admin'),async(req,res)=>{
  const {status,message='',openingHoursEnabled=false,opensAt='',closesAt=''}=req.body;
  if(!['open','closed','temporarily_closed'].includes(status)){
    return res.status(400).json({message:'Choose Open, Closed, or Temporarily Closed.'});
  }
  if(typeof message!=='string'||message.length>240){
    return res.status(400).json({message:'Closure message must be 240 characters or fewer.'});
  }
  if(typeof openingHoursEnabled!=='boolean'
    || (openingHoursEnabled&&(!timePattern.test(opensAt)||!timePattern.test(closesAt)||opensAt===closesAt))){
    return res.status(400).json({message:'Enter valid opening and closing times.'});
  }
  try{
    const settings=await CanteenSettings.findOneAndUpdate(
      {key:'main'},
      {$set:{status,message:message.trim(),openingHoursEnabled,opensAt,closesAt},$setOnInsert:{key:'main'}},
      {new:true,upsert:true,runValidators:true}
    );
    const state=getCanteenState(settings);
    req.app.get('io').emit('canteen:updated',state);
    res.json(state);
  }catch(error){
    res.status(400).json({message:error.message});
  }
});

export default router;
