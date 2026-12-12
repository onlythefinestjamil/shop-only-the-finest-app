/**
 * npm's file: override links decode-uri-component one directory too high
 * (node_modules/query-string/packages instead of the repo packages folder).
 * Point every installed copy at packages/decode-uri-component.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const source = path.join(root, 'packages', 'decode-uri-component');

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name !== 'node_modules' && entry.name !== 'decode-uri-component') continue;
    const full = path.join(dir, entry.name);
    const isDecoderDir = entry.name === 'decode-uri-component' && (entry.isDirectory() || entry.isSymbolicLink());
    if (isDecoderDir) {
      const pkg = path.join(full, 'package.json');
      let isDecoder = entry.isSymbolicLink();
      if (!isDecoder && fs.existsSync(pkg)) {
        try {
          isDecoder = JSON.parse(fs.readFileSync(pkg, 'utf8')).name === 'decode-uri-component';
        } catch {
          isDecoder = false;
        }
      }
      if (isDecoder && path.resolve(full) !== path.resolve(source)) {
        fs.rmSync(full, { recursive: true, force: true });
        fs.symlinkSync(source, full);
      }
    }
    if (entry.isDirectory() && entry.name === 'node_modules') walk(full);
  }
}

walk(path.join(root, 'node_modules'));
