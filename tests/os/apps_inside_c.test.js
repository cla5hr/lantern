'use strict';
// "Pause and look inside" in the Editor with a program in C.   node tests/os/apps_inside_c.test.js [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), peek = require('./peek.js'), t = require('./apps_host.js')('c'), files = {};
(function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) walk(path.join(d, e.name), pre + e.name + '/'); else files[pre + e.name] = fs.readFileSync(path.join(d, e.name)); }); })(path.join(ROOT, 'share/c'), 'share/c/');
files['share/home/Documents/jars.c'] = ['#include <stdio.h>', 'struct Jar { const char *name; int pebbles; struct Jar *next; };', 'static struct Jar jars[] = {{"Ash", 9}, {"Birch", 31}, {"Fir", 5}};', 'int fullest(struct Jar *all, int n) {', '    int best = 0, most = 0;', '    for (int i = 0; i < n; i++) {', '        int here = all[i].pebbles;',
  '        if (here > most)', '            best = i;', '    }', '    return best;', '}', 'int main(void) {', '    int *odd = 300;', '    int k = fullest(jars, 3);', '    printf("%s\\n", jars[k].name);', '    fflush(stdout);', '    return jars[k].next->pebbles;', '}', ''].join('\n');
files['share/home/Documents/wrong.c'] = 'int main(void) {\n    int a = b;\n    return a;\n}\n';
files['apps/editor.lx'] = peek.made('apps/editor.tlw');
t.start({ programs: { 'bin/cc.lx': 'bin/cc.tlw' }, files: files, limit: 100000 });
var p = peek.at(t.h, 'apps/editor.lx');
function until(f, ms) { for (var i = 0; i < (ms || 12000) / 100; i++) { if (f()) return true; t.wait(100); } return false; }
function held(what, says) { t.check(what, until(function () { return p('_it.held') && p('_it.says').indexOf(says || '') >= 0; }) ? 'yes' : p('_it.says') + ' / ' + p('_done') + ' / ' + p('_out.buf'), 'yes'); }
function v(n) { var r = p('_it.rows', 2).filter(function (r) { return r.name === n; })[0]; return r && r.val; }
function line(n) { t.key('g', 2); t.wait(300); t.type(String(n)); t.key('Enter'); t.wait(200); }
t.key('Escape'); t.launch('jars.c'); t.wait(900); t.find(); line(8); t.key('F9'); t.key('F5'); held('a red dot in C', 'line 8'); t.wait(300); t.shot('paused');
t.check('its variables', [v('here'), v('i'), v('most'), v('best'), v('n')], ['9', '0', '0', '0', '3']); t.check('its structs', v('jars'), /^\[{ name: "Ash", pebbles: 9, next: null }, { name: "Birch"/); t.check('the calls', p('_it.k.frames', 4).map(function (f) { return f.f.name + ' ' + f.line; }), ['fullest 8', 'main 15']);
t.key('F5'); held('the next time round', 'line 8'); t.check('changed', p('_it.rows', 2).filter(function (r) { return r.now === 1; }).map(function (r) { return r.name; }), ['here', 'i']);
t.key('F9'); t.key('F5'); held('a null pointer', 'null pointer'); t.wait(300); t.shot('crash'); t.check('where', p('_it.line'), 18); t.check('the output, and what the compiler warned of', p('_out.buf'), /^\S*jars.c:14:\d+: warning[^]*Fir\njars: used a null pointer\njars.c:18: stopped in main\n$/); t.key('F5', 1); t.wait(600); t.check('over', p('_done').slice(0, 13), 'Crashed after');
t.key('Escape'); t.launch('wrong.c'); t.wait(900); t.key('F5'); t.wait(2500); t.shot('wrong'); t.check('a mistake in the text', p('_out.buf'), /wrong\.c:2:\d+: error/); t.check('where it is', p('t.names') !== null && p('_pid'), 0);
t.done();
