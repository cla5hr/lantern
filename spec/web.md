# Moth: how the browser is put together

Shared records: `moth/dom.tlw` (names, nodes, computed style, page). Read it first. All sizes in CSS pixels = screen
pixels. Text is UTF-8 everywhere except inside Flit. Colours are `0xAABBGGRR`.

One browser window is one process. Its tabs, and the frames inside a page, are pages with a document and a script engine of their own
(`moth/page_world.tlw`: the parts below keep their state in globals, which are exchanged when another page has its turn). Everything runs on one
thread: network data, timers and scripts are handled between frames.

| File | Provides | |
|---|---|---|
| `moth/html.tlw` | `html_begin(doc, text) -> *HtmlParser` · `html_step(p) -> *Node` | runs the tokenizer and tree builder (WHATWG rules) until the end (null) or until a `<script>` element is complete: returns it, the caller runs it and calls again |
| | `html_write(p, text)` | document.write while parsing |
| | `html_fragment(doc, context, text) -> *Node` | innerHTML: a Fragment node |
| | `html_serialize(n, inner, sb)` | innerHTML / outerHTML |
| | `html_decode(bytes, content_type, out: *StrBuf)` | bytes → UTF-8 text (BOM, header charset, `<meta charset>`; UTF-8, windows-1252/latin1, UTF-16) |
| `moth/css.tlw`, `css_select.tlw`, `css_props.tlw` | `css_parse(doc, text, base_url) -> *Sheet` | style sheet, incl. `@media`, `@import` list, `@supports`, custom properties |
| | `sel_parse(doc, text) -> *Sel` (null = invalid) · `sel_match(sel, n) -> bool` | selectors, also for querySelector/matches/closest |
| `moth/style.tlw` | `css_inline(n)` | re-reads the `style` attribute |
| | `style_update(doc, vw, vh)` | cascade and inheritance: sets `node.style` (and before/after) for all elements in the document, clears `style_dirty` |
| | `style_text(n, prop, sb)` | computed value as text for getComputedStyle |
| | `style_inline_get(n, prop, sb)` · `style_inline_set(n, prop, value, important)` | element.style |
| `moth/layout.tlw` | `layout_update(doc, vw, vh)` | makes boxes, sets `node.box`, clears `layout_dirty`. Calls style_update when needed |
| | `layout_size(doc, w: *i32, h: *i32)` | size of the whole page |
| | `node_rect(n, out: *RectF) -> bool` | border box in page coordinates (`struct RectF { x, y, w, h: f64 }`), false if not rendered |
| | `node_client(n, out: *RectF) -> bool` · `node_scroll_size(n, w, h)` | padding box size; scrollable content size |
| | `hit_test(doc, x, y) -> *Node` | deepest node (may be a text node) at page coordinates |
| | `text_hit(doc, x, y, node: **Node, off: *i32) -> bool` | for selecting text |
| `moth/paint.tlw` | `paint_page(doc, g: *Gfx, scroll_x, scroll_y, sel: *Selection)` | draws the visible part into g's clip; page (0,0) is drawn at (-scroll_x, -scroll_y). `sel`: the text to show as selected, or null |
| `moth/image.tlw` | `image_decode(bytes) -> *Image` | PNG, GIF, JPEG, WebP, BMP, ICO, SVG (`svg.tlw`); `state` 2 on failure. Moving ones: `image_anim.tlw`. Unpacking, shared with HTTP: `inflate(bytes, format, out: *Vec<u8>) -> bool` in `lib/inflate.tlw` |
| `moth/url.tlw` | `url_join(base, ref) -> str` · `struct Url` · `url_parse(s, base, *Url) -> bool` | WHATWG URL parsing, all schemes |
| `moth/http.tlw` | `page_request(page, url, method, headers, body, done, ctx) -> *Resource` | starts a request (http/https through the network card, `data:`, `file:` for local paths, `about:`); follows redirects, cookies, gzip/deflate, chunked, a memory cache; `done` is called later from `http_poll` |
| | `http_poll(page)` | call on `Ev.Net` and after timeouts |
| `moth/forms.tlw` | `form_state(n) -> *FormState`, `form_value`, `form_submit`, control editing | |
| `moth/page.tlw`, `page_input.tlw` | `page_open(page, url, method, body, type)` · `page_poll(page) -> i32` · `page_navigate(page, url, replace)` · `page_input(page, *Event)` | page life cycle: load, parse, sheets, images, scripts, events in the right order; ms until it wants to be called again |
| `moth/bind.tlw` (+ `bind_*.tlw`, `bind_*.js`) | see below | JavaScript access to the page. The `.js` parts are compiled only when a page first uses what is in them |
| `apps/moth/main.tlw` | the browser window: address bar, back/forward/reload, find, status, zoom | `tabs.tlw`, `downloads.tlw`, `store.tlw` (history, bookmarks), `pages.tlw` (about:…) |

