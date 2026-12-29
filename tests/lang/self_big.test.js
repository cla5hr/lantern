'use strict';
// The compiler in Tallow (bin/tlw.tlw) against the one in JavaScript: the kernel, the JavaScript engine, Python, the browser.
var L = require('./self_lib.js');
L.compare(['os/kernel.tlw', 'bin/flit.tlw', 'bin/python.tlw', 'apps/moth/main.tlw'], 'tlw, the big ones');
