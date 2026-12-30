# Wick — the CPU of the Lantern computer

Wick is an original 32-bit little-endian load/store architecture. It was designed
around three ideas:

* **Checks are instructions.** `chk` compares an index with a length and traps, so
  the language can bounds-check every slice access for the price of one instruction.
* **Devices live in a separate port space**, so ordinary loads and stores never need
  to test for memory-mapped hardware. A translator can turn them into plain memory ops.
* **Calls clobber.** `call`/`ret` leave the temporary registers undefined. A
  translator never has to preserve dead temporaries across a call.

The machine is implemented twice: `host/cpu.js` (plain JavaScript, the reference)
and `host/jit.js` (translates Wick to WebAssembly). `tests/cpu` compares them. A third time it is a
description of a chip, in Verilog: `chip/`, compared with the reference by `tests/chip`.

## Registers

| Reg | Name | Role | After `call` returns |
|---|---|---|---|
| r0 | `zero` | always 0; writes are ignored | 0 |
| r1–r8 | `a0`–`a7` | arguments; results in `a0`,`a1` | a0,a1 = results, rest undefined |
| r9–r15 | `t0`–`t6` | temporaries | undefined |
| r16–r27 | `s0`–`s11` | saved by the callee | preserved |
| r28 | `at` | assembler/compiler scratch | undefined |
| r29 | `tp` | thread pointer, owned by the OS | preserved |
| r30 | `sp` | stack pointer, 8-byte aligned at calls | preserved |
| r31 | `ra` | return address | undefined |

Sixteen 64-bit IEEE-754 float registers: `f0`–`f7` arguments/temporaries (result in
`f0`), `f8`–`f15` saved by the callee.

**Undefined registers.** On `call`/`callr` the registers `t0`–`t6`, `at` become
undefined (args may be passed only in `a*`/`f0-7`). On `ret`, `a2`–`a7`, `t0`–`t6`,
`at`, `f1`–`f7` become undefined. Software must not read them before writing them. The
reference interpreter can poison them (`check` mode) to catch offenders. Traps and
`eret` preserve everything.

## Memory

* Addresses `0x00000000–0x0000FFFF` are never mapped: null pointers always fault.
* `0x00010000–0x00010FFF` is reserved for the implementation.
* RAM runs from `0x00011000` to `0x00010000 + RAMSIZE` (256 MiB by default).
* Instructions belong below `0x00810000` (the *code zone*, 8 MiB).
* Any alignment is legal for data. Instructions are 4-byte aligned. **Call targets
  must be 16-byte aligned.** `callr` checks both and traps MEMFAULT; other jumps don't.
* After writing instructions to memory run `fencei start, len`.

## Encoding

Every instruction is one 32-bit word (`li` and `switch` are followed by data words).

```
 31      27 23 22 18 17 13 12  8 7      0
[ ...    | d  |  c  |  b  |  a  |  op   ]   register form
[       imm14       |  b  |  a  |  op   ]   imm14 signed, bits 18..31
[          imm19          |  a  |  op   ]   imm19 signed, bits 13..31
[             imm24             |  op   ]   imm24 signed, bits 8..31
```

Branch, jump and call offsets are signed **word** offsets from the instruction itself.

## Instructions

`R[x]` integer register, `F[x]` float register. Arithmetic wraps modulo 2³².

