'use strict';
// A certificate made on the spot, for the tests of the relay and of the Android app (DER by hand; Node can sign but not issue).
var crypto = require('crypto');
function der(tag, parts) { var b = Buffer.isBuffer(parts) ? parts : Buffer.concat(parts), n = b.length; return Buffer.concat([Buffer.from(n < 128 ? [tag, n] : n < 256 ? [tag, 0x81, n] : [tag, 0x82, n >> 8, n & 255]), b]); }
function oid(s) { var a = s.split('.').map(Number), out = [a[0] * 40 + a[1]]; a.slice(2).forEach(function (n) { var p = [n & 127]; while (n >>= 7) p.unshift(n & 127 | 128); out = out.concat(p); }); return der(6, Buffer.from(out)); }
function certificate(name, from, to) { // from, to: days from now, -1 and 1 if left out
  var keys = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }), alg = der(0x30, [oid('1.2.840.10045.4.3.2')]), dn = der(0x30, [der(0x31, [der(0x30, [oid('2.5.4.3'), der(12, Buffer.from(name))])])]);
  function time(ms) { return der(0x17, Buffer.from(new Date(ms).toISOString().replace(/[-:T]/g, '').slice(2, 14) + 'Z')); }
  var tbs = der(0x30, [der(0xA0, [der(2, Buffer.from([2]))]), der(2, Buffer.from([1, 2, 3])), alg, dn, der(0x30, [time(Date.now() + (from === undefined ? -1 : from) * 864e5), time(Date.now() + (to === undefined ? 1 : to) * 864e5)]), dn, keys.publicKey.export({ type: 'spki', format: 'der' }),
    der(0xA3, [der(0x30, [der(0x30, [oid('2.5.29.17'), der(4, [der(0x30, [der(0x82, Buffer.from(name))])])]), der(0x30, [oid('2.5.29.19'), der(1, Buffer.from([255])), der(4, [der(0x30, [der(1, Buffer.from([255]))])])])])])]);
  var cert = der(0x30, [tbs, alg, der(3, [Buffer.from([0]), crypto.sign('sha256', tbs, keys.privateKey)])]);
  return { cert: '-----BEGIN CERTIFICATE-----\n' + cert.toString('base64').replace(/(.{64})/g, '$1\n') + '\n-----END CERTIFICATE-----\n', key: keys.privateKey.export({ type: 'pkcs8', format: 'pem' }) };
}
module.exports = { certificate: certificate };
