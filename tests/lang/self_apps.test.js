'use strict';
// The compiler in Tallow (bin/tlw.tlw) against the one in JavaScript: all programs with windows but the biggest.
var L = require('./self_lib.js');
L.compare(L.sources('apps').filter(function (f) { return f !== 'apps/moth/main.tlw'; }), 'tlw, programs with windows');
