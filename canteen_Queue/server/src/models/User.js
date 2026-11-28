import mongoose from 'mongoose';
const userSchema = new mongoose.Schema({
  name:{type:String,required:true,trim:true},
  email:{type:String,required:true,unique:true,lowercase:true,trim:true},
  password:{type:String,required:true,select:false},
  phone:{type:String,default:'',trim:true},
  profileImage:{type:String,default:''},
  isActive:{type:Boolean,default:true},
  role:{type:String,enum:['student','staff','admin'],default:'student'},
  refreshTokenHash:{type:String,select:false}
},{timestamps:true});
export default mongoose.model('User',userSchema);
