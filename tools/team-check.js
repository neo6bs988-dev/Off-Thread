'use strict';
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');

function check(tasks, id, files = []) {
  const keys = new Set(), paths = [];
  const clean = s => typeof s === 'string' && s.trim() ? s.trim().toLowerCase() : null;
  for (const task of tasks) {
    if (!/^OT-\d{3}$/.test(task.id) || !clean(task.owner) || !clean(task.reviewer) ||
        clean(task.owner) === clean(task.reviewer) || !Array.isArray(task.paths) || !task.paths.length)
      throw Error('Invalid assignment: '+task.id);
    for (const key of [task.id, clean(task.outcome)]) {
      if (!key || keys.has(key)) throw Error('Missing or duplicate task/outcome');
      keys.add(key);
    }
    for (const path of task.paths) {
      if (!/^[\w.-]+(?:\/[\w.-]+)*$/.test(path) || path.split('/').some(s=>/^\.+$/.test(s)))
        throw Error('Invalid relative path');
      const p = path.toLowerCase()+'/';
      if (paths.some(q=>p.startsWith(q)||q.startsWith(p))) throw Error('Overlapping ownership: '+path);
      paths.push(p);
    }
  }
  const task = tasks.find(t=>t.id===id);
  if (!task) throw Error('Unknown assignment');
  for (const f of files) if (!task.paths.some(p=>f===p||f.startsWith(p+'/')))
    throw Error('Outside assignment: '+JSON.stringify(f));
}

if (require.main === module) {
  const [registry,id,base] = process.argv.slice(2);
  if (!/^[a-f0-9]{40}$/.test(base)) throw Error('Supply registry, task ID and full base SHA');
  const git = (...args)=>execFileSync('git',args,{encoding:'utf8'}).split('\0').filter(Boolean);
  const files = new Set([...git('diff','--no-renames','--name-only','-z',base,'HEAD','--'),
    ...git('diff','--no-renames','--name-only','-z','HEAD','--'),
    ...git('diff','--cached','--no-renames','--name-only','-z','HEAD','--'),
    ...git('ls-files','--others','--exclude-standard','-z')]);
  check(JSON.parse(fs.readFileSync(registry,'utf8')),id,files);
  console.log(id,files.size,'paths checked');
}
module.exports = check;
