const router=require('express').Router();
const auth=require('../middleware/auth');
const Project=require('../models/Project');
const User=require('../models/User');
const Task=require('../models/Task');
const {notify}=require('../utils/notify');
router.use(auth);
router.get('/',async(req,res)=>res.json(await Project.find({members:req.user._id}).populate('owner','name email').populate('members','name email').sort({updatedAt:-1})));
router.post('/',async(req,res,next)=>{
 try{
  if(!req.body.name?.trim())return res.status(400).json({message:'Project name is required.'});
  const p=await Project.create({name:req.body.name.trim(),description:req.body.description||'',color:req.body.color||'#315bd6',owner:req.user._id,members:[req.user._id]});
  res.status(201).json(await p.populate(['owner','members']));
 }catch(e){next(e);}
});
router.get('/:id',async(req,res)=>{
 const p=await Project.findOne({_id:req.params.id,members:req.user._id}).populate('owner','name email').populate('members','name email');
 if(!p)return res.status(404).json({message:'Project not found.'});
 res.json(p);
});
router.patch('/:id',async(req,res)=>{
 const p=await Project.findOne({_id:req.params.id,owner:req.user._id});
 if(!p)return res.status(404).json({message:'Only the project owner can edit this project.'});
 ['name','description','color'].forEach(k=>{if(req.body[k]!==undefined)p[k]=req.body[k]});
 await p.save();res.json(p);
});
router.delete('/:id',async(req,res)=>{
 const p=await Project.findOne({_id:req.params.id,owner:req.user._id});
 if(!p)return res.status(404).json({message:'Only the project owner can delete this project.'});
 await Task.deleteMany({project:p._id});await p.deleteOne();res.json({message:'Project deleted.'});
});
router.post('/:id/members',async(req,res)=>{
 const p=await Project.findOne({_id:req.params.id,owner:req.user._id});
 if(!p)return res.status(404).json({message:'Only the project owner can manage members.'});
 const user=await User.findOne({email:(req.body.email||'').toLowerCase()});
 if(!user)return res.status(404).json({message:'No registered user found with that email.'});
 p.members.addToSet(user._id);await p.save();
 await notify(req,{recipient:user._id,actor:req.user._id,project:p._id,message:`You were added to project "${p.name}".`});
 res.json(await p.populate('members','name email'));
});
router.delete('/:id/members/:userId',async(req,res)=>{
 const p=await Project.findOne({_id:req.params.id,owner:req.user._id});
 if(!p)return res.status(404).json({message:'Only the project owner can remove members.'});
 if(String(p.owner)===req.params.userId)return res.status(400).json({message:'Project owner cannot be removed.'});
 p.members.pull(req.params.userId);await p.save();
 await Task.updateMany({project:p._id,assignee:req.params.userId},{$set:{assignee:null}});
 res.json(await p.populate('members','name email'));
});
module.exports=router;
