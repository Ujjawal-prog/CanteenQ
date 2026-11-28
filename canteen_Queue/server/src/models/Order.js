import mongoose from 'mongoose';
const orderSchema = new mongoose.Schema({
  token:{type:Number,required:true},
  user:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
  items:[{menuItem:{type:mongoose.Schema.Types.ObjectId,ref:'MenuItem'},name:String,price:Number,quantity:Number}],
  total:{type:Number,required:true,min:0},
  status:{type:String,enum:['placed','preparing','ready','completed','cancelled'],default:'placed'},
  pickupSlot:{type:String,required:true},
  dateKey:{type:String,required:true}
},{timestamps:true});
orderSchema.index({dateKey:1,token:1},{unique:true});
export default mongoose.model('Order',orderSchema);
