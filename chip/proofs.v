// What has been proven about small parts, for all possible inputs and not only for some: node chip/build.js prove --tools FOLDER
// Each part here says the same thing a second time, as plainly as possible, and `ok` is 1 when both agree. A program (a "SAT solver") then
// looks for inputs that make `ok` 0. When it can show that there are none, that is a proof.

// The arithmetic unit against the operators of Verilog itself
module proof_alu (input wire [5:0] fn, input wire [31:0] a, input wire [31:0] b, input wire [31:0] d, output wire ok);
  wire [31:0] y;
  wire        eq, lt, ltu;
  wick_alu alu (.fn(fn), .a(a), .b(b), .d(d), .y(y), .eq(eq), .lt(lt), .ltu(ltu));
  wire signed [31:0] sa = a, sb = b;
  wire [63:0] twice = {a, a} << b[4:0];
  reg  [31:0] z;
  always @* case (fn)
    6'h01: z = a + b;
    6'h02: z = a - b;
    6'h0A: z = a & b;
    6'h0B: z = a | b;
    6'h0C: z = a ^ b;
    6'h0D: z = a << b[4:0];
    6'h0E: z = a >> b[4:0];
    6'h0F: z = sa >>> b[4:0];
    6'h10: z = twice[63:32];
    6'h11: z = a == b ? 32'd1 : 32'd0;
    6'h12: z = a != b ? 32'd1 : 32'd0;
    6'h13: z = sa < sb ? 32'd1 : 32'd0;
    6'h14: z = a < b ? 32'd1 : 32'd0;
    6'h15: z = sa <= sb ? 32'd1 : 32'd0;
    6'h16: z = a <= b ? 32'd1 : 32'd0;
    6'h17: z = sa < sb ? a : b;
    6'h18: z = sa > sb ? a : b;
    6'h1C: z = a[7] ? a | 32'hFFFF_FF00 : a & 32'hFF;
    6'h1D: z = a[15] ? a | 32'hFFFF_0000 : a & 32'hFFFF;
    6'h1E: z = a & 32'hFFFF;
    6'h1F: z = a == 32'd0 ? d : b;
    6'h2E: z = sa > sb ? 32'd1 : 32'd0;
    6'h2F: z = a > b ? 32'd1 : 32'd0;
    default: z = b;
  endcase
  assign ok = y == z && eq == (a == b) && lt == (sa < sb) && ltu == (a < b);
endmodule

// Counting bits against counting one by one
module proof_count (input wire [1:0] fn, input wire [31:0] a, output wire ok);
  wire [5:0] y;
  wick_count count (.fn(fn), .a(a), .y(y));
  reg [5:0] first, last;
  integer i;
  always @* begin
    first = 6'd32; last = 6'd32;
    for (i = 0; i < 32; i = i + 1) if (a[i]) first = 31 - i;
    for (i = 31; i >= 0; i = i - 1) if (a[i]) last = i;
  end
  assign ok = fn == 2'd0 || y == (fn == 2'd1 ? first : fn == 2'd2 ? last : $countones(a));
endmodule

// A float of 32 bits as one of 64: digits, exponent and sign stand for the same number
module proof_widen (input wire [31:0] a, output wire ok);
  wire [63:0] y;
  wick_widen widen (.a(a), .y(y));
  wire [22:0] d = a[22:0];
  wire [7:0]  e = a[30:23];
  // for the very small ones: the digits, moved so far to the left that the first 1 falls off, are those of the result; it is moved back here
  wire [5:0]  by = 11'd897 - y[62:52];
  wire [75:0] back = {23'd0, 1'b1, y[51:0]} >> by;
  assign ok = y[63] == a[31] && (e == 8'hFF ? y[62:0] == {11'h7FF, d, 29'd0} : e != 8'd0 ? y[62:0] == {{3'd0, e} + 11'd896, d, 29'd0} : d == 23'd0 ? y[62:0] == 63'd0 : by >= 6'd1 && by <= 6'd23 && back[51:29] == d && back[28:0] == 29'd0 && (y[51:0] & ((52'd1 << by) - 52'd1)) == 52'd0);
endmodule

// Who fetches instructions keeps to the rules of the way to the memory (rules.v). Shown by induction: if it was so up to now, it is so in the next tick.
module proof_fetch_bus (input wire clk, input wire reset, input wire [15:0] ram_pages, input wire [31:0] look, input wire live, input wire forget, input wire ack, input wire [31:0] rdata, output wire ok);
  wire        req;
  wire [31:2] addr;
  wire [2:0]  more;
  wick_fetch fetch (.clk(clk), .reset(reset), .ram_pages(ram_pages), .look(look), .live(live), .pc(), .word(), .ready(), .forget(forget), .busy(), .req(req), .addr(addr), .more(more), .ack(ack && req), .rdata(rdata));
  rules #(.W(3)) r (.clk(clk), .reset(reset), .req(req), .write(1'b0), .addr(addr), .more(more), .ack(ack && req), .ok(ok));
endmodule
// The code for the screen can be read back, whatever was sent before
module proof_tmds (input wire clk, input wire [7:0] c, input wire go, input wire [1:0] sign, output wire ok);
  wire [9:0] w;
  wick_tmds t (.pclk(clk), .go(go), .c(c), .sign(sign), .word(w));
  reg  [7:0] c1, c2;
  reg        g1, g2, some1 = 1'b0, some2 = 1'b0;
  always @(posedge clk) begin c1 <= c; c2 <= c1; g1 <= go; g2 <= g1; some1 <= 1'b1; some2 <= some1; end
  wire [7:0] d = w[7:0] ^ {8{w[9]}};
  assign ok = !some2 || !g2 || c2 == ({d[7:1] ^ d[6:0], d[0]} ^ {{7{!w[8]}}, 1'b0});
endmodule
