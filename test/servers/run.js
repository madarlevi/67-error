// npm run test:servers              all servers
// npm run test:servers -- nginx     only one
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';
import { generate } from '../../src/generator.js';
import { servers } from './servers.js';
import { call, cases } from './suite.js';

const run = promisify(execFile);
const dir = fileURLToPath(new URL('.', import.meta.url));
const dist = fileURLToPath(new URL('../../dist/', import.meta.url));
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(servers);
const unknown = names.filter((name) => !servers[name]);
if (unknown.length) throw new Error(`Unknown server: ${unknown.join(', ')}. Known: ${Object.keys(servers).join(', ')}`);

async function until(check, label) {
  for (let left = 40; ; left -= 1) {
    try { return await check(); } catch (error) {
      if (!left) throw new Error(`${label} did not start: ${error.message}`);
      await sleep(1000);
    }
  }
}

async function testServer(name) {
  const server = servers[name];
  const lines = [];
  const results = [];
  const compose = (...args) => run('docker', ['compose', '-p', `e67-${name}`, '-f', `${dir}${name}/compose.yml`, ...args]);
  const address = async (service, port) => `http://${(await compose('port', service, String(port))).stdout.trim()}`;
  const record = async (title, check) => {
    try { await check(); results.push({ title, ok: true }); lines.push(`  ok    ${title}`); } catch (error) {
      results.push({ title, ok: false }); lines.push(`  FAIL  ${title}\n        ${(error.stderr || error.message).trim().replaceAll('\n', '\n        ')}`);
    }
  };
  try {
    await compose('up', '-d', '--build', '--quiet-pull');
    if (server.setup) await until(await server.setup(address), `${name} setup`);
    const url = await address('server', server.port);
    const control = await address('app', 3001);
    await until(async () => {
      const { status } = await call(`${url}/`, { headers: server.host ? { host: server.host } : {} });
      if (status !== 200) throw new Error(`status ${status}`);
    }, name);
    if (server.check) await record(`config check: ${server.check}`, () => compose('exec', '-T', 'server', ...server.check.split(' ')));
    for (const [title, check] of cases({ url, control, server })) await record(title, check);
  } catch (error) {
    results.push({ title: 'start', ok: false });
    lines.push(`  FAIL  start: ${error.stderr || error.message}`);
  }
  const ok = results.every((result) => result.ok);
  if (!ok) lines.push((await compose('logs', '--no-color', '--tail', '40').catch((error) => ({ stdout: error.message }))).stdout);
  await compose('down', '-v', '--timeout', '2').catch(() => {});
  console.log(`${name} ${server.version}: ${results.filter((result) => result.ok).length}/${results.length}\n${lines.join('\n')}\n`);
  return ok;
}

await generate({ out: dist, mode: 'censored' });
const queue = [...names];
const outcome = [];
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let name = queue.shift(); name; name = queue.shift()) outcome.push(await testServer(name));
}));
console.log(`${outcome.filter(Boolean).length}/${names.length} servers passed`);
process.exitCode = outcome.every(Boolean) ? 0 : 1;
