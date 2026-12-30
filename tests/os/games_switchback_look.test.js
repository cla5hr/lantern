'use strict';
// What Switchback looks like: the twelve roads of the game stay exactly as they are (points, land and pictures as sums, switchback_look.tlw), the land around wild roads that somebody might send
// is built in the end and in slices, and the reader and builder of roads touch no memory that isn't theirs.    [-v]
require('./switchback_jobs.js')([['sums'], ['land', '30', '4'], ['checked', 'junk', '40', '5'], ['checked', 'good', '1'], ['checked', 'mend']], 'what the roads look like');
