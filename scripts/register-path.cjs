const fs = require('fs');
const path = require('path');

const [workDir, packageName] = process.argv.slice(2);
const file = path.join(workDir, 'tsconfig.base.json');
const config = JSON.parse(fs.readFileSync(file, 'utf8'));
config.compilerOptions.paths[packageName] = ['packages/pieces/community/grades/src/index.ts'];
fs.writeFileSync(file, JSON.stringify(config, null, 2) + '\n');
