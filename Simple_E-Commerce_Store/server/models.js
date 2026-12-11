import mongoose from 'mongoose';
const userSchema=new mongoose.Schema({name:{type:String,required:true},email:{type:String,required:true,unique:true},password:{type:String,required:true}},{timestamps:true});
const productSchema=new mongoose.Schema({name:String,category:String,price:Number,oldPrice:Number,description:String,image:String,badge:String,rating:Number,stock:Number},{timestamps:true});
const orderSchema=new mongoose.Schema({user:{type:mongoose.Schema.Types.ObjectId,ref:'User'},items:[{product:{type:mongoose.Schema.Types.ObjectId,ref:'Product'},name:String,price:Number,quantity:Number,image:String}],total:Number,address:String,status:{type:String,default:'Confirmed'}},{timestamps:true});
export const User=mongoose.model('User',userSchema);
export const Product=mongoose.model('Product',productSchema);
export const Order=mongoose.model('Order',orderSchema);
