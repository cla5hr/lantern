// (a first, empty version)
module wick_float (input wire clk, input wire reset, input wire go, input wire taken, input wire [7:0] op, input wire [63:0] a, input wire [63:0] b, input wire [31:0] ia, input wire [31:0] ib,
  output wire done, output wire [63:0] y, output wire [31:0] iy);
  assign done = 1'b1; assign y = a; assign iy = 32'd0;
endmodule
module wick_widen (input wire [31:0] a, output wire [63:0] y);
  assign y = {32'd0, a};
endmodule
