// The picture for a screen with an HDMI or DVI socket: three wires for the colours and one for the clock (each with a twin that carries the opposite).
//
// Every 8 bits of a colour are sent as 10, one after the other. The code (its name is TMDS) does two things: as few changes from 0 to 1 and back as possible,
// and on the whole as many ones as zeros. The first: a bit is sent as "the same as the one before or not", either with XOR or with XNOR, whichever gives
// fewer changes; the ninth bit says which. The second: all eight are turned over if that makes up for what was sent so far; the tenth bit says so.
// In the border of the picture four special words are sent instead. The wires for blue tell with them where lines and pictures end.
module wick_tmds (
  input  wire       pclk,
  input  wire       go,          // 1: a colour; 0: one of the special words
  input  wire [7:0] c,
  input  wire [1:0] sign,
  output reg  [9:0] word         // bit 0 goes first
);
  function [3:0] ones(input [7:0] v); ones = {3'd0, v[0]} + {3'd0, v[1]} + {3'd0, v[2]} + {3'd0, v[3]} + {3'd0, v[4]} + {3'd0, v[5]} + {3'd0, v[6]} + {3'd0, v[7]}; endfunction
  wire [3:0] n = ones(c);
  wire       same = n > 4'd4 || (n == 4'd4 && !c[0]);
  // "bit k is the parity of the bits 0 to k", with XNOR every second one is turned over
  wire [7:0] chain = {^c[7:0], ^c[6:0], ^c[5:0], ^c[4:0], ^c[3:0], ^c[2:0], ^c[1:0], c[0]};
  reg  [8:0] m;                  // after the first step
  reg        go1;
  reg  [1:0] sign1;
  wire [3:0] k = ones(m[7:0]);
  wire signed [5:0] more = $signed({1'b0, k, 1'b0}) - 6'sd8;    // ones minus zeros among the eight
  reg  signed [5:0] sum = 6'sd0; // the same of all that was sent since the border
  wire       level = sum == 6'sd0 || more == 6'sd0;
  wire       turn = level ? !m[8] : (sum > 6'sd0) == (more > 6'sd0);
  always @(posedge pclk) begin
    m <= {!same, chain ^ {8{same}} & 8'hAA}; go1 <= go; sign1 <= sign;
    if (!go1) begin
      sum <= 6'sd0; word <= sign1 == 2'd0 ? 10'b1101010100 : sign1 == 2'd1 ? 10'b0010101011 : sign1 == 2'd2 ? 10'b0101010100 : 10'b1010101011;
    end else begin
      word <= {turn, m[8], m[7:0] ^ {8{turn}}};
      sum <= level ? (turn ? sum - more : sum + more) : turn ? sum - more + (m[8] ? 6'sd2 : 6'sd0) : sum + more - (m[8] ? 6'sd0 : 6'sd2);
    end
  end
endmodule

// 10 bits per point, two of them in every tick of `fast`, which is five times as quick as pclk and in step with it.
// The two bits belong to the first and the second half of the tick; the output cells of the chip (ulx3s.v) send them.
module wick_dvi (
  input  wire       pclk,
  input  wire       fast,
  input  wire       visible,
  input  wire       hsync,
  input  wire       vsync,
  input  wire [7:0] red,
  input  wire [7:0] green,
  input  wire [7:0] blue,
  output wire [7:0] pair         // clock, red, green, blue: two bits each, the lower one first
);
  wire [9:0] r, g, b;
  wick_tmds tr (.pclk(pclk), .go(visible), .c(red), .sign(2'd0), .word(r));
  wick_tmds tg (.pclk(pclk), .go(visible), .c(green), .sign(2'd0), .word(g));
  wick_tmds tb (.pclk(pclk), .go(visible), .c(blue), .sign({vsync, hsync}), .word(b));
  reg        beat = 1'b0;        // turns over with every point, so that `fast` can see where one begins
  always @(posedge pclk) beat <= !beat;
  reg  [2:0] seen = 3'd0;
  reg  [9:0] sr, sg, sb, sc;
  always @(posedge fast) begin
    seen <= {seen[1:0], beat};
    if (seen[2] != seen[1]) begin sr <= r; sg <= g; sb <= b; sc <= 10'b0000011111; end          // in the middle of a point, when the words are quiet
    else begin sr <= sr >> 2; sg <= sg >> 2; sb <= sb >> 2; sc <= sc >> 2; end
  end
  assign pair = {sc[1:0], sr[1:0], sg[1:0], sb[1:0]};
endmodule
