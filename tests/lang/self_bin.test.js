'use strict';
// The compiler in Tallow (bin/tlw.tlw) against the one in JavaScript: the command line tools.
var L = require('./self_lib.js');
L.compare(L.sources('bin').filter(function (f) { return f !== 'bin/flit.tlw' && f !== 'bin/tlw.tlw' && f !== 'bin/python.tlw'; }), 'tlw, command line tools', L.SMALL);