| Op | Mnemonic | Effect |
|---|---|---|
| 00 | — | illegal instruction trap |
| 01–03 | `add/sub/mul a,b,c` | |
| 04,05 | `mulh/mulhu a,b,c` | high 32 bits of signed/unsigned product |
| 06–09 | `div/divu/rem/remu a,b,c` | trap DIVZERO if c = 0; `MIN/-1 = MIN`, `MIN%-1 = 0` |
| 0A–0C | `and/or/xor a,b,c` | |
| 0D–10 | `shl/shr/sar/rotl a,b,c` | shift count is taken mod 32 |
| 11–16 | `seq/sne/slt/sltu/sle/sleu a,b,c` | 1 or 0 |
| 17,18 | `min/max a,b,c` | signed |
| 19–1B | `clz/ctz/popc a,b` | clz(0)=ctz(0)=32 |
| 1C–1E | `sxb/sxh/zxh a,b` | sign-extend byte/half, zero-extend half |
| 1F | `sel a,b,c,d` | `a = b≠0 ? c : d` |
| 20–27 | `addi/muli/andi/ori/xori/shli/shri/sari a,b,imm14` | imm sign-extended |
| 28–2B | `slti/sltui/seqi/snei a,b,imm14` | |
| 2C | `lis a,imm19` | load small constant |
| 2D | `li a,imm32` | constant in the following word |
| 2E,2F | `sgti/sgtui a,b,imm14` | |
| 30–34 | `lw/lh/lhu/lb/lbu a,imm14(b)` | |
| 35–37 | `sw/sh/sb a,imm14(b)` | stores R[a] |
| 38–3B | `fld/fst/flw/fsw` | float load/store; `flw/fsw` convert to/from 32-bit |
| 3C–43 | `lwx/lhx/lhux/lbx/lbux/swx/shx/sbx a,b,c` | address `b + c*size` |
| 44–47 | `fldx/fstx/flwx/fswx a,b,c` | address `b + c*8` / `b + c*4` |
| 50–55 | `beq/bne/blt/bge/bltu/bgeu a,b,off14` | |
| 56 | `j off24` | |
| 57 | `call off24` | `ra = pc+4` |
| 58 | `callr a` | indirect call |
| 59 | `jr a` | indirect jump (preserves all registers) |
| 5A | `ret` | jump to `ra`, temporaries become undefined |
| 5B | `switch a,n` | followed by n words of byte offsets from this instruction; if `a <u n` jump to entry a, else continue after the table. If the chosen entry lies outside the memory, the jump goes to address 0 |
| 60–65 | `fadd/fsub/fmul/fdiv/fmin/fmax a,b,c` | `fmin`, `fmax`: NaN if either is NaN; -0 is less than 0 |
| 66–6E | `fsqrt/fneg/fabs/ffloor/fceil/ftrunc/frint/fmov/fsgl a,b` | `frint` ties to even; `fsgl` rounds to 32-bit |
| 70–72 | `feq/flt/fle a,b,c` | integer result; false on NaN |
| 73,74 | `fitod/futod a,b` | int → float |
| 75,76 | `fdtoi/fdtou a,b` | truncate, saturate; NaN → 0 |
| 77 | `fdtoim a,b` | truncate modulo 2³² (JavaScript ToInt32) |
| 78,79 | `fgetlo/fgethi a,b` | raw bits of a float |
| 7A | `fmake a,b,c` | float from raw bits lo=b, hi=c |
| 80 | `chk a,b` | trap BOUNDS if `R[a] >=u R[b]` |
| 81 | `mcpy a,b,c` | copy R[c] bytes from R[b] to R[a]; may overlap. Zero length never faults (also `mset`, `msetw`) |
| 82 | `mset a,b,c` | fill R[c] bytes at R[a] with R[b]&255 |
| 83 | `msetw a,b,c` | fill R[c] words at R[a] with R[b] |
| 90 | `sys n` | trap SYSCALL, EINFO = n, EPC = next instruction |
| 91 | `brk n` | trap BREAK, EINFO = n |
| 92 | `eret` | *priv.* return from trap |
| 93 | `wfi` | *priv.* sleep until an interrupt is pending |
| 94,95 | `in/out a,b,imm14` | *priv.* device port `R[b]+imm` |
| 96,97 | `rds/wrs a,n` | *priv.* read/write system register n |
| 98 | `fencei a,b` | *priv.* forget translations of code in [a, a+b) |
| 99 | `hint a,b,n` | no effect; debugging tools use it (see below) |

NaN payloads are not preserved by float registers, and which NaN an operation makes is not defined. Never keep non-float bit patterns
in them; canonicalise a NaN before taking its raw bits.

`hint` codes: 1 = block of R[b] bytes at R[a] allocated, 2 = block at R[a] freed, 3 = stop checking (allocator
internals), 4 = resume checking. In programs made for a debugger (`tlw build --look`) 8 = a statement begins here, 9 = a function
has come back: the debugger puts `brk` in their place, and nothing is lost when that one is skipped.
The bits of `chk` behind its two registers mean nothing to the processor; bit 18 says that R[b] is a pointer (`chk zero, p` traps if it is null).

## Traps and interrupts

System registers: 0 STATUS (bit0 IE interrupts enabled, bit1 U user mode), 1 ESTATUS,
2 EPC, 3 CAUSE, 4 EINFO, 5 EINFO2, 6 EVEC, 7–10 SCRATCH0–3, 11 PENDING (read only). 12–15 don't exist:
don't use them.

On a trap: `ESTATUS=STATUS; STATUS=0; EPC, CAUSE, EINFO, EINFO2` are set; `pc=EVEC`, which must be a multiple of 4.
`eret`: `STATUS=ESTATUS; pc=EPC`. If EVEC is 0, or the handler's first instruction traps itself, the machine stops and reports the trap.
(That is seen by EPC = EVEC while STATUS is 0. So no `sys` right in front of the handler: its EPC is the next instruction.)

| Cause | |
|---|---|
| 1 ILLEGAL | EINFO = instruction |
| 2 MEMFAULT | EINFO = address. **Imprecise** in the translator: registers and EPC may be stale (EPC = start of the faulting code region). The only legal response is to end the thread |
| 3 DIVZERO | EPC exact, other registers may be stale in the translator |
| 4 BOUNDS | EINFO = index, EINFO2 = length; EPC exact, other registers may be stale |
| 5 BREAK | EINFO = n |
| 6 SYSCALL | EINFO = n |
| 7 PRIVILEGE | EINFO = instruction |
| 16+k | interrupt line k: 0 timer, 1 input, 2 disk, 3 network |

Interrupts are taken only when IE=1, and only at calls, returns, jumps through a register, backward branches and after
privileged instructions (other straight-line code is never interrupted, but don't rely on it for atomicity; nor is an
interrupt certain at any one of these places, the chip takes none right after `in` and `rds`). Lines
are level-triggered: they stay pending until the device is acknowledged.
