'use strict';
// Presses, pulls, sizes and keys without any sense in the workshop of Switchback (the last part of games_switchback_shop.test.js): nothing breaks, and no file is damaged.
//   LONG=20 SEED=7 node tests/os/games_switchback_press.test.js -v      a night of it
if (process.argv.length < 3) process.argv.push('');
process.argv[3] = 'any'; require('./games_switchback_shop.test.js');
