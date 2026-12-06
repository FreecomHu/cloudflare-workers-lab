import { setTimeout as delay } from 'node:timers/promises';
import { verifyEndpoints } from './check-endpoints.mjs';

const api = process.env.API_BASE_URL;
const site = process.env.SITE_BASE_URL;
for (const [value, name] of [[api, 'freecomhu-pig61-api'], [site, 'freecomhu-pig61-site']]) {
  if (!value) throw new Error('Set API_BASE_URL and SITE_BASE_URL to the two deployed URLs.');
  const url = new URL(value);
  if (url.protocol !== 'https:' || !url.hostname.startsWith(`${name}.`) || !url.hostname.endsWith('.workers.dev')) {
    throw new Error('Live checks are restricted to the two dedicated learning Workers on workers.dev.');
  }
}
for (let attempt = 1; attempt <= 6; attempt++) {
  try {
    await verifyEndpoints(api, site);
    console.log('Live verification passed for both learning Workers.');
    break;
  } catch (error) {
    if (attempt === 6) throw error;
    console.log(`Deployment propagation check ${attempt}/6 not ready; retrying in 10 seconds.`);
    await delay(10000);
  }
}
