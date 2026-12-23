import { readFile, stat } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';

const { software } = JSON.parse(await readFile(new URL('../data/software.json', import.meta.url), 'utf8'));
const ids = new Set(process.argv.slice(2));
const jobs = new Map();
for (const item of software) {
  if (ids.size && !ids.has(item.id)) continue;
  for (const key of ['homepage', 'downloadUrl', 'icon']) {
    const url = item[key];
    if (!url) continue;
    if (!jobs.has(url)) jobs.set(url, []);
    jobs.get(url).push({ id: item.id, key });
  }
}
for (const id of ids) {
  if (!software.some(item => item.id === id)) throw new Error(`未知软件：${id}`);
}

async function probe(url) {
  if (/^\/(?!\/)/.test(url)) {
    const root = new URL('../public/', import.meta.url);
    const file = new URL(url.slice(1), root);
    if (!file.href.startsWith(root.href)) return { error: '非法站内路径' };
    return (await stat(file).catch(() => null))?.isFile() ? {} : { error: '本地文件缺失' };
  }
  if (!url.startsWith('https://')) return { error: '非 HTTPS 地址' };
  try {
    // 只检查响应头，避免下载完整安装包。部分官网不支持 HEAD。
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    await res.body?.cancel();
    if ([404, 410].includes(res.status)) return { error: `HTTP ${res.status}` };
    if (!res.ok) return { warning: `HTTP ${res.status}` };
    if (!res.url.startsWith('https://')) return { warning: '跳转到非 HTTPS 地址' };
    return { type: res.headers.get('content-type') || '' };
  } catch (e) {
    return { warning: e.cause?.code || e.name };
  }
}

let broken = 0, unsure = 0;
const queue = jobs.entries();
async function worker() {
  for (const [url, refs] of queue) {
    const { error, warning, type } = await probe(url);
    const iconIssue = type !== undefined && !/^image\//i.test(type);
    const affected = refs.filter(ref => error || warning || (ref.key === 'icon' && iconIssue));
    if (affected.length) {
      if (error) broken++; else unsure++;
      console.log(error ? '失效' : '待复核', error || warning || `图标类型 ${type || '未知'}`,
        affected.map(ref => `${ref.id}.${ref.key}`).join(', '), url);
    }
    await wait(200);
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
console.log(`共 ${jobs.size} 个地址，失效 ${broken}，待复核 ${unsure}`);
if (broken) process.exitCode = 1;
