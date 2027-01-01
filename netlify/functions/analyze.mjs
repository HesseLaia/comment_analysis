import { analysisHandler } from '../../lib/core.mjs';
export default async request => analysisHandler(request);
export const config = {
  path: '/api/analyze',
  rateLimit: { windowLimit: 8, windowSize: 60, aggregateBy: ['ip','domain'] }
};
