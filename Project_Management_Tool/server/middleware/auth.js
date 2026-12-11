const jwt=require('jsonwebtoken');
const User=require('../models/User');
module.exports=async(req,res,next)=>{
  try{
    const token=(req.headers.authorization||'').replace(/^Bearer\s+/,'');
    if(!token)return res.status(401).json({message:'Please login first.'});
    const data=jwt.verify(token,process.env.JWT_SECRET);
    req.user=await User.findById(data.id).select('-password');
    if(!req.user)return res.status(401).json({message:'Account not found.'});
    next();
  }catch(e){res.status(401).json({message:'Session expired. Please login again.'});}
};
