import fs from 'node:fs';
import path from 'node:path';
import type { StorePersistence } from './store.ts';

export function createNodePersistence(
  filePath = path.resolve(process.cwd(), 'data', 'markit-store.json')
): StorePersistence {
  const dir = path.dirname(filePath);
  return {
    loadRaw() {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      if (!fs.existsSync(filePath)) return null;
      return fs.readFileSync(filePath, 'utf8');
    },
    saveRaw(json: string) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(filePath, json, 'utf8');
    },
  };
}
