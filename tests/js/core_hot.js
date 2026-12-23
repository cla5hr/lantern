'use strict';
// Random programs for the translator (flit/jit.tlw): functions that run hot with one kind of values and then meet others.
// make(seed) gives the source; what it prints must be the same in Node.
function make(seed) {
  let s = seed * 2654435761 >>> 0 || 1; const R = n => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % n; }, P = a => a[R(a.length)];
  const nums = ['0', '1', '-1', '2', '7', '31', '255', '65535', '1e9', '2147483647', '-2147483648', '4294967295', '0.5', '-0.5', '1.5', '-0', 'NaN', 'Infinity', '1e300', '3.25'], odd = ['"a"', '"12"', 'null', 'undefined', 'true', 'false', '[]', '[3]', '{}', '({ valueOf() { return 5; } })', '10n', '""'];
  const V = ['a', 'b', 'c', 'd', 'x', 'y', 'i'], ops = ['+', '-', '*', '+', '-', '&', '|', '^', '<<', '>>', '>>>', '/', '%'], cmp = ['<', '<=', '>', '>=', '==', '!=', '===', '!=='];
  let depth = 0, inLoop = 0;
  const E = d => { if (d <= 0 || R(5) === 0) return R(3) ? P(V) : P(nums.slice(0, 13)); switch (R(20)) {
    case 0: return '(' + E(d - 1) + ' | 0)';
    case 1: return '(' + E(d - 1) + ' & ' + P(['255', '1023', '-4', '65535', '31']) + ')';
    case 2: return 'Math.imul(' + E(d - 1) + ', ' + E(d - 1) + ')';
    case 3: return 'arr[' + E(d - 1) + ' & 7]';
    case 4: return P(['i32', 'i32', 'i32', 'i8', 'i16', 'u16', 'u32', 'uc']) + '[' + E(d - 1) + ' & 7]';
    case 5: return P(['f64', 'f64', 'f32']) + '[' + E(d - 1) + ' & 7]';
    case 6: return 'u8[' + E(d - 1) + ' >> 2 & 7]';
    case 7: return 'o.' + P(['p', 'q', 'r', 'm']);
    case 8: return '(' + E(d - 1) + ' ' + P(cmp) + ' ' + E(d - 1) + ' ? ' + E(d - 1) + ' : ' + E(d - 1) + ')';
    case 9: return '(- ' + E(d - 1) + ')';
    case 10: return '(~' + E(d - 1) + ')';
    case 11: return '(+' + E(d - 1) + ')';
    case 12: return 'g' + R(2) + '(' + E(d - 1) + ', ' + E(d - 1) + ')';
    case 13: return 'i32[' + E(d - 1) + ' >> 2 & 7]';
    case 14: return '(' + E(d - 1) + ' >> ' + R(32) + ' & ' + P(['31', '255', '1']) + ')';
    case 15: return P(['up', 'glob']);
    default: return '(' + E(d - 1) + ' ' + P(ops) + ' ' + E(d - 1) + ')'; } };
  const S = d => { const k = R(d > 0 ? 17 : 8); switch (k) {
    case 0: case 1: case 2: return P(V.slice(0, 6)) + ' ' + P(['=', '=', '+=', '-=', '*=', '|=', '^=', '&=']) + ' ' + E(3) + ';';
    case 3: return 'o.' + P(['p', 'q', 'r', 'm']) + ' ' + P(['=', '+=']) + ' ' + E(2) + ';';
    case 4: return P(['arr', 'arr', 'arr', 'i32', 'i32', 'f64', 'f64', 'u8', 'u8', 'i8', 'i16', 'u16', 'u32', 'f32', 'uc']) + '[' + E(1) + ' & 7] = ' + E(2) + ';';
    case 5: return P(V.slice(0, 6)) + P(['++', '--']) + ';';
    case 6: return P(['up', 'glob']) + ' = ' + E(2) + ';';
    case 7: return P(V.slice(0, 6)) + ' = o.f(' + E(1) + ');';
    case 8: case 9: return 'if (' + E(2) + ' ' + P(cmp) + ' ' + E(2) + ') { ' + B(d - 1) + ' }' + (R(2) ? ' else { ' + B(d - 1) + ' }' : '');
    case 10: { if (inLoop > 1) return S(0); inLoop++; const t = 'for (let ' + P(['i', 'k']) + '1 = 0; ' + 'N1 < ' + (2 + R(12)) + '; N1++) { ' + B(d - 1) + ' }'; inLoop--; const nm = /let (\w1)/.exec(t)[1] + depth++; return t.replace(/let \w1/, 'let ' + nm).replace(/N1/g, nm); }
    case 11: return 'switch (' + E(1) + ' & 7) { case 0: ' + B(d - 1) + ' break; case 1: case 2: ' + B(d - 1) + ' break; case 3: ' + B(d - 1) + ' case 4: ' + B(d - 1) + ' break; case 5: x = 5; break; default: ' + B(d - 1) + ' }';
    case 12: return 'try { ' + B(d - 1) + (R(3) ? '' : ' if (' + E(1) + ' > 100) throw ' + E(1) + ';') + ' } catch (e) { ' + P(V.slice(0, 6)) + ' = typeof e === "number" ? e : 1; }';
    case 13: return 'if (' + E(1) + ') { ' + B(d - 1) + ' }';
    case 14: return inLoop ? 'if (' + E(1) + ' === ' + E(1) + ') ' + P(['continue', 'break']) + ';' : 'c = o.g(d, ' + E(1) + ');';
    case 15: return 'o = new K(' + E(1) + ', ' + E(1) + ');';
    default: return '{ let n' + depth + ' = ' + E(2) + '; const fn = () => n' + depth + ' + ' + E(1) + '; ' + P(V.slice(0, 6)) + ' = fn(); n' + (depth++) + '++; }'; } };
  const B = d => { let t = ''; for (let k = 1 + R(3); k > 0; k--) t += S(d) + ' '; return t.trim(); };
  let t = 'var glob = 3, out = [];\nfunction show(v) { return typeof v === "number" ? (Object.is(v, -0) ? "-0" : String(v)) : typeof v === "bigint" ? v + "n" : typeof v === "object" && v !== null ? "obj" : typeof v + " " + String(v).slice(0, 60); }\n';
  t += 'class K { constructor(p, q) { this.p = p; this.q = q; this.r = 1; } f(x) { return this.p + x; } g(x, y) { this.r = x; return this.q; } get m() { return this.r; } set m(v) { this.q = v; } }\nclass L extends K { constructor(p, q) { super(p, q); this.z = 1; } f(x) { return super.f(x) | 0; } }\n';
  t += 'var arr = [1, 2, 3, 4, 5, 6, 7, 8], i32 = new Int32Array(8), f64 = new Float64Array(8), u8 = new Uint8Array(8), up = 1;\nvar i8 = new Int8Array(8), i16 = new Int16Array(8), u16 = new Uint16Array(8), u32 = new Uint32Array(8), f32 = new Float32Array(8), uc = new Uint8ClampedArray(8);\n';
  t += 'function g0(a, b) { ' + P(['return a + b;', 'return a < b ? a : b;', 'return a * 2 - b;', 'var c = a & 15; return c + b;']) + ' }\nfunction g1(a, b) { ' + P(['return (a ^ b) >>> 1;', 'if (a > b) return b; return a;', 'return a;', 'let k = 0; while (k < 3) k++; return k + a;']) + ' }\n';
  const nf = 1 + R(3); for (let f = 0; f < nf; f++) { const locals = R(2); t += (locals ? '(function () { let up = 5; ' : '') + (locals ? 'globalThis.f' + f + ' = ' : '') + 'function f' + f + '(a, b, o) { let c = ' + P(nums) + ', d = 0, x = ' + P(nums) + ', y = 1; for (let i = 0; i < ' + (3 + R(20)) + '; i++) { ' + (inLoop = 1, B(2)) + ' } ' + (inLoop = 0, B(1).replace(/\bi\b/g, 'd')) + ' return ' + P(['x', 'c + d', 'y', 'a', '[a, b, c, d, x, y].map(show).join()']) + '; }' + (locals ? ' })();' : '') + '\n'; }
  t += 'var args = [' + Array.from({ length: 6 }, () => '[' + P(nums) + ', ' + P(nums) + ']').join(', ') + ', [' + P(odd) + ', ' + P(nums) + '], [' + P(nums) + ', ' + P(odd) + '], [' + P(odd) + ', ' + P(odd) + ']];\n';
  t += 'for (var round = 0; round < 60; round++) { var k = round < 25 ? round % 2 : round < 40 ? round % 6 : round % 9; ' + Array.from({ length: nf }, (_, f) => 'try { out.push(show(f' + f + '(args[k][0], args[k][1], round % 7 === 6 ? new L(args[k][1], 2) : new K(1, args[k][0])))); } catch (e) { out.push("E" + (e && e.name)); }').join(' ') + ' if (round % 10 === 9) { out.push([].concat(arr.map(show), Array.from(i32), Array.from(f64).map(show), Array.from(u8), Array.from(i8), Array.from(i16), Array.from(u16), Array.from(u32), Array.from(f32).map(show), Array.from(uc), show(glob), show(up)).join()); for (var q = 0; q < 8; q++) { arr[q] = q + 1; i32[q] = q * 1000; f64[q] = q / 2; } } }\n';
  return t + 'var h = 0; for (var line of out) { for (var z = 0; z < line.length; z++) h = h * 31 + line.charCodeAt(z) | 0; } print(h, out.length); print(out.join("\\n").slice(0, 60000));\n';
}
module.exports = make;
