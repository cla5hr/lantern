'use strict';
// Reads a user disk without the kernel, straight from the description at the top of os/fs.tlw,
// and checks that everything in it fits together. image(sector, count) -> bytes.
function mount(disk, blocks) { // disk: Buffer of the whole disk; repeats the journal in a copy of the metadata
  var B = 4096, meta = Buffer.from(disk.subarray(0, 68 * B)), out = { fresh: false, problems: [], files: {}, dirs: {}, free: 0, torn: false, repeated: false };
  function sum(h, b, words) { for (var i = 0; i < words; i++) { h ^= b.readUInt32LE(i * 4); h = Math.imul((h << 5) | (h >>> 27), 0x01000193) >>> 0; } return h; }
  if (meta.readUInt32LE(0) !== 0x32534648) { out.fresh = true; return out; }
  var j = meta.subarray(34 * B, 35 * B), n = j.readInt32LE(8), h = 0, i;
  if (j.readUInt32LE(0) === 0x4C4E524A && n >= 0 && n <= 33) {
    for (i = 0; i < n; i++) h = sum(h, meta.subarray((35 + i) * B), 1024);
    if (sum(h, j.subarray(16), 33) !== j.readUInt32LE(12)) out.torn = true;
    else for (i = 0; i < n; i++) { var to = j.readInt32LE(16 + i * 4) * B; if (meta.compare(meta, (35 + i) * B, (36 + i) * B, to, to + B)) out.repeated = true; meta.copy(meta, to, (35 + i) * B, (36 + i) * B); }
  }
  var used = new Uint8Array(blocks), seen = {};
  for (i = 0; i < 68; i++) used[i] = 1;
  function claim(b, who) { if (b < 68 || b >= blocks) { out.problems.push(who + ' uses block ' + b); return false; } if (used[b]) { out.problems.push(who + ' shares block ' + b); return false; } used[b] = 1; return true; }
  function content(ino, who) {
    var o = 2 * B + ino * 64, size = meta.readInt32LE(o + 4), data = Buffer.alloc(Math.min(size, 1 << 28)), k;
    function piece(b, at) { if (b && claim(b, who)) { if (at * B < size) disk.copy(data, at * B, b * B, (b + 1) * B); else out.problems.push(who + ' has a block past its end'); } }
    function table(b, at, deep) { if (!b || !claim(b, who)) return; for (var i = 0; i < 1024; i++) { var x = disk.readInt32LE(b * B + i * 4); if (deep) table(x, at + i * 1024, false); else piece(x, at + i); } }
    for (k = 0; k < 10; k++) piece(meta.readInt32LE(o + 16 + k * 4), k);
    table(meta.readInt32LE(o + 56), 10, false); table(meta.readInt32LE(o + 60), 1034, true);
    return data;
  }
  (function walk(ino, path) {
    if (seen[ino]) { out.problems.push('inode ' + ino + ' is in the tree twice: ' + path); return; } seen[ino] = true;
    var d = content(ino, path), names = {};
    out.dirs[path] = true;
    for (var p = 0; p < d.length; p += 64) {
      var x = d.readInt32LE(p); if (!x) continue;
      var e = d.indexOf(0, p + 4), name = d.toString('utf8', p + 4, e), kind = x > 1 && x < 2048 ? meta.readInt32LE(2 * B + x * 64) : -1;
      if (names[name]) out.problems.push(path + '/' + name + ' is listed twice'); names[name] = true;
      if (kind === 2) walk(x, path + '/' + name);
      else if (kind === 1) { if (seen[x]) out.problems.push('inode ' + x + ' is in the tree twice'); seen[x] = true; out.files[path + '/' + name] = content(x, path + '/' + name); }
      else out.problems.push(path + '/' + name + ' points at inode ' + x + ' of kind ' + kind);
    }
  })(1, '/home');
  for (i = 2; i < 2048; i++) if (meta.readInt32LE(2 * B + i * 64) !== 0 && !seen[i]) out.problems.push('inode ' + i + ' is lost');
  for (i = 0; i < blocks; i++) { var bit = meta[B + (i >> 3)] >> (i & 7) & 1; if (bit !== used[i]) { out.problems.push('block ' + i + (bit ? ' is lost' : ' is used but marked free')); if (out.problems.length > 20) break; } if (!bit) out.free++; }
  return out;
}
module.exports = { mount: mount };
