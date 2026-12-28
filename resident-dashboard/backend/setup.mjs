import { closeSync, openSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
closeSync(openSync('prisma/mysuite.db', 'a'));
execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'db', 'push'], { stdio: 'inherit' });
