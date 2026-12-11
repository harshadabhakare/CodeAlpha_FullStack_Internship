const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  project:{type:mongoose.Schema.Types.ObjectId,ref:'Project',required:true},
  title:{type:String,required:true,trim:true,maxlength:160},
  description:{type:String,default:''},
  status:{type:String,enum:['To Do','In Progress','Review','Done'],default:'To Do'},
  priority:{type:String,enum:['Low','Medium','High','Urgent'],default:'Medium'},
  assignee:{type:mongoose.Schema.Types.ObjectId,ref:'User',default:null},
  dueDate:{type:Date,default:null},
  labels:[String],
  attachmentUrl:{type:String,default:''},
  createdBy:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
  comments:[{user:{type:mongoose.Schema.Types.ObjectId,ref:'User'},name:String,text:{type:String,required:true},createdAt:{type:Date,default:Date.now}}],
  activity:[{user:{type:mongoose.Schema.Types.ObjectId,ref:'User'},name:String,action:String,createdAt:{type:Date,default:Date.now}}]
},{timestamps:true});
module.exports = mongoose.model('Task',schema);
