# Flit: the JavaScript engine

Read these first; everything else stands on them: `flit/value.tlw` (Val, cells, Obj, Vm), `flit/gc.tlw` (collector), `flit/str.tlw` (strings, atoms),
`flit/object.tlw` (shapes, own properties, elements, native functions). `flit/engine.tlw` is what the browser and the command import.

**The way of a script:** `lex.tlw`, `parse.tlw` (text to tree) → `scope.tlw` (which variable is meant, and where it lives) → `compile.tlw`, `compile_st.tlw` (tree
to bytecode, described in `vm_code.tlw`) → `vm.tlw` with `vm_help.tlw`, `vm_cold.tlw` (the interpreter) → for what runs often `jit.tlw`, `jit_run.tlw`. Generators and async
functions: `gen.tlw`. Modules: `module.tlw`. `blame.tlw` finds the words for error messages.

**The rules in short**
* A `Val` lives in two registers. Test with `is_…`, take apart with `as_…`, build with `js_…`. Numbers: always `js_num(d)`.
* Any function returning Val may return `exc()`; check `is_exc(v)` right away and return `exc()` yourself.
* Native functions: `fn(vm: *Vm, this: Val, args: []Val) -> Val`. Missing arguments: use `arg(args, i)` (undefined).
* The collector sees Vals and cell pointers in locals and on the native stack. It does NOT see them in memory from
  `new`/`Vec`/globals: use GC cells (`gc_vals`, `gc_alloc(Ck.Custom, …)` with a CellType) or `gc_root`/`gc_tracer`.
* Atoms are compared by pointer. `atom("text")` hashes each time: builtins that need a key in hot code keep it in a
  global `Val` registered with `gc_root`.
* Property names that are array indices (0 … 2³²-2) never are atoms in a shape: they go to `elems` (or, if very sparse, to a
  dictionary the core provides). `key_of` below makes the distinction.

## The core: `ops.tlw`, `props.tlw` (descriptors, proxies), `vm.tlw` (calls), `engine.tlw` (scripts)

| | |
|---|---|
| `key_of(vm, v, idx: *u32) -> PKey` | ToPropertyKey: null and *idx set for an index; `key_bad(k)`: an exception is pending |
| `get(vm, v, k) -> Val` · `get_idx(vm, v, i: u32) -> Val` · `get_val(vm, v, key: Val) -> Val` | with getters, proxies, prototypes; v may be a primitive |
| `set(vm, o: Val, k, v) -> bool` · `set_idx` · `set_val` | false = exception pending. They throw when the property refuses, as strict code does; `set_value(vm, o, key, v, strict)` leaves the choice |
| `has(vm, o: *Obj, k) -> i32` · `del(vm, o: *Obj, k) -> i32` | 1/0/-1 exception; `_idx` versions too |
| `own_keys(vm, o: *Obj, which) -> *Obj` | array of own keys in the order of the standard; which: `KeysOf.Strings \| Symbols \| EnumOnly`; null = exception |
| `get_own(vm, o: *Obj, k, i: u32, out: *PropDesc) -> i32` · `define_own(vm, o: *Obj, k, i: u32, d: *PropDesc, throw: bool) -> i32` | property descriptors; k null = the index i |
| `call(vm, f, this, args) -> Val` · `construct(vm, f, args, new_target) -> Val` | |
| `throw_val(vm, v) -> Val` · `throw_type(vm, "msg") -> Val`, `throw_range`, `throw_syntax`, `throw_ref` | set vm.exc, return exc() |
| `strict_eq` `loose_eq` `same_value` `same_value_zero` `compare` `type_of` `instance_of` | |
| `iter_open(vm, v, it: *Iter) -> bool` · `iter_next(vm, it, out: *Val) -> i32` (1 value, 0 done, -1 exception) · `iter_close(vm, it)` | with a fast path for plain arrays |
| `vm_new() -> *Vm` · `vm_free` · `eval_script(vm, src: str, file: str, line) -> Val` · `run_jobs(vm)` · `enqueue(vm, f, a, b, c, d)` | `vm_new` calls `builtins_init(vm)` |
| function constructor: `compile_function(vm, params: str, body: str, name: str, kind) -> Val` | for `new Function` |
| `async`/generators: `gen_resume(vm, g: *Obj, mode, v) -> Val` | used by the generator prototype |
| `stack_from(vm, o: *Obj, until: *Obj)` | writes the `stack` of an error, from the caller of the function `until` on (null: from here); behind `Error.captureStackTrace` |

## `flit/conv.tlw` — conversions (builtins)

`to_num(vm, v, out: *f64) -> bool`, `to_numeric`, `to_int(vm, v, out: *f64) -> bool` (ToIntegerOrInfinity), `to_i32(vm, v, out: *i32) -> bool`,
`to_str(vm, v) -> *Str` (null = exception), `to_obj(vm, v) -> *Obj` (null = exception), `to_prim(vm, v, hint) -> Val`,
`to_bool(v) -> bool`, `num_to_str(d) -> *Str`, `str_to_num(s: *Str) -> f64`, `to_len`, `arg(args, i)`, `species…`. All `false`/null
results mean: exception pending.

