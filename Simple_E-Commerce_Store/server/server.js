import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {User,Product,Order} from './models.js';
import {auth} from './middleware.js';
dotenv.config();
const app=express();
app.use(cors({origin:process.env.CLIENT_URL||'http://localhost:5173'}));
app.use(express.json());
app.get('/api/health',(req,res)=>res.json({status:'ok',message:'LUXORA API is running'}));
app.get('/api/products',async(req,res)=>{
 try{const {category,search,sort}=req.query;let q={};
 if(category&&category!=='All')q.category=category;
 if(search)q.name={$regex:search,$options:'i'};
 let products=await Product.find(q);
 if(sort==='low')products.sort((a,b)=>a.price-b.price);
 if(sort==='high')products.sort((a,b)=>b.price-a.price);
 res.json(products);
 }catch{res.status(500).json({message:'Could not load products'});}
});
app.post('/api/auth/register',async(req,res)=>{
 try{const {name,email,password}=req.body;if(!name||!email||!password)return res.status(400).json({message:'Please fill all fields.'});
 if(password.length<6)return res.status(400).json({message:'Password must contain at least 6 characters.'});
 if(await User.findOne({email}))return res.status(409).json({message:'Email is already registered.'});
 const user=await User.create({name,email,password:await bcrypt.hash(password,10)});
 const token=jwt.sign({id:user._id,name:user.name},process.env.JWT_SECRET,{expiresIn:'7d'});
 res.status(201).json({token,user:{name:user.name,email:user.email}});
 }catch{res.status(500).json({message:'Registration failed.'});}
});
app.post('/api/auth/login',async(req,res)=>{
 try{const {email,password}=req.body;const user=await User.findOne({email});
 if(!user||!await bcrypt.compare(password,user.password))return res.status(401).json({message:'Invalid email or password.'});
 const token=jwt.sign({id:user._id,name:user.name},process.env.JWT_SECRET,{expiresIn:'7d'});
 res.json({token,user:{name:user.name,email:user.email}});
 }catch{res.status(500).json({message:'Login failed.'});}
});
app.post('/api/orders',auth,async(req,res)=>{
 try{const {items,address}=req.body;if(!items?.length||!address)return res.status(400).json({message:'Cart and delivery address are required.'});
 const ids=items.map(x=>x.productId);const products=await Product.find({_id:{$in:ids}});
 const orderItems=items.map(x=>{const p=products.find(p=>String(p._id)===x.productId);if(!p)throw new Error('Product not found');return {product:p._id,name:p.name,price:p.price,quantity:Math.max(1,Number(x.quantity)||1),image:p.image};});
 const total=orderItems.reduce((s,x)=>s+x.price*x.quantity,0);
 const order=await Order.create({user:req.user.id,items:orderItems,total,address});
 res.status(201).json({message:'Order placed successfully!',orderId:order._id,total});
 }catch(e){res.status(400).json({message:e.message||'Could not place order.'});}
});
app.get('/api/orders',auth,async(req,res)=>{try{res.json(await Order.find({user:req.user.id}).sort({createdAt:-1}));}catch{res.status(500).json({message:'Could not load orders'});}});
const port=process.env.PORT||5003;
mongoose.connect(process.env.MONGO_URI||'mongodb://127.0.0.1:27017/luxora')
.then(()=>app.listen(port,()=>console.log(`LUXORA API running on http://localhost:${port}`)))
.catch(err=>{console.error('MongoDB connection failed:',err.message);process.exit(1);});
