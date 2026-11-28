import mongoose from 'mongoose';

const canteenSettingsSchema = new mongoose.Schema({
  key:{type:String,unique:true,default:'main'},
  status:{type:String,enum:['open','closed','temporarily_closed'],default:'open'},
  message:{type:String,default:''},
  openingHoursEnabled:{type:Boolean,default:false},
  opensAt:{type:String,default:''},
  closesAt:{type:String,default:''}
},{timestamps:true});

export default mongoose.model('CanteenSettings',canteenSettingsSchema);
