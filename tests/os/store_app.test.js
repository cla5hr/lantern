'use strict';
// The Store on the real desktop, with a stand-in for the web site: the list, getting, opening, a newer version, removing, no internet, a web server that lies, and packages from others.
//   node tests/os/store_app.test.js [-v] [--shots DIR]
var X = require('./store_host.js'), t = X.host('store_app'), S = require('../../tools/store.js');
var FIRST = [321, 451], CX = 122, CY = 34;               // the button of the first card, from the corner of the window
function at(x, y) { t.h.click(CX + x, CY + 29 + y); t.wait(300); }
function first() { at(199, 415); }
function text(p) { return t.file('/home/.programs/' + p); }
(async function () {
  X.put(X.one); X.start(); t.check('nothing is asked for before the Store is open', X.asked, []);
  X.open('store'); await X.rest(1500); t.shot('front'); t.check('the list, and nothing else', X.asked, ['store/list']);
  first(); t.shot('getting'); await X.rest(2500); t.shot('got'); t.check('its package', X.asked.slice(1), ['store/ants-1.pack']); t.check('it is made here, out of its text', X.files(/ants/), ['/home/.programs/ants/about.txt', '/home/.programs/ants/ants.lx', '/home/.programs/ants/got.txt', '/home/.programs/ants/main.tlw', '/home/.programs/ants/picture.png']);
  t.check('and it did not start by itself', X.out(/ants 1 runs/), 0); first(); await X.rest(600); t.shot('opened'); t.check('Open starts it', X.out(/ants 1 runs/), 1); t.h.key('F4', 4); t.wait(400);
  X.open('anthill'); await X.rest(600); t.shot('launched'); t.check('the launcher finds it, too', X.out(/ants 1 runs/), 2); t.h.key('F4', 4); t.wait(300); t.h.key('Meta'); t.wait(500); t.shot('launcher'); t.h.key('Escape'); t.wait(200);

  // the machine is turned off and on; now there is a newer one
  X.put(X.two); X.asked.length = 0; X.start(); X.open('anthill'); await X.rest(600); t.check('after a restart it is still there', X.out(/ants 1 runs/), 1); t.h.key('F4', 4); t.wait(300); t.check('and nothing was asked for', X.asked, []);
  X.open('store'); await X.rest(1500); t.shot('newer'); at(690, 188); await X.rest(2500); t.shot('updated'); t.check('a newer version', X.asked, ['store/list', 'store/ants-2.pack']); t.check('takes the place', /^store 2 [0-9a-f]{64}\n$/.test(text('ants/got.txt')) && /ants 2 runs/.test(text('ants/main.tlw')), true);
  t.check('what it kept is still there', t.file('/home/.kept/ants/a.txt'), 'something');

  // removing it, from the page of the program
  t.key('ArrowDown'); t.key('Enter'); await X.rest(300); t.shot('item'); at(300, 134); t.shot('remove'); t.key('Escape'); t.wait(300); t.check('the question can be left', text('ants/got.txt') !== null, true);
  at(300, 134); t.key('Enter'); await X.rest(500); t.shot('removed'); t.check('gone, into the wastebasket', [text('ants/got.txt'), X.files(/basket.*main\.tlw/).length], [null, 1]); t.check('its things stay', t.file('/home/.kept/ants/a.txt'), 'something');

  // no internet: the list from last time is shown, a package can't come, and that is said
  X.status = 0; X.start(); X.open('store'); await X.rest(1200); t.shot('offline'); at(199, 451); await X.rest(500); t.shot('offline-get'); t.check('nothing half is left', X.files(/\.programs\//), []); X.status = 200;
  // a server whose packages are not what the list says, one where they are missing, one with a list that is none
  X.put(X.one, 'ab'.repeat(32)); X.start(); X.open('store'); await X.rest(1200); first(); await X.rest(800); t.shot('lie'); t.check('a wrong check sum: nothing is kept', X.files(/\.programs\//), []);
  X.put(X.one); X.shelf['store/ants-1.pack'] = X.one[1]; X.start(); X.open('store'); await X.rest(1200); first(); await X.rest(800); t.check('another package than the list says', X.files(/\.programs\//), []);
  X.shelf = { 'store/list': X.shelf['store/list'] }; X.start(); X.open('store'); await X.rest(1200); first(); await X.rest(800); t.shot('missing'); t.check('one that is missing', X.files(/\.programs\//), []);
  X.shelf = { 'store/list': Buffer.from('<!DOCTYPE html><title>Please sign in</title>') }; X.start(); X.open('store'); await X.rest(1200); t.shot('login'); t.check('a page of a hotel is no list', X.asked[X.asked.length - 1], 'store/list'); t.check('the one from before is kept', S.unzip(t.files().files['/home/.kept/store/list'], ['txt', 'png'], 9e6).why, '');

  // as a plain file: no way, and that is said; a package that is dropped shows what it is, and starts nothing
  t.user = new (require('./kernel_host.js').Store)(32768); X.start(X.way(null)); X.asked.length = 0; X.open('store'); await X.rest(500); t.shot('nowhere'); t.check('without a way nothing is asked for', X.asked, []);
  await X.drop('gift.pack', X.pack('gift', 'A gift', 7, 'Games', '', X.png(1))); t.shot('guest'); t.check('it is in Downloads, and nowhere else', X.files(/gift/), ['/home/Downloads/gift.pack']);
  at(80, 134); await X.rest(400); t.check('trying it asks the page', X.tried && [X.tried.file.name, Buffer.compare(Buffer.from(X.tried.file.data), X.pack('gift', 'A gift', 7, 'Games', '', X.png(1)))], ['gift.pack', 0]); X.tried.then('back'); await X.rest(500); t.shot('back'); t.check('and going back keeps nothing', X.files(/\.programs\//), []);
  at(80, 134); await X.rest(300); X.tried.then('keep'); await X.rest(2500); t.shot('kept'); t.check('kept from the visit', text('gift/got.txt'), /^friend 7 /); t.check('and not started', X.out(/gift 7 runs/), 0); at(70, 134); await X.rest(500); t.check('until the user does', X.out(/gift 7 runs/), 1); t.h.key('F4', 4); t.wait(300);
  await X.drop('odd.pack', X.pack('gift', 'A gift', 7, 'Games').subarray(0, 200)); t.shot('damaged'); await X.drop('gift 2.pack', X.pack('gift', 'A gift', 8, 'Games'));
  at(335, 134); await X.rest(200); t.shot('ask'); t.key('Escape'); await X.rest(300); t.check('Keep is asked, and can be left', text('gift/got.txt'), /^friend 7 /); at(335, 134); t.key('Tab'); t.key('Enter'); await X.rest(2500); t.check('or done', text('gift/got.txt'), /^friend 8 /);
  await X.drop('gift 3.pack', X.pack('gift', 'A gift', 9, 'Games')); at(80, 134); await X.rest(400); X.tried.then('keep'); await X.rest(2500); t.shot('instead'); t.check('kept from the visit in the place of another one: that is said and asked first', text('gift/got.txt'), /^friend 8 /); t.key('Tab'); t.key('Enter'); await X.rest(2500); t.check('and then done', text('gift/got.txt'), /^friend 9 /);
  await X.drop('paint.pack', X.pack('fake', 'paint', 1, 'Games')); at(335, 134); t.key('Tab'); t.key('Enter'); await X.rest(1500); t.shot('name'); t.check('one with the name of a program of the system', text('fake/got.txt'), null);
  t.done();
})();
