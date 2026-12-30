/*html <canvas id="c" width="64" height="48"></canvas> */
// WebGL: pictures whose right result can be worked out
const c = $('#c'), gl = c.getContext('webgl');
ok('a context', gl instanceof WebGLRenderingContext); eq('the same again', c.getContext('webgl') === gl && c.getContext('experimental-webgl') === gl, true); eq('no 2d beside it', c.getContext('2d'), null);
eq('size', [gl.drawingBufferWidth, gl.drawingBufferHeight, gl.canvas === c], [64, 48, true]);
eq('constants', [gl.TRIANGLES, WebGLRenderingContext.COLOR_BUFFER_BIT, gl.CONTEXT_LOST_WEBGL], [4, 16384, 37442]);
function px(x, y, w = 1, h = 1) { const b = new Uint8Array(w * h * 4); gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; }
function shader(type, text) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(s) + text); return s; }
function program(v, f) { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, v)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, 'precision mediump float;\n' + f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.log('link: ' + gl.getProgramInfoLog(p)); return p; }
eq('no error yet', gl.getError(), 0);
gl.clearColor(1, 0.5, 0.25, 1); gl.clear(gl.COLOR_BUFFER_BIT);
eq('clear', px(5, 5), [255, 128, 64, 255]);
const flat = program('attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }', 'uniform vec4 c; void main() { gl_FragColor = c; }');
gl.useProgram(flat);
const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, -1, -1, 0]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.uniform4f(gl.getUniformLocation(flat, 'c'), 0, 0, 1, 1);
gl.drawArrays(gl.TRIANGLES, 0, 3);
eq('error', gl.getError(), 0);
eq('inside', px(1, 1), [0, 0, 255, 255]); eq('outside', px(40, 40), [255, 128, 64, 255]);

// ---- edges: a net of triangles over the whole picture, every pixel exactly once ---------------------------------------------------------------------
let seed = 7; const rnd = () => (seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d) + 0x6d2b79f5 | 0, (seed >>> 8) / 16777216);
function data(list, loc = 0, n = 2, type = Float32Array) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new type(list), gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); return b; }
function same(a, want) { for (let i = 0; i < a.length; i++) if (a[i] !== want[i & 3]) return 'at ' + (i >> 2) % 64 + ', ' + (i >> 8) + ': ' + a[i]; return true; }
gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform4f(gl.getUniformLocation(flat, 'c'), 1 / 255, 2 / 255, 0, 0);
for (let round = 0; round < 12; round++) {
  const nx = 1 + round, ny = 2 + round % 5, P = [], T = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push([i / nx * 2 - 1 + (i > 0 && i < nx ? (rnd() - 0.5) / nx : 0), j / ny * 2 - 1 + (j > 0 && j < ny ? (rnd() - 0.5) / ny : 0)]);
  if (round & 1) for (const p of P) { if (Math.abs(p[0]) === 1) p[0] *= 1 + rnd() * (round > 8 ? 1000 : 2); if (Math.abs(p[1]) === 1) p[1] *= 1 + rnd() * (round > 8 ? 3000 : 2); }     // also far outside of the picture
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, q = [a, a + 1, a + nx + 1, a + nx + 2]; const t = rnd() < 0.5 ? [q[0], q[1], q[2], q[1], q[3], q[2]] : [q[0], q[1], q[3], q[0], q[3], q[2]]; if (rnd() < 0.5) t.reverse(); T.push(...t); }
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  data(P.flat()); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(T), gl.STATIC_DRAW);
  gl.drawElements(gl.TRIANGLES, T.length, gl.UNSIGNED_SHORT, 0);
  eq('a net without gaps ' + round, same(px(0, 0, 64, 48), [1, 2, 0, 0]), true);
}
gl.disable(gl.BLEND); eq('error', gl.getError(), 0);

// ---- perspective, colours that change, the order of depths: against the same worked out pixel by pixel ----------------------------------------------------
const three = program('attribute vec4 p; attribute vec3 k; varying vec3 v; void main() { gl_Position = p; v = k; }', 'varying vec3 v; void main() { gl_FragColor = vec4(v, 1.0); }');
gl.bindAttribLocation(three, 0, 'p'); gl.bindAttribLocation(three, 1, 'k'); gl.linkProgram(three); gl.useProgram(three); gl.enable(gl.DEPTH_TEST);
function reference(tri, W, H) {                    // tri: corners [x, y, z, w, r, g, b], three for each. Rows from below
  const out = new Uint8Array(W * H * 4), deep = new Float64Array(W * H).fill(1);
  for (let i = 0; i < W * H; i++) out[i * 4 + 3] = 255;
  for (let t = 0; t < tri.length; t += 3) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // the point of the plane that lies behind the middle of this pixel: solve for the shares of the three corners before the division
    const X = (x + 0.5) / W * 2 - 1, Y = (y + 0.5) / H * 2 - 1, [a, b, c] = [tri[t], tri[t + 1], tri[t + 2]], m = [a, b, c].map(q => [q[0] - X * q[3], q[1] - Y * q[3]]);
    let s = [m[1][0] * m[2][1] - m[2][0] * m[1][1], m[2][0] * m[0][1] - m[0][0] * m[2][1], m[0][0] * m[1][1] - m[1][0] * m[0][1]], sum = s[0] + s[1] + s[2];
    if (!sum) continue; s = s.map(q => q / sum); if (s.some(q => q < 0)) continue;
    const at = k => s[0] * a[k] + s[1] * b[k] + s[2] * c[k], w = at(3), z = at(2) / w; if (!(w > 0) || z < -1 || z > 1) continue;
    if (z * 0.5 + 0.5 >= deep[y * W + x]) continue; deep[y * W + x] = z * 0.5 + 0.5;
    for (let k = 0; k < 3; k++) out[(y * W + x) * 4 + k] = Math.round(Math.max(0, Math.min(1, at(4 + k))) * 255);
  }
  return out;
}
let far = 0, all = 0;
for (let round = 0; round < 14; round++) {
  const tri = []; for (let i = 0; i < 3 * (1 + round % 5); i++) { const w = round < 4 ? 1 : 0.3 + rnd() * 4 - (round > 9 ? 1.2 : 0); tri.push([(rnd() * 3 - 1.5) * w, (rnd() * 3 - 1.5) * w, (rnd() * (round > 6 ? 3 : 1.8) - (round > 6 ? 1.5 : 0.9)) * w, w, rnd(), rnd(), rnd()].map(Math.fround)); }
  gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  data(tri.flatMap(q => q.slice(0, 4)), 0, 4); data(tri.flatMap(q => q.slice(4)), 1, 3); gl.drawArrays(gl.TRIANGLES, 0, tri.length);
  const got = px(0, 0, 64, 48), want = reference(tri, 64, 48); let off = 0;
  for (let i = 0; i < want.length; i += 4) { all++; if (Math.abs(got[i] - want[i]) > 2 || Math.abs(got[i + 1] - want[i + 1]) > 2 || Math.abs(got[i + 2] - want[i + 2]) > 2) off++; }
  far += off; if (off > 64) eq('scene ' + round, off, 'at most 64 pixels, along the edges');      // corners lie on 1/256 of a pixel, so a few pixels on edges differ
}
ok('scenes like the reference (' + far + ' of ' + all + ' pixels differ, along edges)', far < all * 0.008); eq('error', gl.getError(), 0);
