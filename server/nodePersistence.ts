import fs from 'node:fs';
import path from 'node:path';
import type { StorePersistence } from './store.ts';

export function createNodePersistence(
  filePath = path.resolve(process.cwd(), 'data', 'markit-store.json')
): StorePersistence {
  const dir = path.dirname(filePath);
  const ensureDir = () => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  };
  const keyFile = (key: string) => {
    const safe = key.replace(/[^a-zA-Z0-9._-]/g, '_');
    return path.join(dir, `kv_${safe}.json`);
  };
  return {
    loadRaw() {
      ensureDir();
      if (!fs.existsSync(filePath)) return null;
      return fs.readFileSync(filePath, 'utf8');
    },
    saveRaw(json: string) {
      ensureDir();
      fs.writeFileSync(filePath, json, 'utf8');
    },
    loadKey(key: string) {
      ensureDir();
      const target = keyFile(key);
      if (!fs.existsSync(target)) return null;
      return fs.readFileSync(target, 'utf8');
    },
    saveKey(key: string, json: string) {
      ensureDir();
      fs.writeFileSync(keyFile(key), json, 'utf8');
    },
    deleteKey(key: string) {
      ensureDir();
      const target = keyFile(key);
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    },
  };
}
