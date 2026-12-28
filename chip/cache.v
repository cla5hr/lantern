// Memory is far away: an answer from it takes ten ticks and more. So the processor keeps copies of what it used last in small, fast
// memories on the chip, the caches: one for instructions, one for data, 16 KB each.
//
// Both work the same way. Memory is thought of in lines of 32 bytes. Bits 13:5 of an address say in which of the 512 drawers its line
// may lie; next to each drawer a label says which line it really is (bits 31:14), and whether there is one at all.
// The drawers are block RAM: ask for an address in one tick, get the answer in the next.
//
// The way to the memory ("the bus") has one simple rule. Whoever wants something holds up `req` with the address of a word, whether
// to write, and how many words will follow after this one (`more`). Each tick with `ack` moves one word: for reading it is on `rdata` then, for
// writing the next one has to follow in the next tick; address and `more` go along, word by word. With the last one the wish is fulfilled.
// Nothing crosses a border of 256 bytes, so there are never more than 64 words at once.

// ---- instructions ----
module wick_fetch (
  input  wire        clk,
  input  wire        reset,
  input  wire [15:0] ram_pages,  // how much memory there is, in steps of 64 KB
  input  wire [31:0] look,       // where to look: the answer comes in the next tick
  input  wire        live,       // somebody wants the answer
  output reg  [31:0] pc,         // what the answer is about
  output wire [31:0] word,
  output wire        ready,
  input  wire        forget,     // all copies are out of date
  output wire        busy,
  output wire        req,
  output wire [31:2] addr,
  output wire [2:0]  more,
  input  wire        ack,
  input  wire [31:0] rdata
);
  localparam LOOK = 2'd0, FILL = 2'd1, SETTLE = 2'd2, CLEAR = 2'd3;
  (* no_rw_check *) reg [31:0] drawer [0:4095];
  (* no_rw_check *) reg [18:0] label [0:511];
  reg [31:0] word_q;
  reg [18:0] label_q;
  reg [1:0]  state = CLEAR;
  reg [8:0]  count = 9'd0;
  reg [31:5] line;               // the line that is being fetched
  reg        wish = 1'b0;        // forget, as soon as the bus is free

  // Outside of the memory every word is 0, which is no instruction.
  wire [15:0] page = pc[31:16] - 16'd1;
  wire outside = page >= ram_pages;
  wire hit = label_q == {1'b1, pc[31:14]};
  // While a line comes in, its words can be used at once: the ticks are as many as the words
  wire passing = state == FILL && ack && pc[31:2] == {line, count[2:0]};
  assign ready = outside || (state == LOOK && hit) || passing;
  assign word = outside ? 32'd0 : state == FILL ? rdata : word_q;
  assign req = state == FILL;
  assign addr = {line[31:16] - 16'd1, line[15:5], count[2:0]};
  assign more = ~count[2:0];
  assign busy = state == CLEAR || wish;

  wire fill = state == FILL && ack, last = fill && count[2:0] == 3'd7;
  always @(posedge clk) begin
    word_q <= drawer[look[13:2]];
    label_q <= label[look[13:5]];
    if (fill) drawer[{line[13:5], count[2:0]}] <= rdata;
    if (last || state == CLEAR) label[state == CLEAR ? count : line[13:5]] <= state == CLEAR ? 19'd0 : {1'b1, line[31:14]};
    pc <= look;
    wish <= !reset && (forget || (wish && state != CLEAR));
    if (reset) begin state <= CLEAR; count <= 9'd0; end
    else case (state)
      LOOK: if (wish) begin state <= CLEAR; count <= 9'd0; end else if (live && !hit && !outside) begin state <= FILL; line <= pc[31:5]; count <= 9'd0; end
      FILL: if (ack) begin count <= count + 9'd1; if (last) state <= SETTLE; end
      SETTLE: state <= LOOK;
      CLEAR: begin count <= count + 9'd1; if (count == 9'd511) state <= SETTLE; end
    endcase
  end
endmodule

