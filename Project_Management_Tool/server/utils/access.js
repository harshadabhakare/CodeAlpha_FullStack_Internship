const Project=require('../models/Project');
async function projectAccess(projectId,userId){
  return Project.findOne({_id:projectId,members:userId});
}
module.exports={projectAccess};
