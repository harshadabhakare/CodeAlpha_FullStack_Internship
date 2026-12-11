const router=require('express').Router(),auth=require('../middleware/auth'),Notification=require('../models/Notification');
router.use(auth);
router.get('/',async(req,res)=>res.json(await Notification.find({recipient:req.user._id}).populate('actor','name').populate('project','name').sort({createdAt:-1}).limit(50)));
router.patch('/:id/read',async(req,res)=>{const n=await Notification.findOneAndUpdate({_id:req.params.id,recipient:req.user._id},{read:true},{new:true});if(!n)return res.sendStatus(404);res.json(n)});
router.patch('/read-all',async(req,res)=>{await Notification.updateMany({recipient:req.user._id,read:false},{read:true});res.json({message:'All notifications marked as read.'})});
module.exports=router;