More files, named after what they do: `layout_*.tlw`, `paint_*.tlw`, `image_*.tlw`, `anim.tlw` (transitions and animations), `canvas.tlw`, `page_frame.tlw` (frames), `page_module.tlw`.
Each begins with an explanation.

Text measuring and drawing use `lib/gfx.tlw` fonts: `font(size, style)`; `Font.width`, `glyph(c).adv`.

## Bindings (`moth/bind.tlw`)

| | |
|---|---|
| `js_open(page)` | creates the Vm, `window`, `document`, constructors; `page.vm` |
| `js_close(page)` | destroys it |
| `js_run(page, text, url, line)` | runs a classic script and its microtasks; errors go to the console and `window.onerror` |
| `js_event(page, target: *Node, type: str, init: *EventInit) -> bool` | dispatches a DOM event (`moth/events.tlw`) (capture, target, bubble; `on…` attributes and properties; target null = window). Returns false if preventDefault was called |
| `js_poll(page, now) -> i32` | runs due timers, animation frame callbacks and jobs; ms until the next, -1 = none. Animation frames run at most every 16 ms |
| `js_wrap(vm, n) -> Val` · `js_node(v) -> *Node` | node ↔ wrapper |

`struct EventInit { x, y, button, buttons, key: str, code: str, key_code, mods, dx, dy, detail: i32, bubbles, cancelable: bool, node: *Node }`.

Canvas: 2D context drawing into `node.image` (made at the canvas' size), including putImageData/getImageData/
createImageData with typed arrays sharing memory, fillRect, clearRect, strokeRect, fillText, measureText, paths,
drawImage, globalAlpha, save/restore, transforms.

## WebGL 1 (`moth/gl*.tlw`, `moth/glsl_*.tlw`, `moth/bind_gl.tlw`)

There is no graphics card: Moth draws the triangles itself. Nothing of it runs or takes memory before a page asks a canvas for its `webgl` context.

| File | |
|---|---|
| `glsl_read.tlw` | GLSL ES 1.00: preprocessor, grammar, types, the rules. Stops at the first mistake: `ERROR: 0:3: ';' : syntax error, ')' expected` |
| `glsl_code.tlw`, `glsl_ours.glsl` | the checked tree to a WebAssembly module, which Flit checks and translates like one from a stranger. The second file holds sine, powers and looking up textures, in GLSL itself |
| `gl.tlw` | what a context holds: buffers, textures, framebuffers, programs, memory |
| `gl_draw.tlw` | vertices, clipping, rows of pixels, depth and stencil, mixing. Explained at its beginning |
| `bind_gl.tlw` | what scripts see: a table of names with the kinds of their arguments, then one place that does it |

**Why nothing can get out.** A shader is a WebAssembly module whose only memory is that of its context; the addresses in it are checked by Flit. Buffers of vertices, depths and
the picture lie elsewhere: what goes in is copied, with the ends checked before drawing. A shader that never ends is stopped like a script that never ends.

**There:** the whole interface of WebGL 1 except what is named below; points, lines, triangles with exact edges (a pixel on an edge two triangles share is drawn once); textures from arrays, images, canvases and
ImageData, all formats and types of the core, cube maps, mipmaps, all wrappings and filters; framebuffers with textures and renderbuffers; depth, stencil, scissor, mixing, culling, polygonOffset;
errors, info logs, lost and restored contexts; and the extensions `OES_element_index_uint`, `OES_standard_derivatives`, `OES_vertex_array_object`, `ANGLE_instanced_arrays`, `EXT_blend_minmax`,
`WEBGL_lose_context`, `WEBGL_debug_renderer_info`.

**Not there:** WebGL 2; smooth edges (`antialias` is always false, as the standard allows); compressed textures and textures of floats; pictures from a `<video>`; lines wider than 1;
a context with `failIfMajorPerformanceCaveat` (there is one: no graphics card). Loops in shaders must have the simple form of the standard's appendix A.

**Limits:** textures up to 4096 on a side, 96 MB for each context, 8 contexts in a page (then the oldest is lost), 16 attributes, 8 varyings, 8 texture units. A shader that becomes too large is refused with a message.

Tests: `tests/web/glsl.test.js` (random shaders against the same in JavaScript, and the modules in Flit against Node), `tests/web/gl.test.js` (pictures against a slow, obvious way to draw them; random calls),
`tests/web/demos.test.js` (the Playground's pages). `node tests/web/gl_speed.js` measures.

## Order of a page load

1. `page_open` requests the document. When the first response arrives the old page's `beforeunload`-free teardown runs
   (`js_close`, `doc_free`), a new Doc is made and parsing starts.
2. `html_step` returns scripts: classic scripts without `defer`/`async` block the parser until fetched and run. Style sheets
   are requested as their elements appear; a script waits for sheets before it.
3. At the end: deferred scripts, `DOMContentLoaded`, then images and the rest, then `load` on window.
4. Later changes to the DOM set `style_dirty`/`layout_dirty`; the next frame updates and repaints.
