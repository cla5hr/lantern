// Copies and fills whole blocks: the instructions mcpy, mset, msetw. While it works, everything else waits.
//
// The work is cut into pieces of up to 128 bytes, at the borders of 128 in the target, because the memory is quick only when it may give or take
// many words in a row. For copying, the up to 33 words that hold the wanted bytes are brought in first, then the piece is written. When source
// and target overlap and the target is the higher one, the last piece goes first, so that nothing is written over before it was read.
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
  output wire [5:0]  more,
  output wire [31:0] wdata,
  output wire [3:0]  wstrb,
  input  wire        ack,
  input  wire [31:0] rdata
);
  localparam START = 4'd0, CHECK = 4'd1, CUT = 4'd2, AIM = 4'd3, READ = 4'd4, WRITE = 4'd5, DONE = 4'd6, BAD = 4'd7, PLACE = 4'd8;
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

  // the next piece: from p, take bytes
  wire [7:0] room = down ? (d[6:0] == 7'd0 ? 8'd128 : {1'b0, d[6:0]}) : 8'd128 - {1'b0, d[6:0]};
  wire [7:0] take = left < {24'd0, room} ? left[7:0] : room;
  reg  [31:0] p, ps, ps_last;    // target, source, last source byte
  reg  [6:0]  p_last;
  reg         last;
  reg  [4:0]  at;                // word of the target within the 128 bytes

  // The words of the source. The last bits of its address say where a word stays: those with an even number in `b0`, the others in `b1`.
  reg  [31:0] b0 [0:31], b1 [0:31];
  reg  [31:2] r;                 // the one that is being read. At a border of 256 bytes a new transfer has to begin
  wire        r_end = r == ps_last[31:2];
  wire [5:0]  r_more = r[31:8] == ps_last[31:8] ? ps_last[7:2] - r[7:2] : ~r[7:2];

  // One word of the target is made of two neighbouring words of the source. shift: how many bytes the source is further on.
  wire [1:0]  shift = gap[1:0];
  wire [7:0]  from_at = {p[7], at, 2'd0} + gap[7:0];
  wire [5:0]  k = from_at[7:2];
  wire [31:0] x0 = b0[k[5:1] + {4'd0, k[0]}], x1 = b1[k[5:1]];
  wire [31:0] lo = k[0] ? x1 : x0, hi = k[0] ? x0 : x1;
  // for filling: the byte, or the word turned so that its first byte falls on the first address
  wire [1:0]  turn = to[1:0];
  wire [31:0] fill = kind == 2'd2 ? {4{from[7:0]}} : turn == 2'd0 ? from : turn == 2'd1 ? {from[23:0], from[31:24]} : turn == 2'd2 ? {from[15:0], from[31:16]} : {from[7:0], from[31:8]};
  wire [31:0] moved = shift == 2'd0 ? lo : shift == 2'd1 ? {hi[7:0], lo[31:8]} : shift == 2'd2 ? {hi[15:0], lo[31:16]} : {hi[23:0], lo[31:24]};
  wire [3:0]  after_first = at == p[6:2] ? 4'hF << p[1:0] : 4'hF, till_last = at == p_last[6:2] ? 4'hF >> ~p_last[1:0] : 4'hF;

  assign req   = step == READ || step == WRITE;
  assign write = step == WRITE;
  assign addr  = write ? {p[31:7], at} : r;
  assign more  = write ? {1'b0, p_last[6:2] - at} : r_more;
  assign wdata = copy ? moved : fill;
  assign wstrb = after_first & till_last;
  assign drop  = step == WRITE;
  assign drop_line = {p[13:7], at[4:3]};
  assign done  = step == DONE || step == BAD;
  assign bad   = step == BAD;
  assign bad_at = late_bad ? from : to;

  always @(posedge clk) begin
    if (step == READ && ack) begin if (r[2]) b1[r[7:3]] <= rdata; else b0[r[7:3]] <= rdata; end
    if (reset) step <= START;
    else case (step)
      START: if (go) begin
        size <= kind == 2'd3 ? {count, 2'd0} : {2'd0, count};
        d <= {to[31:16] - 16'd1, to[15:0]}; s <= {from[31:16] - 16'd1, from[15:0]};
        late_bad <= 1'b0; step <= count == 32'd0 ? DONE : CHECK;
      end
      CHECK: begin
        gap <= s - d; down <= copy && {2'd0, apart} < size; left <= size[31:0];
        if (d_end > top) step <= BAD;
        else if (copy && s_end > top) begin late_bad <= 1'b1; step <= BAD; end
        else step <= PLACE;
      end
      PLACE: begin if (down) begin d <= d_end[31:0]; s <= s_end[31:0]; end step <= CUT; end
      CUT: begin                 // the target piece and where its bytes come from
        p <= down ? d - {24'd0, take} : d; ps <= down ? s - {24'd0, take} : s;
        d <= down ? d - {24'd0, take} : d + {24'd0, take}; s <= down ? s - {24'd0, take} : s + {24'd0, take};
        p_last <= (down ? d[6:0] : d[6:0] + take[6:0]) - 7'd1;
        ps_last <= (down ? s : s + {24'd0, take}) - 32'd1;
        left <= left - {24'd0, take}; last <= left == {24'd0, take};
        step <= AIM;
      end
      AIM: begin r <= ps[31:2]; at <= p[6:2]; step <= copy ? READ : WRITE; end
      READ: if (ack) begin r <= r + 30'd1; if (r_end) step <= WRITE; end
      WRITE: if (ack) begin at <= at + 5'd1; if (more == 6'd0) step <= last ? DONE : CUT; end
      default: step <= START;
    endcase
  end
endmodule
