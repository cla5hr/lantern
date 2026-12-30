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
