'use strict';
// Addresses, and what has to be said about them: for the relay (relay.test.js, relay/addresses.js) and for the Android app
// (tests/host/phone_lines.test.js, the class Addresses in phone/app.smali), which follow the same rules in two languages.
var net = require('net');
var BLOCKS = ['0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.0.0.0/24', '192.0.2.0/24',
  '192.31.196.0/24', '192.52.193.0/24', '192.88.99.0/24', '192.168.0.0/16', '192.175.48.0/24', '198.18.0.0/15', '198.51.100.0/24',
  '203.0.113.0/24', '224.0.0.0/4', '240.0.0.0/4'];
var PUBLIC = ['8.8.8.8', '1.1.1.1', '93.184.216.34', '223.255.255.255', '172.15.255.255', '172.32.0.0', '100.63.255.255', '100.128.0.0',
  '9.255.255.255', '11.0.0.0', '126.255.255.255', '128.0.0.0', '2606:4700:4700::1111', '2a00:1450::1', '2001:4860:4860::8888',
  '2001:200::1', '2400::', '3fff:1000::1', '2003::1', '2001:db7:ffff::', '2001:db9::', '2606:4700::6810:84e5', '2606:4700:3037::ac43:b5a2',
  '2a00:1450:4001::200e', '2607:7700::808:808', '2607:7700:0:5:0:1:a00:1', '2607:7700::ac20:1'];
var REFUSED = ['::', '::1', '0:0:0:0:0:0:0:1', '::0.0.0.1', '::ffff:127.0.0.1', '::ffff:8.8.8.8', '::FFFF:7f00:1', '0:0:0:0:0:ffff:0a00:0001',
  '::127.0.0.1', '::8.8.8.8', '::ffff:0:8.8.8.8', '64:ff9b::8.8.8.8', '64:ff9b::7f00:1', '64:ff9b:1::1', '100::1', 'fc00::1',
  'fd12:3456::1', 'fdff::', 'fe80::1', 'febf:ffff::1', 'fec0::1', 'ff02::1', 'ff0e::1', 'FF00::', '2001::1', '2001:0:7f00:1::',
  '2001:1ff:ffff::1', '2001:2::1', '2001:20::1', '2001:db8::1', '2001:0db8:ffff:ffff:ffff:ffff:ffff:ffff', '2002:7f00:1::1',
  '2002:808:808::1', '2620:4f:8000::1', '3fff::1', '3fff:fff:ffff::', '4000::1', '1fff::1', 'e000::1', '5f00::1', '2607:7700::a00:1',
  '2607:7700::10.0.0.1', '2607:fb90:1:2::c0a8:101', '2a01:4f8::ac1f:ffff', '2607:7700::6440:1', '2607:7700::7f00:1', '2607:7700::a9fe:a9fe'];
var MALFORMED = ['', ' ', 'localhost', '127.1', '1.2.3', '1.2.3.4.5', '256.1.1.1', '01.2.3.4', '1.2.3.04', '0x7f.0.0.1', '2130706433', '1.2.3.4 ',
  '1.2.3.4\n', '-1.2.3.4', '1.2.3.4%0', 'fe80::1%eth0', '2606:4700::1%1', '1::2::3', ':1', '1:', '1:2:3:4:5:6:7', '1:2:3:4:5:6:7:8:9',
  '12345::', 'g::', '[2606::1]', '::1.2.3', '::1.2.3.256', '1.2.3.4::', '2606:::1', '1:2:3:4:5:6:7:1.2.3.4', undefined, null,
  5];
var NETS = { a: [{ address: 'fe80::1:2%7', family: 'IPv6', cidr: 'fe80::1:2%7/64' }, { address: '2606:4700:1234:5678:9:a:b:c', family: 'IPv6',
  cidr: '2606:4700:1234:5678:9:a:b:c/64' }], b: [{ address: '8.20.30.40', family: 'IPv4', cidr: '8.20.30.40/22' }], c: [{ address: '9.9.9.9',
  family: 'IPv4', cidr: null }, { address: '4.4.4.4', family: 'IPv4', cidr: '4.4.4.4/0' }], lo: [{ address: '127.0.0.1', family: 'IPv4',
  cidr: '127.0.0.1/8', internal: true }] };
var HOME = ['2606:4700:1234:5678:9:a:b:c', '2606:4700:1234:5678::1', '2606:4700:1234:5601::1', '2606:4700:1234:56ff:ffff::', '8.20.30.40',
  '8.20.28.0', '8.20.31.255', '9.9.9.9', '4.4.4.4'];
var NOT_HOME = ['2606:4700:1234:5578::1', '2606:4700:1234:5700::1', '2606:4700:1235:5678::1', '8.20.27.255', '8.20.32.0', '9.9.9.8', '4.4.4.5',
  '1.1.1.1', '2a00:1450::1'];

function num(s) { return s.split('.').reduce(function (n, x) { return n * 256 + +x; }, 0); }
function dot(n) { return [n / 16777216 | 0, (n / 65536 | 0) & 255, (n / 256 | 0) & 255, n % 256].map(function (x) { return x & 255; }).join('.'); }
// Node's own list of blocks, to compare with; and every border of every block with its neighbours
var block = new net.BlockList(); BLOCKS.forEach(function (c) { c = c.split('/'); block.addSubnet(c[0], +c[1]); });
function borders() { var out = []; BLOCKS.forEach(function (c) { var p = c.split('/'), a = num(p[0]), z = a + Math.pow(2, 32 - p[1]) - 1; [a - 1, a, a + 1, (a + z) >>> 1, z - 1, z, z + 1].forEach(function (n) { if (n >= 0 && n <= 4294967295) out.push(dot(n)); }); }); return out; }
module.exports = { BLOCKS: BLOCKS, PUBLIC: PUBLIC, REFUSED: REFUSED, MALFORMED: MALFORMED, NETS: NETS, HOME: HOME, NOT_HOME: NOT_HOME, dot: dot, block: block, borders: borders };
