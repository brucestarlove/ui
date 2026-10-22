#!/usr/bin/env node
// Converts starscape.biz's star chart records (src/data/projects.yaml,
// families.yaml and figures.yaml) into the JSON these fixtures read, once.
// SOURCE.md names the commit they came from. It parses them with the same
// `yaml` package starscape.biz reads them with, from its own node_modules:
//
//   node test/browser/fixtures/star-chart/convert.mjs ~/projects/starscape.biz
//
// It reads the site and writes only here. The JSON keeps biz's records as
// they are (its `case_study` key included), so the tests pass that key in as
// a site's own (validateChartData's `keys` option).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const biz = resolve(process.argv[2] ?? join(process.env.HOME ?? '', 'projects/starscape.biz'));
const here = fileURLToPath(new URL('.', import.meta.url));
const { parse } = createRequire(join(biz, 'package.json'))('yaml');

const commit = execFileSync('git', ['-C', biz, 'log', '-1', '--format=%H %cs', '--', 'src/data/projects.yaml', 'src/data/families.yaml', 'src/data/figures.yaml'], { encoding: 'utf8' }).trim();
const head = execFileSync('git', ['-C', biz, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const dirty = execFileSync('git', ['-C', biz, 'status', '--porcelain', '--', 'src/data'], { encoding: 'utf8' }).trim();
if (dirty) throw new Error(`starscape.biz has uncommitted changes in src/data:\n${dirty}`);

for (const name of ['projects', 'families', 'figures']) {
  const records = parse(readFileSync(join(biz, 'src/data', `${name}.yaml`), 'utf8')) ?? [];
  writeFileSync(join(here, `${name}.json`), `${JSON.stringify(records, null, 2)}\n`);
  console.log(`${name}.json: ${records.length} records`);
}
console.log(`from starscape.biz ${head} (records last changed in ${commit})`);
