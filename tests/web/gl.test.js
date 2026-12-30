// WebGL in Moth: pictures against a reference, the interface, random calls with odd arguments, shaders without end.
// node tests/web/gl.test.js [--check] [rounds of random calls] [first seed]
'use strict';
var S = require('./script.js'), R = require('./glsl_rand.js'), a = process.argv.slice(2), ck = a.indexOf('--check') >= 0, n = a.filter(function (x) { return x[0] !== '-'; }), rounds = +n[0] || 25, from = +n[1] || 0;
var r = S.run(['gl', 'gl_api'], { check: ck }), fail = r.fail, pass = r.pass;

// ---- random calls: nothing may stop the page, and afterwards a new context works as if nothing had been -----------------------------------------------
var FUZZ = function (seed, calls, shaders) {
  var s = seed * 7919 + 1; function rnd(n) { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x6d2b79f5 | 0; return (s >>> 8) % n; } function pick(l) { return l[rnd(l.length)]; }
  var c = document.createElement('canvas'); c.width = 1 + rnd(90); c.height = 1 + rnd(70); document.body.appendChild(c);
  var gl = c.getContext('webgl', { alpha: !!rnd(2), depth: !!rnd(4), stencil: !!rnd(2), premultipliedAlpha: !!rnd(2), preserveDrawingBuffer: !!rnd(2) }), K = [], F = [], P = WebGLRenderingContext.prototype, have = { Buffer: [], Texture: [], Program: [], Shader: [], Framebuffer: [], Renderbuffer: [], Loc: [], Vao: [] }, thrown = 0, errors = 0;
  Object.getOwnPropertyNames(P).forEach(function (k) { var d = Object.getOwnPropertyDescriptor(P, k); if (typeof d.value === 'number') K.push(d.value); else if (typeof d.value === 'function' && k !== 'constructor') F.push(k); });
  gl.getExtension('OES_element_index_uint'); gl.getExtension('OES_standard_derivatives'); gl.getExtension('EXT_blend_minmax'); var va = gl.getExtension('OES_vertex_array_object'), inst = gl.getExtension('ANGLE_instanced_arrays');
  function floats(n) { var f = new Float32Array(n); for (var i = 0; i < n; i++) f[i] = pick([rnd(400) / 100 - 2, rnd(400) / 100 - 2, rnd(400) / 100 - 2, 0, 1, -1, 1e30, NaN, Infinity, rnd(9000)]); return f; }
  function view() { return pick([floats(rnd(200)), new Uint8Array(rnd(3000)).map(function () { return rnd(256); }), new Uint16Array(rnd(300)).map(function () { return rnd(40); }), new Uint8Array(rnd(300)).map(function () { return rnd(12); }), new Uint32Array(rnd(100)).map(function () { return rnd(50); }), new ArrayBuffer(rnd(99)), null, [1, 2, 3, 4], new Uint8Array(65536)]); }
  function any() { return pick([0, 1, 2, 3, 4, 5, 8, 16, 32, -1, 64, 0.5, rnd(100), rnd(5000), 1e9, -1e9, NaN, pick(K), pick(K), pick(K), pick(K), true, undefined, null, 'x', view(), floats(16), pick(have[pick(Object.keys(have))]) || null]); }
  var good = [gl.createProgram()]; [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].forEach(function (t, i) { var x = gl.createShader(t); gl.shaderSource(x, shaders[i]); gl.compileShader(x); if (gl.getShaderInfoLog(x)) console.log(gl.getShaderInfoLog(x)); gl.attachShader(good[0], x); }); gl.linkProgram(good[0]); have.Program.push(good[0]); have.Loc.push(gl.getUniformLocation(good[0], 'm'), gl.getUniformLocation(good[0], 't'), gl.getUniformLocation(good[0], 'k'));
  function sensible() {                          // calls that mostly fit together, so that something gets drawn
    var b, t, w; switch (rnd(16)) {
      case 0: b = gl.createBuffer(); have.Buffer.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, floats(4 * (3 + rnd(300))), gl.STATIC_DRAW); gl.enableVertexAttribArray(rnd(3)); gl.vertexAttribPointer(rnd(3), 1 + rnd(4), pick([gl.FLOAT, gl.FLOAT, gl.UNSIGNED_BYTE, gl.SHORT, gl.BYTE, gl.UNSIGNED_SHORT]), !!rnd(2), rnd(4) * 4, rnd(3) * 4); break;
      case 1: b = gl.createBuffer(); have.Buffer.push(b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(3 * (1 + rnd(200))).map(function () { return rnd(1 + rnd(200)); }), gl.STATIC_DRAW); break;
      case 2: t = gl.createTexture(); have.Texture.push(t); gl.activeTexture(gl.TEXTURE0 + rnd(3)); gl.bindTexture(gl.TEXTURE_2D, t); w = pick([[4, 4], [8, 2], [1, 1], [16, 16], [5, 7], [64, 64]]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w[0], w[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, rnd(3) ? new Uint8Array(w[0] * w[1] * 4).map(function () { return rnd(256); }) : null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pick([gl.NEAREST, gl.LINEAR, gl.LINEAR_MIPMAP_LINEAR, gl.NEAREST_MIPMAP_NEAREST])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, pick([gl.REPEAT, gl.CLAMP_TO_EDGE, gl.MIRRORED_REPEAT])); if (rnd(2)) gl.generateMipmap(gl.TEXTURE_2D); break;
      case 3: gl.useProgram(rnd(9) ? good[0] : pick(have.Program)); break; case 4: gl.enable(pick([gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.STENCIL_TEST, gl.SCISSOR_TEST, gl.POLYGON_OFFSET_FILL])); break; case 5: gl.disable(pick([gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.STENCIL_TEST, gl.SCISSOR_TEST])); break;
      case 6: gl.uniformMatrix4fv(have.Loc[0], false, floats(16)); break; case 7: gl.viewport(rnd(40) - 20, rnd(40) - 20, rnd(200), rnd(200)); gl.scissor(rnd(40) - 20, rnd(40) - 20, rnd(200), rnd(200)); break; case 8: gl.clear(rnd(8) * 256 & 0x4500 | (rnd(2) ? 0x4000 : 0)); break;
      case 9: b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, rnd(2) ? b : null); if (have.Texture.length) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pick(have.Texture), 0); t = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, t); gl.renderbufferStorage(gl.RENDERBUFFER, pick([gl.DEPTH_COMPONENT16, gl.DEPTH_STENCIL]), 16, 16); if (rnd(2)) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, t); break;
      case 10: gl.uniform1i(have.Loc[1], rnd(4)); gl.uniform1f(have.Loc[2], rnd(100) / 50); break; case 11: gl.blendFunc(pick([0, 1, gl.SRC_ALPHA, gl.DST_COLOR, gl.SRC_ALPHA_SATURATE]), pick([0, 1, gl.ONE_MINUS_SRC_ALPHA, gl.DST_ALPHA])); gl.stencilOp(pick([gl.KEEP, gl.REPLACE, gl.INCR_WRAP]), gl.DECR, pick([gl.INVERT, gl.INCR, gl.ZERO])); gl.stencilFunc(gl.NEVER + rnd(8), rnd(9), rnd(256)); gl.depthFunc(gl.NEVER + rnd(8)); break;
      case 12: gl.drawElements(rnd(7), rnd(300), gl.UNSIGNED_SHORT, rnd(4) * 2); break; case 13: b = va.createVertexArrayOES(); have.Vao.push(b); va.bindVertexArrayOES(rnd(3) ? null : pick(have.Vao)); break; case 14: inst.vertexAttribDivisorANGLE(rnd(3), rnd(3)); inst.drawArraysInstancedANGLE(rnd(7), rnd(5), rnd(60), rnd(5)); break;
      default: gl.drawArrays(rnd(7), rnd(10), rnd(200));
    }
  }
  for (var i = 0; i < calls; i++) {
    try {
      if (rnd(4)) sensible(); else {
        var f = pick(F), l = P[f].length, args = []; while (args.length < l + rnd(2)) args.push(any()); if (/^(compressed|getExt)/.test(f)) continue;
        if (/^delete|^is|^bind(?!Attr)/.test(f) && rnd(3)) { var m = /(Buffer|Texture|Program|Shader|Framebuffer|Renderbuffer)$/.exec(f); if (m && have[m[1]].length) args[args.length - 1] = pick(have[m[1]]); }
        if (/^draw/.test(f)) args = args.map(function (x) { return x > 9999 ? 9999 : x; });          // a thousand million vertices would only take long
        if (f === 'shaderSource') args[1] = pick(shaders).slice(rnd(9) ? 0 : 5); var v = gl[f].apply(gl, args); var z = /^create(\w+)/.exec(f); if (z && v) have[z[1]].push(v);
      }
      if (!rnd(6)) { while (gl.getError()) errors++; } if (!rnd(60)) { c.width = 1 + rnd(80); }
    } catch (e) { thrown++; if (!(e instanceof TypeError)) console.log('thrown: ' + e); }
  }
  c.toDataURL(); var d = document.createElement('canvas'); d.width = d.height = 4; var g = d.getContext('webgl'); g.clearColor(0, 1, 0, 1); g.clear(g.COLOR_BUFFER_BIT); var o = new Uint8Array(4); g.readPixels(1, 1, 1, 1, g.RGBA, g.UNSIGNED_BYTE, o); console.log('done ' + (o[1] === 255 && o[0] === 0) + ' thrown ' + thrown + ' errors ' + errors); window.finished = true;
};
var VS = 'attribute vec4 p; attribute vec2 q; attribute vec3 n; uniform mat4 m; varying vec2 v; varying vec3 w; void main() { gl_Position = m * p + vec4(n, 1.0) * 0.5; v = q; w = n; gl_PointSize = q.x * 9.0; }', FS = 'precision highp float; varying vec2 v; varying vec3 w; uniform sampler2D t; uniform float k; void main() { vec4 c = texture2D(t, v); if (c.a < k * 0.3) discard; gl_FragColor = c * vec4(abs(w), 1.0); for (int i = 0; i < 3; i++) gl_FragColor.rg += v * k; }';
var done = 0; for (var i = from; i < from + rounds; i++) {
  var o = S.open('<!DOCTYPE html><body><script>(' + FUZZ + ')(' + i + ', ' + (ck ? 250 : 500) + ', ' + JSON.stringify([VS, FS]) + ')</script>', { check: ck, ms: 20000, limit: 60000 });
  if (/^done true/m.test(o.out) && !o.error && !/thrown: /.test(o.out)) done++; else { fail++; console.log('FAILED random calls, seed ' + i + ': ' + o.out.slice(0, 500) + (o.error || '') + ' ' + (o.trace || []).slice(0, 8).join('\n  ')); }
}

