// First word: what to fill the memory with. things: to the brim with one kind of thing at a time; the script catches the error, throws half of them away and goes on
function fill(f) { var hold = [], n = 0; for (var k = 0; k < 4; k++) try { for (var i = 0; ; i++) hold.push(f(i)) } catch (e) { if (e.message !== 'Out of memory' && e.message !== 'Array buffer allocation failed') throw e; n++; hold.length >>= 1 } return n }
var deep = null; for (var i = 0; i < 60; i++) { var l = []; for (var j = 0; j < 999; j++) l.push({}); l.push(deep); deep = l }
var kinds = { tiny: i => new Uint8Array(3), small: i => new Uint8Array(6000), buffer: i => new ArrayBuffer(4e5), map: i => new Map([[i, i]]), object: i => ({ ['a' + i % 5000]: i }), text: i => 's'.repeat(1000) + i, regexp: i => new RegExp('a{1,3}b(c|d)' + i), code: i => new Function('a', 'return a + ' + i), long: i => new Array(3000).fill(i), weak: i => new WeakRef({}) };
if (scriptArgs[0] === 'things') for (var k in kinds) print(k, fill(kinds[k]));
function table(kind, m) {                         // grows until there is no room for the next size
  var hold = [], n = 0;
  try { for (;;) hold.push(new Int32Array(1e5)) } catch (e) { hold.length >>= 1 }
  try { if (kind === 'symbols') for (;; n++) Symbol.for('a' + n); else if (kind === 'map') for (;; n++) m.set(n, n); else for (;; n++) m.add(n) } catch (e) { if (e.message !== 'Out of memory') print(e) }
  return n;
}
for (var kind of scriptArgs[0] === 'things' ? [] : scriptArgs) {                  // and is used afterwards
  var m = kind === 'map' ? new Map : new Set, n = table(kind, m), fresh = [];
  try { for (var i = 0; i < 20; i++) fresh.push(new Int32Array(1e5).fill(0x41414141)) } catch (e) { }              // over what has been given back
  if (kind === 'map') { var ok = m.size === n && m.get(5) === 5 && m.get(n - 1) === n - 1 && !m.has(-1); m.clear(); m.set('x', 1); print(kind, ok, m.get('x')) }
  else if (kind === 'set') { var ok = m.size === n && m.has(5) && !m.has(-1); m.clear(); m.add('x'); print(kind, ok, m.has('x')) }
  else print(kind, Symbol.keyFor(Symbol.for('a77')));
  m.clear(); m = null; fresh = null; gc();
}
