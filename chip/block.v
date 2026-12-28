// Copies and fills whole blocks: the instructions mcpy, mset, msetw. While it works, everything else waits.
//
// The work is cut into pieces that lie within one line of the memory (32 bytes). For copying, the one or two lines that hold the
// wanted bytes are brought in first, then the piece is written. When source and target overlap and the target is the higher one, the
// last piece goes first, so that nothing is written over before it was read.
module wick_block (
  input  wire        clk,
  input  wire        reset,
  input  wire [15:0] ram_pages,
  input  wire        go,         // held until done
  input  wire [1:0]  kind,       // 1 mcpy, 2 mset, 3 msetw
  input  wire [31:0] to,
  input  wire [31:0] from,       // or the value to fill with
  input  wire [31:0] count,
  output wire        done,
  output wire        bad,        // together with done: not all of it is memory, nothing was changed
  output wire [31:0] bad_at,
  output wire        drop,       // the data cache must forget this line
  output wire [13:5] drop_line,
  output wire        req,        // bus, see cache.v
  output wire        write,
  output wire [31:2] addr,
  output wire [2:0]  more,
  output wire [31:0] wdata,
  output wire [3:0]  wstrb,
  input  wire        ack,
  input  wire [31:0] rdata
);
  localparam START = 4'd0, CHECK = 4'd1, CUT = 4'd2, LOOK = 4'd3, READ = 4'd4, WRITE = 4'd5, DONE = 4'd6, BAD = 4'd7, PLACE = 4'd8;
  reg [3:0]  step = 4'd0;
  wire       copy = kind == 2'd1;

  // How much, in bytes, and does it fit? Addresses count from the beginning of the memory here.
  reg  [33:0] size;
  reg  [31:0] d, s;              // the next target and source byte; from behind: the one after the last
  wire [34:0] d_end = {3'd0, d} + {1'b0, size}, s_end = {3'd0, s} + {1'b0, size};
  wire [34:0] top = {3'd0, ram_pages, 16'd0};
  reg  [31:0] left;
  reg         down;              // from the last piece to the first
  reg         late_bad;          // it was the source
  wire [31:0] apart = d - s;
  reg  [31:0] gap;               // from a target byte to its source

  // the next piece: from p, n bytes
  wire [5:0] room = down ? (d[4:0] == 5'd0 ? 6'd32 : {1'b0, d[4:0]}) : 6'd32 - {1'b0, d[4:0]};
  wire [5:0] take = left < {26'd0, room} ? left[5:0] : room;
  reg  [31:0] p, ps, ps_last;    // target, source, last source byte
  reg  [4:0]  p_last;
  reg         last;

  // Two lines of the source: the one with an even number and the one with an odd one. Words 0, 2, 4, 6 of each are in `b0`, the others in `b1`.
  reg [31:0] b0 [0:7], b1 [0:7];
  reg [31:5] line0, line1;
  reg        have0, have1;
  function here(input [31:5] a, input [31:5] l0, input h0, input [31:5] l1, input h1); here = a[5] ? h1 && l1 == a : h0 && l0 == a; endfunction
  wire first_here = here(ps[31:5], line0, have0, line1, have1), last_here = here(ps_last[31:5], line0, have0, line1, have1);
  reg  [31:5] want;
  reg  [2:0]  at;                // word within the line

  // One word of the target is made of two neighbouring words of the source. shift: how many bytes the source is further on.
  wire [1:0]  shift = gap[1:0];
  wire [31:0] w_at = {p[31:5], at, 2'd0};
  wire [31:0] from_at = w_at + gap;
  wire [3:0]  k = from_at[5:2];
  wire [31:0] x0 = b0[k[3:1] + {2'd0, k[0]}], x1 = b1[k[3:1]];
  wire [31:0] lo = k[0] ? x1 : x0, hi = k[0] ? x0 : x1;
  // for filling: the byte, or the word turned so that its first byte falls on the first address
  wire [1:0]  turn = to[1:0];
  wire [31:0] fill = kind == 2'd2 ? {4{from[7:0]}} : turn == 2'd0 ? from : turn == 2'd1 ? {from[23:0], from[31:24]} : turn == 2'd2 ? {from[15:0], from[31:16]} : {from[7:0], from[31:8]};
  wire [31:0] moved = shift == 2'd0 ? lo : shift == 2'd1 ? {hi[7:0], lo[31:8]} : shift == 2'd2 ? {hi[15:0], lo[31:16]} : {hi[23:0], lo[31:24]};
  wire [3:0]  after_first = at == p[4:2] ? 4'hF << p[1:0] : 4'hF, till_last = at == p_last[4:2] ? 4'hF >> ~p_last[1:0] : 4'hF;

  assign req   = step == READ || step == WRITE;
  assign write = step == WRITE;
  assign addr  = write ? {p[31:5], at} : {want, at};
  assign more  = write ? p_last[4:2] - at : ~at;
  assign wdata = copy ? moved : fill;
  assign wstrb = after_first & till_last;
  assign drop  = step == WRITE;
  assign drop_line = p[13:5];
  assign done  = step == DONE || step == BAD;
  assign bad   = step == BAD;
  assign bad_at = late_bad ? from : to;

  always @(posedge clk) begin
    if (step == READ && ack) begin if (at[0]) b1[{want[5], at[2:1]}] <= rdata; else b0[{want[5], at[2:1]}] <= rdata; end
    if (reset) step <= START;
    else case (step)
      START: if (go) begin
        size <= kind == 2'd3 ? {count, 2'd0} : {2'd0, count};
        d <= {to[31:16] - 16'd1, to[15:0]}; s <= {from[31:16] - 16'd1, from[15:0]};
        have0 <= 1'b0; have1 <= 1'b0; late_bad <= 1'b0; step <= count == 32'd0 ? DONE : CHECK;
      end
      CHECK: begin
        gap <= s - d; down <= copy && {2'd0, apart} < size; left <= size[31:0];
        if (d_end > top) step <= BAD;
        else if (copy && s_end > top) begin late_bad <= 1'b1; step <= BAD; end
        else step <= PLACE;
      end
      PLACE: begin if (down) begin d <= d_end[31:0]; s <= s_end[31:0]; end step <= CUT; end
      CUT: begin                 // the target piece and where its bytes come from
        p <= down ? d - {26'd0, take} : d; ps <= down ? s - {26'd0, take} : s;
        d <= down ? d - {26'd0, take} : d + {26'd0, take}; s <= down ? s - {26'd0, take} : s + {26'd0, take};
        p_last <= (down ? d[4:0] : d[4:0] + take[4:0]) - 5'd1;
        ps_last <= (down ? s : s + {26'd0, take}) - 32'd1;
        left <= left - {26'd0, take}; last <= left == {26'd0, take};
        step <= LOOK;
      end
      LOOK:                      // is all of it here?
        if (copy && !first_here) begin want <= ps[31:5]; at <= 3'd0; step <= READ; end
        else if (copy && !last_here) begin want <= ps_last[31:5]; at <= 3'd0; step <= READ; end
        else begin at <= p[4:2]; step <= WRITE; end
      READ: if (ack) begin
        at <= at + 3'd1;
        if (want[5]) begin line1 <= want; have1 <= at == 3'd7; end else begin line0 <= want; have0 <= at == 3'd7; end
        if (at == 3'd7) step <= LOOK;
      end
      WRITE: if (ack) begin at <= at + 3'd1; if (more == 3'd0) step <= last ? DONE : CUT; end
      default: step <= START;
    endcase
  end
endmodule