// ---- data ----
// Reading looks into the drawers first. Writing changes the copy, if there is one, and always goes on to the memory, through a short
// queue, so that the processor needn't wait: the memory always knows everything soon, and devices can read it there.
// Any address is allowed. The drawers are 8 bytes wide; what crosses that border is done in two rounds.
module wick_data (
  input  wire        clk,
  input  wire        reset,
  input  wire [31:0] look,       // address of the instruction that comes next
  input  wire        next,       // it comes in the next tick
  input  wire        load,       // now: what the instruction wants. Held until done
  input  wire        store,
  input  wire [31:0] ea,
  input  wire [1:0]  size,       // 1, 2, 4, 8 bytes
  input  wire        extend,     // fill up with the sign
  input  wire [63:0] sdata,
  output wire        done,
  output reg  [63:0] ldata,
  input  wire        forget,     // all copies are out of date
  input  wire        drop,       // or one drawer
  input  wire [13:5] drop_line,
  output wire        busy,
  input  wire        want_empty, // empties the queue
  output wire        empty,
  output wire        r_req,      // bus: reading
  output wire [31:2] r_addr,
  output wire [2:0]  r_more,
  input  wire        r_ack,
  input  wire [31:0] rdata,
  output wire        w_req,      // bus: writing
  output wire [31:2] w_addr,
  output wire        w_more,
  output wire [31:0] w_data,
  output wire [3:0]  w_strb,
  input  wire        w_ack
);
  localparam LOOK = 3'd0, DRAIN = 3'd1, FILL = 3'd2, SETTLE = 3'd3, CLEAR = 3'd4;
  (* no_rw_check *) reg [31:0] even [0:2047];   // words at addresses that end with 0 or 8
  (* no_rw_check *) reg [31:0] odd  [0:2047];
  (* no_rw_check *) reg [18:0] label [0:511];
  reg [63:0] q;
  reg [18:0] label_q;
  reg [2:0]  state = CLEAR;
  reg [8:0]  count = 9'd0;
  reg        second;             // the second round of one that crosses a border
  reg [31:3] ea2;
  reg [63:0] kept;               // what the first round brought

  wire [2:0]  off  = ea[2:0];
  wire [3:0]  bytes = 4'd1 << size;
  wire        crosses = {1'b0, off} + bytes > 4'd8;
  wire [31:3] here = second ? ea2 : ea[31:3];
  wire        hit = label_q == {1'b1, here[31:14]};
  wire        can = state == LOOK;
  wire        go_on = can && ((load && hit) || (store && room));
  assign done = go_on && (second || !crosses);
  assign busy = state == CLEAR;
  wire [31:3] at = next ? look[31:3] : go_on ? ea[31:3] + 29'd1 : here;

  // reading: turn the 8 bytes so that the wanted one comes first
  reg [63:0] turned;
  always @* case (off)
    3'd0: turned = q;
    3'd1: turned = {q[7:0], q[63:8]};
    3'd2: turned = {q[15:0], q[63:16]};
    3'd3: turned = {q[23:0], q[63:24]};
    3'd4: turned = {q[31:0], q[63:32]};
    3'd5: turned = {q[39:0], q[63:40]};
    3'd6: turned = {q[47:0], q[63:48]};
    default: turned = {q[55:0], q[63:56]};
  endcase
  integer i, j, k;
  reg [63:0] all;                // in the second round the first bytes are those of the first
  always @* begin
    for (i = 0; i < 8; i = i + 1) all[8 * i +: 8] = second && i + {29'd0, off} < 8 ? kept[8 * i +: 8] : turned[8 * i +: 8];
    ldata = all;
    case (size)
      2'd0: ldata[31:0] = {{24{extend && all[7]}}, all[7:0]};
      2'd1: ldata[31:0] = {{16{extend && all[15]}}, all[15:0]};
      default: ;
    endcase
  end

  // writing: turn the other way, and say which of the 8 bytes count
  reg [63:0] out;
  always @* case (off)
    3'd0: out = sdata;
    3'd1: out = {sdata[55:0], sdata[63:56]};
    3'd2: out = {sdata[47:0], sdata[63:48]};
    3'd3: out = {sdata[39:0], sdata[63:40]};
    3'd4: out = {sdata[31:0], sdata[63:32]};
    3'd5: out = {sdata[23:0], sdata[63:24]};
    3'd6: out = {sdata[15:0], sdata[63:16]};
    default: out = {sdata[7:0], sdata[63:8]};
  endcase
  wire [15:0] marks = {8'd0, size == 2'd3 ? 8'hFF : size == 2'd2 ? 8'h0F : size == 2'd1 ? 8'h03 : 8'h01} << off;
  wire [7:0]  strb = second ? marks[15:8] : marks[7:0];

  // The queue: up to four pieces of 8 bytes. Neighbours that come one after the other share a piece.
  reg [28:0] qa [0:3];
  reg [63:0] qd [0:3];
  reg [7:0]  qs [0:3];
  reg [1:0]  head, tail;         // tail: the piece that came last
  reg [2:0]  held;
  reg [31:3] tail_a;
  reg [7:0]  tail_s;
  reg [2:0]  age;
  reg        sending, half;      // half: the first of two words is through
  wire       same = held != 3'd0 && tail_a == here && !(sending && held == 3'd1);
  wire       room = same || held != 3'd4;
  wire       push = can && store && room;
  wire [1:0] slot = same ? tail : tail + 2'd1;
  wire [7:0] hs = qs[head];
  wire [63:0] hd = qd[head];
  wire       up = half || hs[3:0] == 4'd0;      // the upper of the two words
  assign w_req  = sending;
  assign w_addr = {qa[head][28:13] - 16'd1, qa[head][12:0], up};
  assign w_more = !up && hs[7:4] != 4'd0;
  assign w_data = up ? hd[63:32] : hd[31:0];
  assign w_strb = up ? hs[7:4] : hs[3:0];
  assign empty  = held == 3'd0;
  wire       sent = sending && w_ack && !w_more;
  wire       rush = want_empty || state == DRAIN || held > 3'd1 || age == 3'd7;
  always @(posedge clk) begin
    if (push) begin
      for (j = 0; j < 8; j = j + 1) if (strb[j]) qd[slot][8 * j +: 8] <= out[8 * j +: 8];
      qa[slot] <= here; qs[slot] <= same ? tail_s | strb : strb;
      tail_a <= here; tail_s <= same ? tail_s | strb : strb; tail <= slot;
    end
    age <= push ? 3'd0 : age == 3'd7 ? age : age + 3'd1;
    if (reset) begin held <= 3'd0; head <= 2'd0; tail <= 2'd3; sending <= 1'b0; half <= 1'b0; end
    else begin
      held <= held + {2'd0, push && !same} - {2'd0, sent};
      if (sent) begin sending <= 1'b0; half <= 1'b0; head <= head + 2'd1; end
      else if (sending) begin if (w_ack) half <= 1'b1; end
      else if (held != 3'd0 && rush && !(push && same)) sending <= 1'b1;
    end
  end

  // the drawers
  assign r_req = state == FILL;
  assign r_more = ~count[2:0];
  assign r_addr = {here[31:16] - 16'd1, here[15:5], count[2:0]};
  wire fill = state == FILL && r_ack, last = fill && count[2:0] == 3'd7;
  wire write = push && hit;
  wire [10:0] wa = fill ? {here[13:5], count[2:1]} : here[13:3];
  wire [3:0]  we0 = fill ? {4{!count[0]}} : write ? strb[3:0] : 4'd0;
  wire [3:0]  we1 = fill ? {4{count[0]}}  : write ? strb[7:4] : 4'd0;
  wire [31:0] wd0 = fill ? rdata : out[31:0], wd1 = fill ? rdata : out[63:32];
  always @(posedge clk) begin
    q <= {odd[at[13:3]], even[at[13:3]]};
    label_q <= label[at[13:5]];
    for (k = 0; k < 4; k = k + 1) begin
      if (we0[k]) even[wa][8 * k +: 8] <= wd0[8 * k +: 8];
      if (we1[k]) odd[wa][8 * k +: 8] <= wd1[8 * k +: 8];
    end
    if (last || drop || state == CLEAR) label[state == CLEAR ? count : drop ? drop_line : here[13:5]] <= last ? {1'b1, here[31:14]} : 19'd0;
    if (go_on && !second) begin kept <= turned; ea2 <= ea[31:3] + 29'd1; end
    second <= !reset && !done && (go_on || second);
    if (reset || forget) begin state <= CLEAR; count <= 9'd0; end
    else case (state)
      LOOK:  if (load && !hit) begin state <= empty ? FILL : DRAIN; count <= 9'd0; end
      DRAIN: if (empty) state <= FILL;
      FILL:  if (r_ack) begin count <= count + 9'd1; if (last) state <= SETTLE; end
      SETTLE: state <= LOOK;
      default: begin count <= count + 9'd1; if (count == 9'd511) state <= SETTLE; end
    endcase
  end
endmodule
