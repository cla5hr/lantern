//# keys of typed arrays that are numbers as text
"use strict"; const t = new Int8Array([1, 2, 3]);
for (const k of ["-1", "1.5", "-0", "NaN", "Infinity", "7", "1", "01", "1e3", "x"]) { try { t[k] = 9 } catch (e) { print("throws") } print(k, t[k], k in t, Reflect.has(t, k), Object.hasOwn(t, k), delete { ...t }[k]) }
print(Object.keys(t).join(), Reflect.defineProperty(t, "-1", { value: 1 }), Reflect.defineProperty(t, "y", { value: 1 }), Reflect.set(t, "1.5", 1), Reflect.deleteProperty(t, "-0"), Reflect.deleteProperty(t, "0"));
//# much garbage in big pieces
let n = 0; for (let i = 0; i < 12; i++) { const a = new Array(200000).fill(i); n += a.length + new Float64Array(100000).length } print(n);
let s = 0; for (let i = 0; i < 4; i++) s += "ab".repeat(20000).split("").length; print(s);
//# compound assignment through keys
const o = { a: 1 }; const l = []; const k = { toString() { l.push("k"); return "a" } }; const a = [1, 2, 3];
for (let i = 0; i < 3; i++) { a[i] += i; a[i]++; --a[i]; a["0"] *= 2; o["a"] += 1 } print(a.join(), o.a); a[1.5] ??= 7; a[-1] = 1; a[-1]--; print(a[1.5], a[-1], Object.keys(a).join());
const sy = Symbol("s"); o[sy] = 1; o[sy] += 2; o[sy]++; print(o[sy]);
for (const f of [() => null[k] ??= 1, () => undefined["x"] += 1, () => null[0]++, () => { let u; u[k] ||= 1 }]) { try { f(); print("no error") } catch (e) { print(e.name) } } print(l.length);
