const router=require('express').Router();
const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken');
const User=require('../models/User');
const auth=require('../middleware/auth');
const tokenFor=u=>jwt.sign({id:u._id},process.env.JWT_SECRET,{expiresIn:'7d'});
router.post('/register',async(req,res,next)=>{
  try{
    const {name,email,password}=req.body;
    if(!name?.trim()||!email||!password||password.length<6)return res.status(400).json({message:'Enter name, valid email and password (minimum 6 characters).'});
    if(await User.findOne({email:email.toLowerCase()}))return res.status(409).json({message:'Email is already registered.'});
    const user=await User.create({name:name.trim(),email:email.toLowerCase(),password:await bcrypt.hash(password,12)});
    res.status(201).json({token:tokenFor(user),user:{id:user._id,name:user.name,email:user.email}});
  }catch(e){next(e);}
});
router.post('/login',async(req,res,next)=>{
  try{
    const user=await User.findOne({email:(req.body.email||'').toLowerCase()});
    if(!user||!await bcrypt.compare(req.body.password||'',user.password))return res.status(401).json({message:'Incorrect email or password.'});
    res.json({token:tokenFor(user),user:{id:user._id,name:user.name,email:user.email}});
  }catch(e){next(e);}
});
router.get('/me',auth,(req,res)=>res.json({user:{id:req.user._id,name:req.user.name,email:req.user.email}}));
module.exports=router;
