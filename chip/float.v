// Numbers with a point: 64 bits, as IEEE 754 says it and as JavaScript has them. One bit for the sign, eleven for the exponent, 52 for the
// digits; the number is 1.digits times 2 to the power of (exponent - 1023). An exponent of 0 means a very small number that begins
// with 0. instead of 1. ; one of 2047 is infinity or, with digits, "not a number".
//
// Every result has to be the exact one, rounded to the nearest number there is; if two are equally near, to the one that ends with an
// even digit. So a few more bits are kept than are needed, and one bit, `rest`, that says whether anything at all was cut off.
//
// The simple things are ready at once. The others take a few steps, all with the same tools: one shifter to the right, one to the left that finds
// the first 1, one adder. While it works, the values are kept so: m is a number between 0 and 2 with 63 digits after the point,
// and the value is m times 2 to the power of (ex - 1023).
module wick_float (
  input  wire        clk,
  input  wire        reset,
  input  wire        go,         // held until the result was taken
  input  wire        taken,
  input  wire [7:0]  op,         // the instruction; 3B and 47 (fsw, fswx) want a float of 32 bits in y
  input  wire [63:0] a,
  input  wire [63:0] b,
  input  wire [31:0] ia,         // whole numbers: R[b] and R[c]
  input  wire [31:0] ib,
  output wire        done,
  output reg  [63:0] y,
  output reg  [31:0] iy
);
  localparam NAN = 64'h7FF8_0000_0000_0000;
  localparam OPEN = 4'd0, ALIGN = 4'd1, SUM = 4'd2, NORM = 4'd3, ROUND = 4'd4, TINY = 4'd5, EASY = 4'd6, WHOLE = 4'd7, EVEN = 4'd8,
             PARTS = 4'd9, ROWS = 4'd10, TOTAL = 4'd11, DIGITS = 4'd12;
  wire is_add = op == 8'h60 || op == 8'h61, is_mul = op == 8'h62, is_div = op == 8'h63, is_sqrt = op == 8'h66;
  wire is_single = op == 8'h6E || op == 8'h3B || op == 8'h47;
  wire is_near = op == 8'h69 || op == 8'h6A || op == 8'h6B || op == 8'h6C;           // ffloor fceil ftrunc frint
  wire is_from = op == 8'h73 || op == 8'h74;                                         // whole number -> float
  wire is_to = op == 8'h75 || op == 8'h76 || op == 8'h77;                            // float -> whole number
  wire slow = is_add || is_mul || is_div || is_sqrt || is_single || is_near || is_from || is_to;

  // ---- taking the numbers apart ----
  wire        sa = a[63], sb = b[63] ^ (op == 8'h61);           // a - b is a + (-b)
  wire        a_low = a[62:52] == 11'd0, b_low = b[62:52] == 11'd0, a_top = a[62:52] == 11'h7FF, b_top = b[62:52] == 11'h7FF;
  wire        a_none = a[51:0] == 52'd0, b_none = b[51:0] == 52'd0;
  wire        a_zero = a_low && a_none, b_zero = b_low && b_none, a_inf = a_top && a_none, b_inf = b_top && b_none, a_nan = a_top && !a_none, b_nan = b_top && !b_none;
  wire [63:0] a_m = {!a_low, a[51:0], 11'd0}, b_m = {!b_low, b[51:0], 11'd0};
  wire signed [12:0] a_e = {2'd0, a[62:53], a[52] || a_low}, b_e = {2'd0, b[62:53], b[52] || b_low};
  wire        a_less = a[62:0] < b[62:0];                       // by size, without the signs

  // ---- what is ready at once ----
  wire none = a_nan || b_nan;
  wire below = a[63] != b[63] ? a[63] : a[63] ? !a_less && a[62:0] != b[62:0] : a_less;   // -0 counts as less than 0 here
  wire equal = a == b || (a_zero && b_zero);
  // ---- what follows from infinities, zeros and things that are no numbers ----
  reg  easy;
  reg  [63:0] easy_y;
  always @* begin
    easy = 1'b1; easy_y = NAN;
    if (is_add) begin
      if (none || (a_inf && b_inf && sa != sb)) easy_y = NAN;
      else if (a_inf) easy_y = a; else if (b_inf) easy_y = {sb, b[62:0]};
      else if (a_zero && b_zero) easy_y = {sa && sb, 63'd0};
      else easy = 1'b0;
    end else if (is_mul) begin
      if (none || (a_inf && b_zero) || (b_inf && a_zero)) easy_y = NAN;
      else if (a_inf || b_inf) easy_y = {sa ^ sb, 11'h7FF, 52'd0}; else if (a_zero || b_zero) easy_y = {sa ^ sb, 63'd0};
      else easy = 1'b0;
    end else if (is_div) begin
      if (none || (a_inf && b_inf) || (a_zero && b_zero)) easy_y = NAN;
      else if (a_inf || b_zero) easy_y = {sa ^ sb, 11'h7FF, 52'd0}; else if (a_zero || b_inf) easy_y = {sa ^ sb, 63'd0};
      else easy = 1'b0;
    end else if (is_sqrt) begin
      if (a_nan || (sa && !a_zero)) easy_y = NAN; else if (a_zero || a_inf) easy_y = a; else easy = 1'b0;
    end else if (is_single) begin                               // the 32 bits lie at the lower end
      if (a_nan) easy_y = {32'd0, 32'h7FC0_0000}; else if (a_inf) easy_y = {32'd0, sa, 8'hFF, 23'd0}; else if (a_low) easy_y = {32'd0, sa, 31'd0}; else easy = 1'b0;
    end else if (is_near) begin
      if (a_nan) easy_y = NAN; else if (a_inf || a_zero || a[62:52] >= 11'd1075) easy_y = a; else easy = 1'b0;     // from 2^52 on all are whole
    end else if (is_from) begin
      easy_y = 64'd0; easy = ia == 32'd0;
    end else easy = 1'b0;
  end

  // ---- the state ----
  reg  [3:0]  step = OPEN;
  reg         s, minus, rest, half;
  reg  signed [12:0] ex, ey;
  reg  [63:0] m, n;
  reg  [63:0] kept;

  // the shifter to the right: 64 bits, then the first bit behind them, then "was there anything else"
  // How far is known one step before: `far` belongs to OPEN and to ROUND
  wire signed [12:0] far = step == ROUND ? (is_single ? 13'sd897 : 13'sd1) - ex : is_add ? (a_less ? b_e - a_e : a_e - b_e) : (is_to && a_e >= 13'sd1087 ? 13'sd1107 : 13'sd1086) - a_e;
  reg  [6:0]  by;
  wire [63:0] in = is_add && step == ALIGN ? n : is_to && ex >= 13'sd1087 ? {m[42:11], 32'd0} : m;
  wire [65:0] r6 = by[6] ? {64'd0, in[63], in[62:0] != 63'd0} : {in, 2'd0};
  wire [65:0] r5 = by[5] ? {32'd0, r6[65:33], r6[32:0] != 33'd0} : r6;
  wire [65:0] r4 = by[4] ? {16'd0, r5[65:17], r5[16:0] != 17'd0} : r5;
  wire [65:0] r3 = by[3] ? {8'd0, r4[65:9], r4[8:0] != 9'd0} : r4;
  wire [65:0] r2 = by[2] ? {4'd0, r3[65:5], r3[4:0] != 5'd0} : r3;
  wire [65:0] r1 = by[1] ? {2'd0, r2[65:3], r2[2:0] != 3'd0} : r2;
  wire [65:0] right = by[0] ? {1'd0, r1[65:2], r1[1:0] != 2'd0} : r1;

  // the shifter to the left, until a 1 comes first
  wire        z5 = m[63:32] == 32'd0;
  wire [63:0] l5 = z5 ? {m[31:0], 32'd0} : m;
  wire        z4 = l5[63:48] == 16'd0;
  wire [63:0] l4 = z4 ? {l5[47:0], 16'd0} : l5;
  wire        z3 = l4[63:56] == 8'd0;
  wire [63:0] l3 = z3 ? {l4[55:0], 8'd0} : l4;
  wire        z2 = l3[63:60] == 4'd0;
  wire [63:0] l2 = z2 ? {l3[59:0], 4'd0} : l3;
  wire        z1 = l2[63:62] == 2'd0;
  wire [63:0] l1 = z1 ? {l2[61:0], 2'd0} : l2;
  wire        z0 = !l1[63];
  wire [63:0] left = z0 ? {l1[62:0], 1'd0} : l1;
  wire signed [12:0] ex_left = ex - {7'd0, z5, z4, z3, z2, z1, z0};

  // the adder. When something was cut off from the number that is taken away, one less remains, and a rest
  wire        up = (op == 8'h69 && s && (half || rest)) || (op == 8'h6A && !s && (half || rest)) || (op == 8'h6C && half && (rest || m[0]));
  wire [64:0] sum = {1'b0, m} + {1'b0, is_near ? 64'd0 : minus ? ~n : n} + {64'd0, is_near ? up : minus && !rest};

  // rounding and putting together. Adding 1 to the whole pattern does the right thing even if all digits are 1: the exponent grows
  wire        cut_d = m[10] && (m[11] || m[9:0] != 10'd0 || rest), cut_s = m[39] && (m[40] || m[38:0] != 39'd0 || rest);
  wire signed [12:0] es = ex - 13'sd896;
  wire [62:0] packed_d = {m[63] ? ex[10:0] : 11'd0, m[62:11]} + {62'd0, cut_d};
  wire [30:0] packed_s = {m[63] ? es[7:0] : 8'd0, m[62:40]} + {30'd0, cut_s};
  wire        too_large = m[63] && (is_single ? es >= 13'sd255 : ex >= 13'sd2047);
  wire        too_small = m[63] && (is_single ? es < 13'sd1 : ex < 13'sd1);
  wire [31:0] single = step == EASY ? kept[31:0] : {s, too_large ? {8'hFF, 23'd0} : packed_s};
  wire [63:0] expanded;
  wick_widen widen (.a(single), .y(expanded));

  // ---- multiplying: 53 x 53 bits, as nine products of 18 x 18 ----
  reg  [35:0] p00, p01, p02, p10, p11, p12, p20, p21, p22;
  reg  [71:0] row0, row1, row2;
  wire [17:0] a0 = m[28:11], a1 = m[46:29], a2 = {1'b0, m[63:47]}, b0 = n[28:11], b1 = n[46:29], b2 = {1'b0, n[63:47]};
  wire [107:0] product = {36'd0, row0} + {18'd0, row1, 18'd0} + {row2, 36'd0};

  // ---- dividing and roots: two binary digits per tick ----
  // Both ask again and again: may the next digit be 1? For a / b: does b still fit into what is left? For the root q of a: is
  // (q + digit)^2 not more than a? With `over`, what is left, always kept twice as large as needed, both are one subtraction.
  reg  [58:0] over;                                             // 3 bits before the point, 56 after it
  reg  [55:0] q, digit;                                         // 1 bit before, 55 after
  reg  [4:0]  turns;
  wire [58:0] d1 = is_sqrt ? {1'b0, q, 2'd0} | {2'd0, digit, 1'b0} : {2'd0, n[63:7]};
  wire [59:0] o1 = {over, 1'b0} - {1'b0, d1};
  wire [58:0] over1 = o1[59] ? {over[57:0], 1'b0} : o1[58:0];
  wire [55:0] q1 = o1[59] ? q : q | digit;
  wire [58:0] d2 = is_sqrt ? {1'b0, q1, 2'd0} | {3'd0, digit[55:1], 1'b0} : {2'd0, n[63:7]};
  wire [59:0] o2 = {over1, 1'b0} - {1'b0, d2};
  wire [58:0] over2 = o2[59] ? {over1[57:0], 1'b0} : o2[58:0];
  wire [55:0] q2 = o2[59] ? q1 : q1 | {1'b0, digit[55:1]};

  always @(posedge clk) begin
    p00 <= a0 * b0; p01 <= a0 * b1; p02 <= a0 * b2; p10 <= a1 * b0; p11 <= a1 * b1; p12 <= a1 * b2; p20 <= a2 * b0; p21 <= a2 * b1; p22 <= a2 * b2;
    row0 <= {p02, p00} + {18'd0, p01, 18'd0}; row1 <= {p12, p10} + {18'd0, p11, 18'd0}; row2 <= {p22, p20} + {18'd0, p21, 18'd0};
    by <= far[12:7] != 6'd0 ? 7'd127 : far[6:0];
    case (step)
      OPEN: begin                // even if nobody asks
        kept <= easy_y; rest <= 1'b0; half <= 1'b0;
        s <= is_from ? op == 8'h73 && ia[31] : is_add ? (a_less ? sb : sa) : is_mul || is_div ? sa ^ sb : sa;
        minus <= sa != sb;
        if (is_add && a_less) begin m <= b_m; ex <= b_e; n <= a_m; ey <= a_e; end      // the larger one goes to m
        else if (is_from) begin m <= {op == 8'h73 && ia[31] ? -ia : ia, 32'd0}; ex <= 13'sd1054; end
        else begin m <= a_m; ex <= a_e; n <= b_m; ey <= b_e; end
        q <= 56'd0; digit <= {1'b1, 55'd0}; turns <= 5'd27;
        step <= easy ? EASY : is_add || is_near || is_to ? ALIGN : is_from ? NORM : is_single ? ROUND : (a_low || (b_low && !is_sqrt)) ? EVEN : is_mul ? PARTS : TOTAL;
        half <= a_low || b_low;                                 // EVEN: once more
      end
      // very small numbers get their 1 to the front, first a, then b
      EVEN: begin m <= n; ex <= ey; n <= left; ey <= ex_left; half <= 1'b0; if (!half) step <= is_mul ? PARTS : TOTAL; end
      ALIGN: begin
        if (is_add) begin n <= right[65:2]; rest <= right[1:0] != 2'd0; end else begin m <= right[65:2]; half <= right[1]; rest <= right[0]; ex <= 13'sd1086; end
        step <= is_to ? WHOLE : SUM;
      end
      SUM: begin
        if (sum[64] && !(is_add && minus)) begin m <= sum[64:1]; rest <= rest || sum[0]; ex <= ex + 13'sd1; end else m <= sum[63:0];
        if (is_near) begin rest <= 1'b0; half <= 1'b0; end
        step <= is_add && !minus ? ROUND : NORM;
      end
      NORM: begin m <= left; ex <= ex_left; step <= ROUND; if (is_add && m == 64'd0) s <= 1'b0; end      // x - x is 0, not -0
      ROUND: if (too_small) step <= TINY;                       // else it is done
      TINY: begin m <= right[65:2]; rest <= rest || right[1:0] != 2'd0; step <= ROUND; end
      PARTS: begin ex <= ex + ey - 13'sd1023; step <= ROWS; end
      ROWS: step <= TOTAL;
      TOTAL: if (is_mul) begin
        if (product[105]) begin m <= product[105:42]; rest <= product[41:0] != 42'd0; ex <= ex + 13'sd1; end else begin m <= product[104:41]; rest <= product[40:0] != 41'd0; end
        step <= ROUND;
      end else begin
        ex <= is_div ? ex - ey + 13'sd1023 : (ex + 13'sd1023) >>> 1;
        over <= is_sqrt && !ex[0] ? {2'd0, m[63:7]} : {3'd0, m[63:8]};
        step <= DIGITS;
      end
      DIGITS: begin
        over <= over2; q <= q2; digit <= digit >> 2; turns <= turns - 5'd1;
        if (turns == 5'd0) begin m <= {q2, 8'd0}; rest <= over2 != 59'd0; step <= NORM; end
      end
      default: ;                                                // EASY and WHOLE are done
    endcase
    if (reset || !go || taken || (step == OPEN && !slow)) step <= OPEN;
  end
  assign done = !slow || step == EASY || step == WHOLE || (step == ROUND && !too_small);

  always @* begin
    case (op)
      8'h64: y = none ? NAN : below ? a : b;                    // fmin
      8'h65: y = none ? NAN : below ? b : a;                    // fmax
      8'h67: y = {!a[63], a[62:0]};
      8'h68: y = {1'b0, a[62:0]};
      8'h6D: y = a;
      8'h7A: y = {ib, ia};
      8'h6E: y = expanded;                                      // fsgl: to 32 bits and back
      8'h3B, 8'h47: y = {32'd0, single};
      default: y = step == EASY ? kept : {s, too_large ? {11'h7FF, 52'd0} : packed_d};
    endcase
    case (op)
      8'h70: iy = {31'd0, !none && equal};
      8'h71: iy = {31'd0, !none && below && !equal};
      8'h72: iy = {31'd0, !none && (below || equal)};
      8'h78: iy = a[31:0];
      8'h79: iy = a[63:32];
      8'h75: iy = a_nan ? 32'd0 : a_e >= 13'sd1054 ? {sa, {31{!sa}}} : sa ? -m[31:0] : m[31:0];         // from 2^31 on: the last there is
      8'h76: iy = a_nan || sa ? 32'd0 : a_e >= 13'sd1055 ? 32'hFFFF_FFFF : m[31:0];
      default: iy = a_e >= 13'sd1107 ? 32'd0 : sa ? -m[31:0] : m[31:0];                                 // 77: what is left of it in 32 bits
    endcase
  end
endmodule

// A float of 32 bits (8 for the exponent, 23 for the digits) as one of 64. Always exact.
module wick_widen (input wire [31:0] a, output wire [63:0] y);
  wire low = a[30:23] == 8'd0, top = a[30:23] == 8'hFF;
  // the very small ones begin with 0. here, but not in the larger form: move the first 1 to the front
  wire [22:0] d = a[22:0];
  wire        z4 = d[22:7] == 16'd0;
  wire [22:0] d4 = z4 ? {d[6:0], 16'd0} : d;
  wire        z3 = d4[22:15] == 8'd0;
  wire [22:0] d3 = z3 ? {d4[14:0], 8'd0} : d4;
  wire        z2 = d3[22:19] == 4'd0;
  wire [22:0] d2 = z2 ? {d3[18:0], 4'd0} : d3;
  wire        z1 = d2[22:21] == 2'd0;
  wire [22:0] d1 = z1 ? {d2[20:0], 2'd0} : d2;
  wire        z0 = !d1[22];
  wire [21:0] digits = z0 ? {d1[20:0], 1'b0} : d1[21:0];
  wire [10:0] small_e = 11'd896 - {6'd0, z4, z3, z2, z1, z0};
  assign y = low && d == 23'd0 ? {a[31], 63'd0} :
             low ? {a[31], small_e, digits, 30'd0} :
             top ? {a[31], 11'h7FF, d, 29'd0} : {a[31], {3'd0, a[30:23]} + 11'd896, d, 29'd0};
endmodule
