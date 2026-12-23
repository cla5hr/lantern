'use strict';
// The compiler in Tallow (bin/tlw.tlw) against the one in JavaScript: the programs of the language tests, good and bad, and the user's examples.
var L = require('./self_lib.js');
L.compare(L.sources('tests/lang/ok').concat(L.sources('tests/lang/bad'), L.sources('share/tallow/examples'), L.sources('share/tallow/new')), 'tlw, small programs');