## Builtins

`builtins_init(vm)` in `flit/builtins.tlw` creates every global and prototype named in `Vm`; one file per group
(`b_object`, `b_function`, `b_array`, `b_string`, `b_number`, `b_math`, `b_json`, `b_date`, `b_regexp`, `b_map`, `b_typed`, `b_promise`,
`b_symbol`, `b_proxy`, `b_iterator`, `b_bigint`, `b_error`, `b_intl`, `b_global`; `b_bytes`: Uint8Array to and from base64 and hex, `Math.sumPrecise`). What they share is in
`b_help.tlw`; behind them stand `b_rx.tlw` (regular expressions), `b_libm.tlw` and `pow.tlw` (exact elementary functions) and `b_unicode.tlw` (letters). Typed arrays: `struct Buffer { p: *u8, len: i32, … }` memory comes from `rt_alloc` so that
native code (canvas, crypto) can use it directly; `typed_info(v, *TypedInfo) -> bool` gives pointer, length and element type; and the core
has fast paths for element access in its loop.

## From bytecode to instructions: `jit.tlw`, `jit_run.tlw`

A function that runs often is translated into Wick instructions (memory for them: system call 59), and the machine's own translator turns these into WebAssembly.
* The frame stays the interpreter's, so either side can take over at any instruction.
* An instruction is translated for the kinds of values it has seen. If others come, `jit_bail` hands over to the interpreter, which leaves a hint, and
  the function is translated anew later.
* Everything rare goes through the helpers in `jit_run.tlw`; generators and async functions are always interpreted.
* Both must do exactly the same: `tests/js/core.test.js` runs its scripts both ways. To find out who is wrong: `flit --nojit FILE`, `flit --jit FILE` (translates from the second call on).

The finale runs the Wick interpreter (`host/cpu.js`) inside Flit. What matters for it: integer arithmetic (`|0`, `>>>`, `&`, `<<`, Math.imul), typed array reads
and writes, `switch` over dense integers, property reads on stable shapes (inline caches), calls, and variables captured by closures.

## WebAssembly: `wasm.tlw`, `wasm_run.tlw`, `wasm_plan.tlw`, `wasm_gen.tlw`, `b_wasm.tlw`

The first version of the standard whole, and what compilers use by default since: sign extension, saturating conversions, several results, bulk memory, reference types, mutable globals; i64 is a BigInt.
The object `WebAssembly` is made when a script first says its name.

* `wasm.tlw` reads a module and checks every function by the standard's rules. Nothing of a module runs that has not passed.
* `wasm_plan.tlw` finds out which local is needed where, `wasm_gen.tlw` writes Wick instructions, a function at a time: one with a loop before its first call, others at the second. Every access to memory is compared with its end.
* `wasm_run.tlw` holds instances, memories and tables, and an interpreter for what isn't translated: what runs once, and functions there is no room for (more than 36,000 instructions, or 4 MB of code in all). Both do exactly the same.
* A loop counts down and looks up now and then, so that a module without end can be stopped like a script.
* `b_wasm.tlw` is what scripts see. For other parts of the machine: `wasm_ready(vm)`, `wasm_made(vm, bytes, memory)`, `wasm_call(function, arguments)`; the shaders of WebGL are made this way.

Limits: a module 64 MB, a function 7,654,321 bytes and 50,000 locals, a memory 192 MB (the machine has 256), a table 10 million entries, 1 MB of stack.
Not there: threads and shared memory, SIMD, exceptions, tail calls, memories of 64 bits, garbage collected types.

`flit --wasm-slow` always interprets, `--wasm-fast` translates before the first call. Tests: `tests/js/wasm.test.js` (random and damaged modules, the interface; Node is the judge), speed: `tests/js/wasm_speed.js`.

## Modules: `module.tlw`

The engine links and runs modules, but knows neither addresses nor files. The host sets `vm.on_resolve` (name and importing file → address) and `vm.on_fetch` (please
bring this address) and answers with `module_arrived(vm, url, kind, text)` or `module_failed(vm, url, kind, why)`. It starts one with `module_open(vm, url)` or
`module_inline(vm, text, base_url, line)`, asks `module_state(vm, id)` (0 loading, 1 ready, 2 failed) and calls `module_run(vm, id)`, which gives a promise. In Moth this is `moth/page_module.tlw`,
on the command line `flit/tool.tlw`.

## Command line

`bin/flit.tlw`: `flit FILE.js [words]` runs a script or a module, `flit -e CODE` some code, `flit` alone in a terminal opens a prompt, `flit -h` tells the rest.
* `flit/tool.tlw` is what scripts find there besides the language: `print`, `console`, `read write append bytes files makeFolder remove`, `ask`, `wait`, timers, `scriptArgs`, `leave`.
* `flit/show.tlw` turns values into text for people: `show_val`, `show_line` (console.log). It never runs code of the script.
* `flit/prompt.tlw` is the prompt: `prompt_run()`, with history, colours and completion.

In development: `node tools/tlw.js run --root . bin/flit.tlw /tests/js/lang/basics.js`. The tests: `node tests/run.js js/`, and the public ones with `node tests/suites/js.js PATH-PART`.
