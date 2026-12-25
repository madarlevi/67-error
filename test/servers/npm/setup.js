// Creates the proxy host through the API of Nginx Proxy Manager, with the same
// values docs/nginx-proxy-manager.md tells you to type into the admin page.
import { call } from '../suite.js';

export async function setupProxyManager(address) {
  const admin = await address('server', 81);
  const post = async (path, data, token) => {
    const body = JSON.stringify(data);
    const response = await call(`${admin}/api${path}`, {
      method: 'POST', body, headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body), ...(token && { authorization: `Bearer ${token}` }) },
    });
    if (response.status >= 300) throw new Error(`${path}: ${response.status} ${response.body}`);
    return JSON.parse(response.body);
  };
  const target = { forward_scheme: 'http', forward_host: 'app', forward_port: 3000 };
  return async () => {
    const { token } = await post('/tokens', { identity: 'admin@example.com', secret: 'only-for-this-test' });
    await post('/nginx/proxy-hosts', {
      domain_names: ['67.test'],
      ...target,
      advanced_config: 'include /etc/nginx/67-error/67-error.conf;\nproxy_read_timeout 2s;',
      locations: [{ path: '/api/', ...target, advanced_config: 'include /etc/nginx/67-error/67-error-api.conf;' }],
    }, token);
  };
}
