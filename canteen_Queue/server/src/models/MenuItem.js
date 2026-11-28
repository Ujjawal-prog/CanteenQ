import mongoose from 'mongoose';
const menuItemSchema = new mongoose.Schema({
  name:{type:String,required:true,trim:true},
  description:{type:String,default:''},
  category:{type:String,enum:['Snacks','Meals','Beverages','Desserts','Breakfast'],required:true},
  price:{type:Number,required:true,min:0},
  image:{type:String,default:''},
  preparationTime:{type:Number,min:0},
  ingredients:{type:[String],default:undefined},
  preparationSteps:{type:[String],default:undefined},
  foodType:{type:String,enum:['veg','non-veg'],default:'veg'},
  isAvailable:{type:Boolean,default:true},
  availabilityStatus:{type:String,enum:['available','sold_out','temporarily_unavailable','scheduled']},
  availabilityStart:{type:Date},
  availabilityEnd:{type:Date}
},{timestamps:true});
export default mongoose.model('MenuItem',menuItemSchema);
