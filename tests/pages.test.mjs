import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import test from 'node:test';

// Project Pages serves dist under a repository path, not the domain root.
test('the built website serves its entry point and assets under a project path', async (t) => {
  const prefix = '/helios-demo/';
  const dist = new URL('../dist/', import.meta.url);
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path.startsWith(prefix)) {
      const file = await readFile(new URL(path.slice(prefix.length) || 'index.html', dist)).catch(() => undefined);
      if (file) return res.end(file);
    }
    res.writeHead(404).end();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));

  const page = new URL(prefix, `http://127.0.0.1:${server.address().port}`);
  const response = await fetch(page);
  assert.equal(response.status, 200, 'Pages must have a built index.html');
  const html = await response.text();
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)];
  const styles = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)];
  assert.ok(scripts.length && styles.length, 'the entry point must load the frontend JS and CSS');
  const images = [...html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)];
  for (const [, reference] of [...scripts, ...styles, ...images]) {
    const asset = new URL(reference, page);
    assert.equal(asset.origin, page.origin, `${reference} must be hosted with the site`);
    assert.equal((await fetch(asset)).status, 200, `${reference} must resolve under the project path`);
  }
});
