const mongoose = require('mongoose');
module.exports = mongoose.model('Notification',new mongoose.Schema({
  recipient:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
  actor:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
  project:{type:mongoose.Schema.Types.ObjectId,ref:'Project'},
  task:{type:mongoose.Schema.Types.ObjectId,ref:'Task'},
  message:{type:String,required:true},
  read:{type:Boolean,default:false}
},{timestamps:true}));
