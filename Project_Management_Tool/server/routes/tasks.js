const router=require('express').Router();
const auth=require('../middleware/auth');
const Task=require('../models/Task');
const Project=require('../models/Project');
const {notify}=require('../utils/notify');
router.use(auth);
async function accessTask(id,userId){
 const task=await Task.findById(id);
 if(!task)return null;
 const project=await Project.findOne({_id:task.project,members:userId});
 return project?{task,project}:null;
}
router.get('/',async(req,res)=>{
 const projects=await Project.find({members:req.user._id}).select('_id');
 const ids=projects.map(p=>p._id);
 const filter={project:{$in:ids}};
 if(req.query.status)filter.status=req.query.status;
 if(req.query.priority)filter.priority=req.query.priority;
 if(req.query.project)filter.project=req.query.project;
 if(req.query.assigned==='me')filter.assignee=req.user._id;
 if(req.query.search)filter.title={$regex:req.query.search.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'};
 res.json(await Task.find(filter).populate('assignee','name email').populate('createdBy','name').populate('project','name color').sort({updatedAt:-1}));
});
router.get('/:id',async(req,res)=>{
 const data=await accessTask(req.params.id,req.user._id);
 if(!data)return res.status(404).json({message:'Task not found.'});
 res.json(await data.task.populate(['assignee','createdBy','comments.user','project']));
});
router.post('/project/:projectId',async(req,res,next)=>{
 try{
  const p=await Project.findOne({_id:req.params.projectId,members:req.user._id});
  if(!p)return res.status(404).json({message:'Project not found.'});
  if(!req.body.title?.trim())return res.status(400).json({message:'Task title is required.'});
  let assignee=null;
  if(req.body.assignee){if(!p.members.some(m=>String(m)===String(req.body.assignee)))return res.status(400).json({message:'Assignee must be a project member.'});assignee=req.body.assignee;}
  const task=await Task.create({project:p._id,title:req.body.title,description:req.body.description||'',priority:req.body.priority||'Medium',status:req.body.status||'To Do',assignee,dueDate:req.body.dueDate||null,labels:req.body.labels||[],attachmentUrl:req.body.attachmentUrl||'',createdBy:req.user._id,activity:[{user:req.user._id,name:req.user.name,action:'created this task'}]});
  if(assignee)await notify(req,{recipient:assignee,actor:req.user._id,project:p._id,task:task._id,message:`You were assigned "${task.title}".`});
  res.status(201).json(await task.populate(['assignee','createdBy','project']));
 }catch(e){next(e);}
});
router.patch('/:id',async(req,res)=>{
 const data=await accessTask(req.params.id,req.user._id);
 if(!data)return res.status(404).json({message:'Task not found.'});
 const {task,project}=data;
 const allowed=['title','description','status','priority','dueDate','labels','attachmentUrl'];
 for(const k of allowed)if(req.body[k]!==undefined)task[k]=req.body[k];
 if(req.body.assignee!==undefined){
  if(req.body.assignee&&!project.members.some(m=>String(m)===String(req.body.assignee)))return res.status(400).json({message:'Assignee must be a project member.'});
  task.assignee=req.body.assignee||null;
 }
 task.activity.push({user:req.user._id,name:req.user.name,action:'updated this task'});
 await task.save();
 if(task.assignee)await notify(req,{recipient:task.assignee,actor:req.user._id,project:project._id,task:task._id,message:`Task "${task.title}" was assigned or updated for you.`});
 req.app.get('io').to(`project:${project._id}`).emit('task-updated',{taskId:task._id});
 res.json(await task.populate(['assignee','createdBy','project']));
});
router.delete('/:id',async(req,res)=>{
 const data=await accessTask(req.params.id,req.user._id);
 if(!data)return res.status(404).json({message:'Task not found.'});
 await data.task.deleteOne();res.json({message:'Task deleted.'});
});
router.post('/:id/comments',async(req,res)=>{
 const data=await accessTask(req.params.id,req.user._id);
 if(!data)return res.status(404).json({message:'Task not found.'});
 if(!req.body.text?.trim())return res.status(400).json({message:'Comment cannot be empty.'});
 data.task.comments.push({user:req.user._id,name:req.user.name,text:req.body.text.trim()});
 data.task.activity.push({user:req.user._id,name:req.user.name,action:'added a comment'});
 await data.task.save();
 const recipients=data.project.members.filter(m=>String(m)!==String(req.user._id));
 for(const recipient of recipients)await notify(req,{recipient,actor:req.user._id,project:data.project._id,task:data.task._id,message:`New comment on "${data.task.title}".`});
 res.json(await data.task.populate(['comments.user','assignee','createdBy']));
});
module.exports=router;
