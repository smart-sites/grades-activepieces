const fs = require('fs');

const [bundledFile, sourceFile] = process.argv.slice(2);
const bundled = JSON.parse(fs.readFileSync(bundledFile, 'utf8'));
const source = JSON.parse(fs.readFileSync(sourceFile, 'utf8'));
const manifest = {
  name: source.name,
  version: source.version,
  description: source.description,
  keywords: source.keywords,
  homepage: source.homepage,
  license: source.license,
  author: source.author,
  repository: source.repository,
  bugs: source.bugs,
  type: bundled.type,
  main: bundled.main,
  dependencies: bundled.dependencies,
  files: [...bundled.files, 'README.md', 'LICENSE'],
};
fs.writeFileSync(bundledFile, JSON.stringify(manifest, null, 2) + '\n');
