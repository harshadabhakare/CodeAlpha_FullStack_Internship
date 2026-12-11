const Notification=require('../models/Notification');
async function notify(req,{recipient,actor,project,task,message}){
  if(String(recipient)===String(actor)) return;
  const item=await Notification.create({recipient,actor,project,task,message});
  req.app.get('io').to(`user:${recipient}`).emit('notification',item);
}
module.exports={notify};
