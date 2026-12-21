export const postgres = /^postgres(?:ql)?:\/\//.test(process.env.DATABASE_URL)
const { PrismaClient } = postgres ? await import('../node_modules/.captainhub/postgres/index.js') : await import('@prisma/client')
export const db = new PrismaClient()

export const workspaceIdentity = { id:'local-workspace', name:'Local Workspace', email:'workspace@localhost', emailVerified:true }
let workspace
export function localWorkspace() {
  return workspace ??= db.user.upsert({where:{id:workspaceIdentity.id},update:{},create:workspaceIdentity})
    .catch(error=>{workspace=undefined;throw error})
}
