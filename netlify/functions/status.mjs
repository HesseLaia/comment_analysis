import { publicStatus, json, checkOrigin, AppError } from '../../lib/core.mjs';
export default async request => {
  try { checkOrigin(request); return request.method==='GET'?json(publicStatus()):json({error:'请使用GET请求。'},405); }
  catch(error) { return json({error:error instanceof AppError?error.message:'状态暂时不可用。'},403); }
};
export const config = { path: '/api/status' };
