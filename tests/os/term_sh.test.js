'use strict';
// The shell and the tools in bin/: scripts and what they must print. A case is [script, output] or
// [script, output, exit code]. Everything a script writes to 1 and 2 counts, in the directory /tmp/w.
//   node tests/os/term_sh.test.js [part of a script] [--check|--interp] [-v]
var fs = require('fs'), host = require('./kernel_host.js');
var cases = [
  // words and quoting
  ['echo a   b "c   d" \'e  $f\' g\\ h', 'a b c   d e  $f g h'],
  ['echo "it\'s" \'say "hi"\' a"b"c\'d\'', 'it\'s say "hi" abcd'],
  ['echo "a\\"b\\\\c\\$d"', 'a"b\\c$d'],
  ['echo one # two\n# three\necho four#five', 'one\nfour#five'],
  ['echo a \\\n b', 'a b'],
  ['echo ""x "" y | cat', 'x  y'],
  ['echo über → ✓', 'über → ✓'],
  // variables
  ['x=5; y="a b"; echo $x ${x}7 $y "$y" ${y}', '5 57 a b a b a b'],
  ['y="a   b"; echo $y; echo "$y"', 'a b\na   b'],
  ['echo [${nope:-other}] [$nope] ${#nope}; x=hello; echo ${#x} ${x:-no}', '[other] [] 0\n5 hello'],
  ['echo $# $1 "$2"; for a in "$@"; do echo "<$a>"; done; shift; echo $# "$1"', '2 first second one\n<first>\n<second one>\n1 second one'],
  ['false; echo $?; true; echo $?', '1\n0'],
  ['echo $((1 + 2 * 3)) $((10 / 3)) $((10 % 3)) $(( (1+2) * 3 )) $((-4 + 1)) $((2 > 1)) $((1 == 2))', '7 3 1 9 -3 1 0'],
  ['i=3; i=$((i + 1)); echo $i $((i*i))', '4 16'],
  ['x=$(echo hi); echo "[$x]" $(echo a; echo b) "$(echo a; echo b)"', '[hi] a b a\nb'],
  ['x=$(echo $(echo deep)); echo $x', 'deep'],
  ['x=1; { x=2; }; echo $x; echo z | { read x; echo $x; }; echo $x', '2\nz\n2'],
  ['echo "one two three" > r; read a b < r; echo "[$a][$b]"; read z < /dev/null; echo $?', '[one][two three]\n1'],
  ['printf_missing 2> /dev/null; echo $?', '127'],
  ['unset HOME; x=3; unset x; echo "[$x]"', '[]'],
  // control
  ['if true; then echo yes; else echo no; fi; if false; then echo yes; elif true; then echo elif; else echo no; fi', 'yes\nelif'],
  ['i=0; while [ $i -lt 4 ]; do i=$((i+1)); if [ $i = 2 ]; then continue; fi; echo $i; done', '1\n3\n4'],
  ['i=0; until [ $i -ge 3 ]; do echo $i; i=$((i+1)); done', '0\n1\n2'],
  ['for i in 1 2 3; do for j in a b; do if [ $j = b ]; then break; fi; echo $i$j; done; done', '1a\n2a\n3a'],
  ['true && echo a || echo b; false && echo a || echo b; ! false && echo c', 'a\nb\nc'],
  ['f() { echo "f $1 $#"; return 3; }; f x y; echo $?; f "a b"', 'f x 2\n3\nf a b 1', 3],
  ['f() { if [ $1 -gt 0 ]; then echo $1; f $(($1 - 1)); fi; }; f 3', '3\n2\n1'],
  ['exit 7; echo no', '', 7],
  ['[ -f /sys/bin/sh.lx ] && [ -d /sys ] && [ ! -e /nothing ] && echo ok; [ a != b ] && [ -z "" ] && [ -n x ] && echo ok2', 'ok\nok2'],
  ['alias ll="echo long"; ll x', 'long x'],
  // case
  ['for x in a.txt b7 -v "" cat dog; do case $x in *.txt) echo text;; [a-z][0-9]) echo cell ;; -*) echo switch; echo two;; cat | dog) echo pet;; "") echo empty ;; esac; done', 'text\ncell\nswitch\ntwo\nempty\npet\npet'],
  ['case abc in\n  (x) echo no ;;\n  # a note\n  a*)\n    echo one\n    echo two\n    ;;\n  *) echo no\nesac; echo $?', 'one\ntwo\n0'],
  ['case none in a) echo a;; esac; echo $?; p="*.c"; case x.c in $p) echo fits;; esac; case x.c in "$p") echo no;; *) echo not;; esac', '0\nfits\nnot'],
  ['f() { case $1 in 0) ;; *) echo $1; f $(($1 - 1));; esac; }; f 3; case a in a) false;; esac; echo $?', '3\n2\n1\n1'],
  ['x=$(case b in (b) echo inner;; esac); echo $x', 'inner'],
  // here-documents
  ['x=5; cat <<END\nx is $x, $((x * 2)) and $(echo more)\n  "quotes" stay, \\$x and \\\\ too\nEND\necho after', 'x is 5, 10 and more\n  "quotes" stay, $x and \\ too\nafter'],
  ["cat <<'END' | tr a-z A-Z\n$x \\$ $(no)\nEND\ncat <<-E\n\tone\n\t\ttwo\n\tE\necho x", '$X \\$ $(NO)\none\ntwo\nx'],
  ['cat <<A; cat <<B; echo c\na\nA\nb\nB\necho d', 'a\nb\nc\nd'],
  ['while read a b; do echo "$b $a"; done <<E\n1 one\n2 two\nE\nif true; then cat <<E\nin\nE\nfi; { cat; echo last; } <<E | cat -n\nq\nE\ncat <<E\nE\necho end', 'one 1\ntwo 2\nin\n    1  q\n    2  last\nend'],
  ['f() { cat <<E\nhello $1\nE\n}; f a; f b | cat; cat <<< "one  $((1+1))"; read a b <<< "x y z"; echo $b', 'hello a\nhello b\none  2\ny z'],
  ['x=$(cat <<E\nlight\nE\n); echo $x; seq 3000 > n; { echo "cat <<E"; cat n; echo E; } > s; sh s | tail -n 1; sh s | wc -l; ls -a /tmp | grep -c text-', 'light\n3000\n   3000\n0', 1],
  ['cat <<END\nno end', 'sh: ', 2, 'start'],
  ['case a in b echo', 'sh: ', 2, 'start'],
  // files
  ['echo a > f; echo b >> f; cat f; cat < f | wc -l; rm f; cat f', 'a\nb\n      2\ncat: f: there is no such file', 1],
  ['nosuch 2> e; cat e | grep -c nosuch', '1'],
  ['cat /none > o 2>&1; cat o', 'cat: /none: there is no such file'],
  ['echo x > /dev/null; echo done', 'done'],
  ['touch b.txt a.txt c.md; echo *.txt; echo *; echo ?.md [ab].txt; echo "*.txt" *.none; cd /; echo /tmp/w/*.md', 'a.txt b.txt\na.txt b.txt c.md\nc.md a.txt b.txt\n*.txt *.none\n/tmp/w/c.md'],
  ['mkdir -p d/e/f; cd d/e; pwd; cd ..; pwd; cd; pwd; cd - > /dev/null; pwd', '/tmp/w/d/e\n/tmp/w/d\n/home\n/tmp/w/d'],
  ['cd /nowhere; echo $?', 'sh: cd: /nowhere: there is no such directory\n1'],
  ['mkdir a; echo 1 > a/x; cp a b; cp -r a b; ls b; cp a/x y; mv y z; ls; rm a; rm -r a b; ls', 'cp: a is a directory (-r copies it with everything in it)\nx\na\nb\nz\nrm: a is a directory (rmdir removes an empty one, rm -r everything in it)\nz'],
  ['mkdir a; cp -r a a/b; mv a a/c; ls a', 'cp: a can\'t be copied onto or into itself\nmv: a can\'t be moved into itself'],
  ['echo hi > /home/m1; mv /home/m1 m2; cat m2; ls /home/m1', 'hi\nls: /home/m1: there is no such file', 1],
  ['mkdir a; touch a/f; rmdir a; rm a/f; rmdir a; ls -a', 'rmdir: a: the directory is not empty'],
  // tools
  ['for i in 3 10 2 1 3; do echo $i; done > n; sort n; echo; sort -n n; echo; sort -nru n', '1\n10\n2\n3\n3\n\n1\n2\n3\n3\n10\n\n10\n3\n2\n1'],
  ['echo "b 2\na 3\nc 1" | sort -k 2 -n', 'c 1\nb 2\na 3'],
  ['echo "a\na\nb\na" | uniq -c; echo "a\na\nb" | uniq -d; echo "a\na\nb" | uniq -u', '     2  a\n     1  b\n     1  a\na\nb'],
  ['echo "one\ntwo\nthree\nfour" > n; head -n 2 n; tail -n 1 n; tail -n 2 < n | head -n 1; grep -n o n; grep -v o n; grep -c "^t" n; grep "z" n', 'one\ntwo\nfour\nthree\n1:one\n2:two\n4:four\nthree\n2', 1],
  ['echo "foo123\nbar\nfo.o" > n; grep "[0-9]+" n; grep -F "o.o" n; grep -i "BAR|xx" n; grep -w "fo" n; grep "(" n; echo $?', 'foo123\nfo.o\nbar\nfo.o\ngrep: ( is not a pattern I understand (-F takes it as plain text)\n2'],
  ['mkdir -p a/b; echo deep > a/b/c; echo x > a/d; grep -r deep a; find a; find -f a c; tree a', 'a/b/c:deep\na/b\na/b/c\na/d\na/b/c\na\n├── b\n│   └── c\n└── d\n\n1 directory, 2 files'],
  ['echo "Hello, world" > h; hex h; hex -s 7 -n 5 h', '00000000  48 65 6c 6c 6f 2c 20 77  6f 72 6c 64 0a           Hello, world.\n00000007  77 6f 72 6c 64                                    world'],
  ['echo -n abc | wc -c; echo a b c | wc -w; echo -n > e; wc e', '        3\n       3\n      0       0        0  e'],
  ['ls --what', 'ls: I don\'t know the option --what\nusage: ls [-l long] [-a all] [-1 one per line] [-t by time] [-S by size] [-r reversed] [path...]', 2, 'usage'],
  ['kill 99999; kill nobody', 'kill: 99999: no such program is running\nkill: nobody: no such program is running', 1],
  ['sleep 0.05; sleep x; echo $?', 'usage: sleep seconds   (0.5 works too)\n2', 0, 'usage'],
  ['calc "1 + 2 * 3"; calc 2^10 -1; calc "sqrt(2) * sqrt(2)"; calc 0.1+0.2; calc -2^2; calc 200 + 10%; echo "3*3\nans+1" | calc; calc "2 +"; calc "foo(1)"', '7\n1023\n2\n0.3\n-4\n220\n9\n10\ncalc: I can\'t work out 2 +\ncalc: I can\'t work out foo(1)', 1],
  ['echo hello | tr a-z A-Z; echo hello | tr -d l; echo abc | rev; echo "1\n2\n3" | rev -l; seq 3; seq 5 -2 1', 'HELLO\nheo\ncba\n3\n2\n1\n1\n2\n3\n5\n3\n1'],
  ['echo "a:b:c:d" | cut -d : -f 2,4; echo "one  two three" | cut -f 2-; echo äbcde | cut -c 1-3', 'b:d\ntwo three\näbc'],
  ['echo hi | tee x y; cat x y; echo ho | tee -a x > /dev/null; cat x', 'hi\nhi\nhi\nhi\nho'],
  ['yes no | head -n 3', 'no\nno\nno'],
  ['cal 2 2024', '   February 2024    \nMo Tu We Th Fr Sa Su\n          1  2  3  4\n 5  6  7  8  9 10 11\n12 13 14 15 16 17 18\n19 20 21 22 23 24 25\n26 27 28 29         \n                    '],
  ['say hi; spark | wc -l; help | grep -c "rain"; help ls; help nothing', ' ╭────╮\n │ hi │\n ╰──╮─╯\n    │     \\   /\n      __   \\ /   __\n     /  \\__(oo)__/  \\\n     \\ °  _)  (_  ° /\n      \\__/ \\__/ \\__/\n      1\n1\nls  lists a directory\n\nls [-l long] [-a all] [-1 one per line] [-t by time] [-S by size] [-r reversed] [path...]\n\nFolders come first. Names that start with a dot are hidden unless -a is given.\n  ls -l *.txt        size and time of all texts here\n  ls -lt | head      what changed last\nhelp: I know nothing about nothing', 1],
  ['ls /sys/bin | cut -d . -f 1 | while read c; do help $c > /dev/null || echo "no page for $c"; done; help -s zip; seq 40 | more | tail -n 1; echo a > f; more f nothing', 'pack     packs files into a zip file\nunpack   takes them out again\ngive     saves files on your own computer\n40\nmore: nothing: there is no such file\na', 1],
  ['hearth; worm; echo $?', 'hearth: this needs a terminal to play in\nworm: this needs a terminal to play in\n1'],
  // processes
  ['sleep 60 & kill $!; wait; echo done', 'done'],
  ['true && echo x | cat & wait; { sleep 0.2; echo b; } & { sleep 0.05; echo a; } & wait; echo c; fg; jobs; echo $?', 'x\na\nb\nc\nsh: fg: there is nothing to bring back\n0'],
  ['{ sleep 0.1; echo late; } & echo early; wait; echo end', 'early\nlate\nend'],
  ['cat /sys/bin/*.lx | head -n 1 > /dev/null; echo ok', 'ok'],
  ['echo a | cat | cat | cat | cat | wc -c', '        2'],
  ['echo "echo in \\$1" > s; sh s q; sh -c "exit 4"; echo $?; echo "cd /; x=9" > t; . ./t; pwd; echo $x', 'in q\n4\n/\n9'],
  ['echo "echo by path \\$1" > s.sh; ./s.sh x; mkdir -p /home/bin; echo "echo mine" > /home/bin/mine; mine; cp /sys/bin/echo.lx /home/bin/again.lx; again and again; rm -r /home/bin; mine', 'by path x\nmine\nand again\nsh: there is no command "mine" (help lists them)', 127],
  ['seq 20000 | sort -r -n | head -n 2; seq 20000 | grep -c 7; seq 1 3 | while read x; do echo "<$x>"; done', '20000\n19999\n6878\n<1>\n<2>\n<3>'],
  ['x=0; for i in $(seq 200); do x=$((x + i)); done; echo $x', '20100'],
  ['f() { if [ $1 = 0 ]; then echo bottom; else f $(($1 - 1)); fi; }; f 60; g() { g; }; g; echo $?', 'bottom\nsh: too many levels\n1'],
  ['time true 2> t; grep -c took t; f() { return 4; }; time f 2> t; echo $?; wc -l < t; which ls cd nothing; echo $?', '1\n4\n      1\n/sys/bin/ls.lx\ncd is part of the shell\nnothing is unknown\n1'],
  ['x=5 echo a; echo "$(echo "in $(echo "deeper")")"; echo $(( $(echo 3) * 2 ))', 'a\nin deeper\n6'],
  ['sort < nothing; echo $?; echo a > /sys/x; echo $?; echo a > no/dir; echo $?', 'sh: nothing: there is no such file\n1\nsh: /sys/x: it is read only\n1\nsh: no/dir: there is no such file\n1'],
  ['mkdir a; echo one > a/x; seq 500 > a/n; echo -n > a/empty; pack t a; unpack -l t.zip; mkdir b; unpack t.zip b; cat b/a/x; tail -n 1 b/a/n; echo two > b/a/x; rm b/a/empty; unpack -v t.zip b; cat b/a/x; unpack -f t.zip b; cat b/a/x', '     0  a/empty\n  1.8K  a/n\n     4  a/x\none\n500\nb/a/empty\nunpack: 2 files were there already and stay as they are (-f replaces them)\ntwo\none'],
  ['echo x > f; pack t f; pack t nofile 2> /dev/null; echo $?; unpack -l t.zip; mkdir d; mv f d; cd d; pack all .; unpack -l all.zip; ls -a; cd ..', '1\n     2  f\n     2  d/f\nall.zip\nf'],
  ['echo x > f; pack - f | unpack - g; cat g/f; unpack f; echo $?; unpack 2> /dev/null; echo $?', 'x\nunpack: f is not a zip file, or it is damaged\n1\n2'],
  // mistakes
  ['echo "open', 'sh: ', 2, 'start'],
  ['if true; then echo x', 'sh: ', 2, 'start'],
  ['echo a | | b', 'sh: ', 2, 'start'],
  [') x', 'sh: ', 2, 'start'],
];
var args = process.argv.slice(2), part = args.filter(function (a) { return a[0] !== '-'; })[0], verbose = args.indexOf('-v') >= 0;
cases = cases.filter(function (c) { return !part || c[0].indexOf(part) >= 0; });
var progs = { 'apps/desktop.lx': 'tests/os/term_sh.tlw' }, files = {};
fs.readdirSync(__dirname + '/../../bin').forEach(function (f) { if (/\.tlw$/.test(f) && f !== 'flit.tlw') progs['bin/' + f.replace('.tlw', '.lx')] = 'bin/' + f; });
files['share/help.txt'] = fs.readFileSync(__dirname + '/../../share/help.txt');
cases.forEach(function (c, i) { files['share/sh/' + String(1000 + i)] = 'rm -rf /tmp/w/*\n' + c[0] + '\n'; });
var h = host.machine(progs, { files: files, check: args.indexOf('--check') >= 0, interp: args.indexOf('--interp') >= 0 });
for (var t = 0; t < 600 && !h.halted && !h.power && h.output.indexOf('@end 0') < 0; t++) h.wait(200);
var got = {}, cur = null, stray = [], good = 0, bad = 0;
h.output.forEach(function (l) { var m = /^@(\d+) (-?\d+)$/.exec(l); if (m) cur = got[m[1]] = { code: +m[2], text: '' }; else if (l[0] === '|' && cur) cur.text += /<$/.test(l) ? l.slice(1, -1) : l.slice(1) + '\n'; else if (!/^(Hearth|@end|start )/.test(l)) stray.push(l); });
cases.forEach(function (c, i) {
  var g = got[1000 + i], want = c[1] === '' ? '' : c[1] + '\n', text = g && g.text, how = c[3];
  var ok = g && (g.code === (c[2] || 0)) && (how === 'start' ? text.slice(0, c[1].length) === c[1] && text.length > c[1].length + 3 : how === 'usage' ? text.indexOf('usage:') >= 0 : text === want);
  if (ok) good++; else bad++;
  if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + c[0] + '\n  got ' + (g ? g.code + ' ' + JSON.stringify(g.text) : 'nothing') + (ok ? '' : '\n want ' + (c[2] || 0) + ' ' + JSON.stringify(want)));
});
if (stray.length) console.log('also printed:\n' + stray.slice(0, 40).join('\n'));
if (h.halted) { bad++; console.log('halted'); }
console.log('shell and tools: ' + good + ' of ' + (good + bad) + ' checks passed');
process.exitCode = bad ? 1 : 0;
