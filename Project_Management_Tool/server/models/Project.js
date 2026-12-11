const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name:{type:String,required:true,trim:true,maxlength:100},
  description:{type:String,default:''},
  color:{type:String,default:'#315bd6'},
  owner:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
  members:[{type:mongoose.Schema.Types.ObjectId,ref:'User'}]
},{timestamps:true});
module.exports = mongoose.model('Project',schema);
