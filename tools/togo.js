#!/usr/bin/env node
'use strict';
// Puts together a folder that runs on any computer with Node: the page, its helper, and a shelf for the user's own games and programs.
//   node tools/togo.js      makes build/lantern-to-go/ from build/lantern.html
var fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), out = path.join(ROOT, 'build/lantern-to-go');
function put(name, text, mode) { fs.mkdirSync(path.dirname(path.join(out, name)), { recursive: true }); fs.writeFileSync(path.join(out, name), text, { mode: mode || 0o644 }); }
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(ROOT, 'build/lantern.html'), path.join(out, 'lantern.html'));
fs.copyFileSync(path.join(ROOT, 'LICENSE'), path.join(out, 'LICENSE.txt'));
fs.mkdirSync(path.join(out, 'helper')); ['relay.js', 'outside.js', 'addresses.js'].forEach(function (f) { fs.copyFileSync(path.join(ROOT, 'relay', f), path.join(out, 'helper', f)); });
put('lantern.cmd', ['@echo off', 'title Lantern', 'cd /d "%~dp0"', 'where node >nul 2>nul', 'if errorlevel 1 goto nonode', 'if not exist shelf mkdir shelf',
  'start "" /min cmd /c "ping -n 3 127.0.0.1 >nul & start http://127.0.0.1:8930/"', 'node helper\\relay.js --page lantern.html --shelf shelf', 'pause', 'exit /b', '',
  ':nonode', 'echo The helper needs Node.js, a free program from nodejs.org. Install it, then start this again.', 'echo Without it you can open lantern.html with a double click. Only live web sites and your own games are missing then.', 'pause', ''].join('\r\n'));
put('lantern.sh', ['#!/bin/sh', '# for Mac and Linux: sh lantern.sh', 'cd "$(dirname "$0")" || exit 1', 'command -v node >/dev/null || { echo "The helper needs Node.js (nodejs.org). Without it, open lantern.html in a browser."; exit 1; }', 'mkdir -p shelf',
  '(sleep 2; if command -v open >/dev/null; then open http://127.0.0.1:8930/; else xdg-open http://127.0.0.1:8930/; fi) >/dev/null 2>&1 &', 'exec node helper/relay.js --page lantern.html --shelf shelf', ''].join('\n'), 0o755);
put('Read me first.txt', ['LANTERN, TO TAKE ALONG', '', 'Just Lantern', '  Open lantern.html with a double click. It needs nothing else, not even the internet.', '', 'Lantern with live web sites, and your own games and programs', '  1. Install Node.js from nodejs.org (version 18.2 or newer), if it is not there yet.', '  2. Double click lantern.cmd (on a Mac or Linux: sh lantern.sh). Your browser opens by itself.', '',
  'Something for the window Porthole', '  Your browser can run games and other programs in a window of Lantern, if they are made for browsers (HTML5, "web" or "WebGL").', '  Programs for Windows (.exe) are not, and most web sites do not let themselves be shown in a window.',
  '  1. Make a folder for it in the folder "shelf", and put all its files there, so that index.html (or host.html) lies directly in it:', '       shelf\\chess\\index.html', '       shelf\\drawing board\\index.html', '     It is called like its folder, or as the first line of a file name.txt in it says.',
  '  2. Close the black window and start lantern.cmd again.', '  3. In Lantern open "Porthole" and choose.', '', 'While you play', '  Click into the picture. Ctrl+Alt+L gives the mouse and the keyboard back to Lantern. The X of the window leads back to the list.', '  Careful with Ctrl+W: browsers close the tab with it. In the whole screen (F11) that is less likely, and the browser asks first.', '',
  'Good to know', '  Your browser runs these things, not Lantern. The files are only read, and only this computer can reach them.', '  What they save stays in your browser, for each of them apart. The file ports.json on the shelf says which is where: leave it there.', '  Lantern keeps its own files for each address: what you save after a double click on lantern.html is not there at http://127.0.0.1:8930/,', '  and the other way round. Zip and "give" in the terminal carry files across.', '  Close the black window to stop the helper.', ''].join('\r\n'));
put('shelf/Put folders here.txt', 'Every game or program for browsers gets a folder of its own in here, with index.html or host.html directly in it.\r\nname.txt, if you make one there, holds the name for the list. Then start lantern.cmd again.\r\n');
console.log(out);
