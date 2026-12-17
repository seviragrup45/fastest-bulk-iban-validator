import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

// Fastest bulk IBAN checksum validator.
// One pass over the raw bytes: spaces skipped, a-z folded to A-Z by value.
// The rearranged number is the suffix (chars 5..end) followed by the first
// 4 chars, which always expand to exactly 6 digits (letter=2, letter=2,
// digit=1, digit=1), so validity is ((suffixMod * 27) + prefix) % 97 === 1
// because 10^6 mod 97 = 27. No strings, no BigInt, no regex per line.
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + '/' + name);
const len = buf.length;

// Output is at most 11 bytes per line and lines average far longer, so
// half the input size almost always suffices; flush() doubles if not.
// Benchmarked against a 2x allocation: equal or faster, fewer pages touched.
let cap = (len >> 1) + 64;
let out = Buffer.allocUnsafe(cap);
let o = 0;
let n = 0; // non-space chars seen on this line
let c0 = 88; // 'X'
let c1 = 88;
let pre = 0; // value of first 4 chars expanded (max 353599)
let suf = 0; // running value of chars 5..end, reduced lazily
let ok = 1;
let lead = 0; // leading ASCII letters confirmed (0, 1 or 2)

function flush() {
  if (o + 11 > cap) {
    const nb = Buffer.allocUnsafe(cap * 2);
    out.copy(nb);
    out = nb;
    cap *= 2;
  }
  if (lead < 2) {
    out[o++] = 88;
    out[o++] = 88;
  } else {
    out[o++] = c0;
    out[o++] = c1;
  }
  if (ok && lead === 2 && n >= 15 && n <= 34 && ((suf % 97) * 27 + pre) % 97 === 1) {
    out[o++] = 32; out[o++] = 86; out[o++] = 65; out[o++] = 76;
    out[o++] = 73; out[o++] = 68; out[o++] = 10; // " VALID\n"
  } else {
    out[o++] = 32; out[o++] = 73; out[o++] = 78; out[o++] = 86;
    out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    out[o++] = 10; // " INVALID\n"
  }
  n = 0; c0 = 88; c1 = 88; pre = 0; suf = 0; ok = 1; lead = 0;
}

for (let i = 0; i < len; i++) {
  const b = buf[i];
  if (b === 10) { flush(); continue; }
  if (b === 32) continue;
  let v, mul;
  if (b >= 48 && b <= 57) { v = b - 48; mul = 10; }
  else if (b >= 65 && b <= 90) { v = b - 55; mul = 100; }
  else if (b >= 97 && b <= 122) { v = b - 87; mul = 100; }
  else v = -1;
  if (n === 0) {
    if (v >= 10) { c0 = v + 55; lead = 1; pre = v; n = 1; }
    else { const j = buf.indexOf(10, i); i = (j < 0 ? len : j) - 1; n = 1; }
  } else if (n === 1) {
    if (lead === 1 && v >= 10) { c1 = v + 55; lead = 2; pre = pre * 100 + v; n = 2; }
    else { const j = buf.indexOf(10, i); i = (j < 0 ? len : j) - 1; n = 2; }
  } else {
    n++;
    if (v < 0 || n > 34 || (n <= 4 && v >= 10)) {
      ok = 0;
      const j = buf.indexOf(10, i);
      i = (j < 0 ? len : j) - 1;
    } else if (n <= 4) {
      pre = pre * 10 + v;
    } else {
      suf = suf * mul + v;
      // Lazy reduction: suf stays an exact integer (next step multiplies by
      // at most 100, so suf <= 1e14 + 35 << 2^53). Benchmarked thresholds
      // 1e7 / 1e9 / 1e12 on 95k-300k line mixes; 1e12 was fastest because
      // the modulo runs a handful of times per line instead of per char.
      if (suf > 1e12) suf %= 97;
    }
  }
}
if (len > 0 && buf[len - 1] !== 10) flush();

const id = name.endsWith('.in') ? name.slice(0, -3) : name;
writeFileSync(outDir + '/' + id + '.out', out.subarray(0, o));
