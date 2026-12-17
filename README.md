# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/seviragrup45/fastest-bulk-iban-validator/rank.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/seviragrup45/fastest-bulk-iban-validator/reward.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Bounty: https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9

`main.ts` (Node.js 22, standard library only) reads the one file in
`/input`, validates one candidate IBAN per line, and writes
`<CC> VALID` / `<CC> INVALID` (or `XX INVALID`) per line to
`/output/<id>.out`.

How it is fast:

- One pass over the raw bytes. Spaces are skipped and `a-z` is folded by
  value; no per-line strings, no regex, no BigInt.
- The rearranged IBAN number is the suffix (chars 5..end) followed by the
  first 4 chars, which always expand to exactly 6 digits, so the check is
  `((suffixMod * 27) + prefix) % 97 === 1` (10^6 mod 97 = 27) computed in
  original order.
- The running suffix value is reduced mod 97 lazily (only past 1e12,
  still an exact integer), a handful of times per line.
- As soon as a line is certainly invalid (bad leading letters, illegal
  character, letter in the check digits, length past 34), the rest of the
  line is skipped with native `Buffer.indexOf` instead of a JS scan.
- Answers are written as bytes into a preallocated buffer.

Verified byte-identical against the kit's three public examples
(including the 95,189-line practice case) and against an independent
BigInt reference on 20,084 edge/fuzz lines (lengths 13-36, check digits
00/01/02/97/98/99, punctuation, accented letters, empty and spaces-only
lines, spaces anywhere, lower case).

Licensed under MIT; see the LICENSE file beside this one.
