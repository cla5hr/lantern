// ops.js goes in front. Each operation again and again, and each time the next allocation fails (failAt: see edges.test.js)
for (var name in ops) {
  var other = {}, k = 1, done = 0;
  for (S = fresh(); k < 60000 && done < 2; k += k > 40 ? 1 + (k >> 5) : 1) {
    failAt(k);
    try { ops[name]() } catch (e) { failAt(0); if (e.message !== 'Out of memory') other[e.name + ': ' + e.message] = k }
    if (allocs() > 0) done++;                    // it came to its end without that
    failAt(0);
    try { sound() } catch (e) { other['AFTERWARDS ' + e.message] = k }
    if (k % 40 === 0) S = fresh();
  }
  S = fresh(); for (var z of ['map', 'arr', 'props', 'join', 'regex', 'json']) { try { ops[z](); sound() } catch (e) { other['IN THE END ' + z + ' ' + e.message] = 1 } }
  print(name, JSON.stringify(other));
}
