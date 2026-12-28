// The arithmetic of Wick for whole numbers.
//
// What a file like this says is not a list of steps, as a program is. It says which wires exist and what is between them; all of it
// happens at the same time, all the time. "assign x = a + b" is an adder: whenever a or b change, x follows a few billionths of a
// second later. Only "always @(posedge clk)" waits: what is in there takes over new values when the clock ticks, and holds them
// until the next tick.

// Everything that is done within one tick. `fn` is the number of the instruction in its form with three registers (spec/cpu.md);
// the forms with a number in the instruction use the same.
module wick_alu (
  input  wire [5:0]  fn,
  input  wire [31:0] a,          // R[b] of the instruction
  input  wire [31:0] b,          // R[c], or the number
  input  wire [31:0] d,          // R[d], only for sel
  output reg  [31:0] y,
  output wire        eq,         // comparisons of a and b, also used by the branches
  output wire        lt,
  output wire        ltu
);
  localparam ADD = 6'h01, SUB = 6'h02, AND = 6'h0A, OR = 6'h0B, XOR = 6'h0C, SHL = 6'h0D, SHR = 6'h0E, SAR = 6'h0F, ROTL = 6'h10,
             SEQ = 6'h11, SNE = 6'h12, SLT = 6'h13, SLTU = 6'h14, SLE = 6'h15, SLEU = 6'h16, MIN = 6'h17, MAX = 6'h18,
             SXB = 6'h1C, SXH = 6'h1D, ZXH = 6'h1E, SEL = 6'h1F, PASS = 6'h2C, SGT = 6'h2E, SGTU = 6'h2F;

  // One subtraction answers all questions about larger and smaller. The 33rd bit is what had to be borrowed.
  wire [32:0] diff = {1'b0, a} - {1'b0, b};
  assign ltu = diff[32];
  assign lt  = a[31] != b[31] ? a[31] : diff[32];
  assign eq  = a == b;

  // One shifter for all four kinds. It takes 32 neighbouring bits out of 63; what lies above and below differs.
  // Left by n is the same as right by 32 - n, and 31 - n is n with all bits turned over.
  wire       left  = fn == SHL || fn == ROTL;
  wire [4:0] n     = left ? ~b[4:0] : b[4:0];
  wire [62:0] row  = fn == SHL  ? {a, 31'd0} :
                     fn == ROTL ? {a, a[31:1]} :
                     fn == SAR  ? {{31{a[31]}}, a} : {31'd0, a};
  wire [46:0] row1 = n[4] ? row[62:16] : row[46:0];
  wire [38:0] row2 = n[3] ? row1[46:8] : row1[38:0];
  wire [34:0] row3 = n[2] ? row2[38:4] : row2[34:0];
  wire [32:0] row4 = n[1] ? row3[34:2] : row3[32:0];
  wire [31:0] moved = n[0] ? row4[32:1] : row4[31:0];

  always @* begin
    case (fn)
      ADD:     y = a + b;
      SUB:     y = diff[31:0];
      AND:     y = a & b;
      OR:      y = a | b;
      XOR:     y = a ^ b;
      SHL, SHR, SAR, ROTL: y = moved;
      SEQ:     y = {31'd0, eq};
      SNE:     y = {31'd0, !eq};
      SLT:     y = {31'd0, lt};
      SLTU:    y = {31'd0, ltu};
      SLE:     y = {31'd0, lt || eq};
      SLEU:    y = {31'd0, ltu || eq};
      SGT:     y = {31'd0, !(lt || eq)};
      SGTU:    y = {31'd0, !(ltu || eq)};
      MIN:     y = lt ? a : b;
      MAX:     y = lt ? b : a;
      SXB:     y = {{24{a[7]}}, a[7:0]};
      SXH:     y = {{16{a[15]}}, a[15:0]};
      ZXH:     y = {16'd0, a[15:0]};
      SEL:     y = a != 32'd0 ? b : d;
      default: y = b;            // PASS: lis, li
    endcase
  end
endmodule

// Counting bits: clz (19), ctz (1A), popc (1B). Rare and slow, so it gets a tick of its own.
module wick_count (
  input  wire [1:0]  fn,         // the last two bits of the instruction: 1 clz, 2 ctz, 3 popc
  input  wire [31:0] a,
  output wire [5:0]  y
);
  integer i;
  reg [31:0] r;                  // ctz is clz of the word read backwards
  reg [5:0] ones;
  always @* begin
    for (i = 0; i < 32; i = i + 1) r[i] = fn[0] ? a[i] : a[31 - i];
    ones = 6'd0;
    for (i = 0; i < 32; i = i + 1) ones = ones + {5'd0, a[i]};
  end
  // Is the upper half empty? Then add 16 and look at the lower half, and so on.
  wire e16 = r[31:16] == 16'd0;
  wire [15:0] r16 = e16 ? r[15:0] : r[31:16];
  wire e8 = r16[15:8] == 8'd0;
  wire [7:0] r8 = e8 ? r16[7:0] : r16[15:8];
  wire e4 = r8[7:4] == 4'd0;
  wire [3:0] r4 = e4 ? r8[3:0] : r8[7:4];
  wire e2 = r4[3:2] == 2'd0;
  wire [1:0] r2 = e2 ? r4[1:0] : r4[3:2];
  wire none = a == 32'd0;
  assign y = fn == 2'd3 ? ones : none ? 6'd32 : {1'b0, e16, e8, e4, e2, !r2[1]};
endmodule

// 32 x 32 bits. The chip has ready-made multipliers for 18 x 18 bits; four of them make a large one, as at school with two digits.
// The first tick does the four products, the second adds them up.
module wick_mul (
  input  wire        clk,
  input  wire        go,         // take new numbers
  input  wire        is_signed,
  input  wire        want_high,
  input  wire [31:0] a,
  input  wire [31:0] b,
  output wire [31:0] y           // in the tick after go
);
  // the upper digits carry the sign, the lower ones never have one
  wire signed [16:0] ah = {is_signed && a[31], a[31:16]}, bh = {is_signed && b[31], b[31:16]};
  wire signed [16:0] al = {1'b0, a[15:0]}, bl = {1'b0, b[15:0]};
  reg signed [33:0] hh, hl, lh, ll;
  reg high;
  always @(posedge clk) if (go) begin
    hh <= ah * bh; hl <= ah * bl; lh <= al * bh; ll <= al * bl; high <= want_high;
  end
  wire signed [34:0] mid = hl + lh;
  wire signed [63:0] all = {hh[31:0], ll[31:0]} + {{13{mid[34]}}, mid, 16'd0};
  assign y = high ? all[63:32] : all[31:0];
endmodule

// Division, two bits of the result per tick, as on paper: does the divisor fit into what is left?
module wick_div (
  input  wire        clk,
  input  wire        reset,
  input  wire        go,         // held until the result was taken
  input  wire        taken,
  input  wire        is_signed,
  input  wire        want_rest,
  input  wire [31:0] a,
  input  wire [31:0] b,          // not 0
  output wire        done,
  output wire [31:0] y
);
  reg [1:0]  step;               // 0 idle, 1 working, 2 finished
  reg [4:0]  left;
  reg [31:0] low;                // what is still to be brought down; the result comes in from behind
  reg [31:0] rest, by;
  reg        neg_y;
  // twice: bring down a bit, try to subtract
  wire [32:0] r1 = {rest, low[31]},  t1 = r1 - {1'b0, by};
  wire [31:0] s1 = t1[32] ? r1[31:0] : t1[31:0];
  wire [32:0] r2 = {s1, low[30]},    t2 = r2 - {1'b0, by};
  wire [31:0] s2 = t2[32] ? r2[31:0] : t2[31:0];
  always @(posedge clk) begin
    case (step)
      2'd0: begin                // even if nobody asks: then it is simply done again in the next tick
        low  <= is_signed && a[31] ? -a : a;
        by   <= is_signed && b[31] ? -b : b;
        rest <= 32'd0; left <= 5'd15; step <= 2'd1;
        neg_y <= is_signed && (want_rest ? a[31] : a[31] != b[31]);
      end
      2'd1: begin
        rest <= s2; low <= {low[29:0], !t1[32], !t2[32]};
        left <= left - 5'd1; if (left == 5'd0) step <= 2'd2;
      end
      default: ;
    endcase
    if (reset || !go || taken) step <= 2'd0;
  end
  wire [31:0] raw = want_rest ? rest : low;
  assign y = neg_y ? -raw : raw;
  assign done = step == 2'd2;
endmodule
