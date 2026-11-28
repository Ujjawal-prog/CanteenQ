import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import morgan from 'morgan';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import {Server} from 'socket.io';
import User from './models/User.js';
import authRoutes from './routes/auth.js';
import menuRoutes from './routes/menu.js';
import orderRoutes from './routes/orders.js';
import canteenRoutes from './routes/canteen.js';
import staffRoutes from './routes/staff.js';
import adminRoutes from './routes/admin.js';
const app=express(),server=http.createServer(app);
const io=new Server(server,{cors:{origin:process.env.CLIENT_URL||'http://localhost:5173',methods:['GET','POST','PUT','PATCH','DELETE']}});
io.use(async(socket,next)=>{
 const token=socket.handshake.auth?.token;
 if(!token){socket.data.user=null;return next();}
 try{
  const payload=jwt.verify(token,process.env.JWT_ACCESS_SECRET);
  const user=await User.findById(payload.sub);
  if(!user||user.isActive===false)return next(new Error('Authentication required'));
  socket.data.user={id:String(user._id),role:user.role};
  next();
 }catch(error){next(new Error('Authentication required'));}
});
io.on('connection',socket=>{
 if(!socket.data.user)return;
 socket.join(`user:${socket.data.user.id}`);
 socket.join(`role:${socket.data.user.role}`);
});
app.set('io',io);app.use(cors({origin:process.env.CLIENT_URL||'http://localhost:5173'}));app.use(express.json());app.use(morgan('dev'));
app.get('/api/health',(req,res)=>res.json({status:'ok',service:'CanteenQ API'}));
app.use('/api/auth',authRoutes);app.use('/api/menu',menuRoutes);app.use('/api/orders',orderRoutes);app.use('/api/canteen',canteenRoutes);app.use('/api/staff',staffRoutes);app.use('/api/admin',adminRoutes);
app.use((err,req,res,next)=>{console.error(err);res.status(500).json({message:'Internal server error'});});
const port=process.env.PORT||5000;
const mongoUri=process.env.MONGODB_URI;
if(!mongoUri||mongoUri.includes('YOUR_')||mongoUri.includes('<')){
  console.error('MongoDB connection failed: Set MONGODB_URI in server/.env to your MongoDB Atlas connection string and replace all placeholders.');
  process.exit(1);
}
mongoose.connect(mongoUri).then(()=>{console.log('MongoDB connected');server.listen(port,()=>console.log(`CanteenQ API running on ${port}`));}).catch(err=>{console.error('MongoDB connection failed:',err.message);process.exit(1);});
