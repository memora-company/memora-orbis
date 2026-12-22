// Finds the Orbis build that the benchmark scripts measure:
//   1. ORBIS_TARGET, when set
//   2. ../memora-browser, the engine source checkout (needs `npm run build`)
//   3. the published package, installed by `npm install` in this repository
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const PACKAGE = '@memoracompany/memora-orbis';

export function resolveTarget(root) {
  if (process.env.ORBIS_TARGET) return path.resolve(process.env.ORBIS_TARGET);
  const checkout = path.resolve(root, '..', 'memora-browser');
  if (fs.existsSync(checkout)) return checkout;
  return path.join(root, 'node_modules', ...PACKAGE.split('/'));
}

// Folder of a dependency of the target. npm may install it next to the target instead of inside it.
export function dependencyDir(target, name) {
  try {
    return path.dirname(createRequire(path.join(target, 'package.json')).resolve(`${name}/package.json`));
  } catch {
    return path.join(target, 'node_modules', name);
  }
}
