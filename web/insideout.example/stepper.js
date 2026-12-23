import { assemble, step, machine, names, hex } from './wick.js';
const $ = id => document.getElementById(id);
const PROGRAMS = [
  '; a0 collects, t0 counts\n  lis a0, 0\n  lis t0, 1\n  lis t1, 11\nmore: add a0, a0, t0\n  addi t0, t0, 1\n  blt t0, t1, more\n  brk',
  '; of a0 and a1, as Euclid did it\n  lis a0, 1071\n  lis a1, 462\nmore: beq a1, zero, done\n  rem t0, a0, a1\n  add a0, a1, zero\n  add a1, t0, zero\n  j more\ndone: brk',
  '; twelve months\n  lis a0, 0\n  lis a1, 1\n  lis t1, 12\nmore: add t0, a0, a1\n  add a0, a1, zero\n  add a1, t0, zero\n  addi t1, t1, -1\n  bne t1, zero, more\n  brk',
  '; what happens then is up to the system\n  lis a0, 7\n  lis a1, 0\n  div a0, a0, a1\n  brk'];
let code = [], m = machine(), timer = 0;
function say(t, bad) { $('say').textContent = t; $('say').style.color = bad ? '#b3260b' : ''; }
function show() {
  $('list').textContent = '';
  code.forEach((c, i) => { const d = document.createElement('div'), n = document.createElement('i'); n.textContent = hex(c.word); d.append(n, c.text); if (i === m.pc) d.className = 'now'; $('list').append(d); });
  names.forEach((n, i) => { const s = $('regs').children[i]; s.lastChild.data = m.r[i]; s.className = i && i === m.changed ? 'new' : ''; });
}
function load() { stop(); m = machine(); try { code = assemble($('text').value); say(''); } catch (e) { code = []; say(e.message, true); } show(); }
function stop() { clearInterval(timer); timer = 0; $('run').textContent = 'Run'; }
function go() {
  try { if (!step(m, code)) { stop(); say(code.length ? 'Stopped after ' + m.steps + ' steps. a0 is ' + m.r[1] + '.' : ''); } else say('Step ' + m.steps); }
  catch (e) { stop(); say(e.message, true); }
  show();
}
names.forEach(n => { const s = document.createElement('span'), b = document.createElement('b'); b.textContent = n; s.append(b, '0'); $('regs').append(s); });
$('one').onclick = () => { stop(); go(); };
$('run').onclick = () => { if (timer) stop(); else { timer = setInterval(go, 160); $('run').textContent = 'Hold'; } };
$('again').onclick = load; $('text').oninput = load;
$('which').onchange = () => { $('text').value = PROGRAMS[$('which').value]; load(); };
$('text').value = PROGRAMS[0]; load();