// ---- shaders that would run for hours: the page is told to stop, like a loop without end in JavaScript ---------------------------------------------------------
var LONG = ['float s = 0.0; for (int i = 0; i < 100000; i++) for (int j = 0; j < 100000; j++) s += sin(s + float(j)); gl_FragColor = vec4(s);', 'float s = 0.0; for (float i = 0.0; i < 1e9; i += 1e-12) s += i; gl_FragColor = vec4(s);', 'float s = 0.0; for (int i = 5; i != 4; i += 2) s += 1.0; gl_FragColor = vec4(s);'], stopped = 0;
LONG.forEach(function (t) {
  var o = S.open('<!DOCTYPE html><canvas></canvas><script>var gl = document.querySelector("canvas").getContext("webgl"), p = gl.createProgram(); [["attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }", gl.VERTEX_SHADER], [' + JSON.stringify('precision mediump float; void main() { ' + t + ' }') + ', gl.FRAGMENT_SHADER]].forEach(function (x) { var s = gl.createShader(x[1]); gl.shaderSource(s, x[0]); gl.compileShader(s); if (gl.getShaderInfoLog(s)) console.log(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); console.log("begins"); try { gl.drawArrays(gl.TRIANGLES, 0, 3); } catch (e) { console.log("got it"); } console.log("goes on");</script>', { limit: 60000, stop: 1500, ms: 500 });
  if (/begins/.test(o.out) && /Script stopped/.test(o.out) && !/goes on|got it/.test(o.out) && !o.error) stopped++; else { fail++; console.log('FAILED to stop: ' + t + '\n  ' + o.out.slice(0, 300) + (o.error || '')); }
});
console.log('gl: ' + pass + ' passed, ' + fail + ' failed; ' + done + ' of ' + rounds + ' rounds of random calls, ' + stopped + ' of 3 endless shaders stopped' + (ck ? ' (with memory checks)' : ''));
process.exit(fail ? 1 : 0);
