// The picture as a screen wants it: point after point, line after line, 60 times a second, 640 x 480. Around the visible points
// there is a border in which nothing is shown and two signals say "next line" and "next picture"; with it a line has 800 points and a
// picture 525 lines. That makes 25.2 million points in a second.
//
// This part runs with the clock of the screen, `pclk`; one point per tick with `go`. It holds two lines. While one of them is
// shown, the other is fetched: that is asked for by turning over `line_want`.
module wick_screen (
  input  wire        clk,        // clock of the computer, for writing the lines
  input  wire        line_write,
  input  wire [9:0]  line_at,
  input  wire [31:0] line_data,
  input  wire        pclk,
  input  wire        go,
  input  wire        lit,
  input  wire [3:0]  pointer,
  input  wire [10:0] pointer_x,
  input  wire [10:0] pointer_y,
  output reg         line_want,
  output reg  [8:0]  line_number,
  output reg         visible,    // this point is one of the 640 x 480
  output reg         hsync,      // both are 0 when they mean something
  output reg         vsync,
  output reg  [7:0]  red,
  output reg  [7:0]  green,
  output reg  [7:0]  blue
);
  (* no_rw_check *) reg [31:0] lines [0:1023];
  always @(posedge clk) if (line_write) lines[line_at] <= line_data;

  reg  [9:0]  x = 10'd0, y = 10'd0;
  wire        last_x = x == 10'd799, last_y = y == 10'd524;
  wire        inside = x < 10'd640 && y < 10'd480;

  // the pointer: 16 x 16 points of 2 bits (0 nothing, 1 dark, 2 light), one picture for each of the ten shapes. The point in it that points: `tip`
  reg  [31:0] shapes [0:255];
  initial $readmemh("pointers.hex", shapes);
  reg  [3:0]  shape, tip_x, tip_y;
  reg  [10:0] at_x, at_y;
  wire [10:0] dx = {1'b0, x} - at_x + {7'd0, tip_x}, dy = {1'b0, y} - at_y + {7'd0, tip_y};

  // Three steps, so that each has little to do: which word, the word, the point
  reg  [31:0] word, shape_row;
  reg         odd, in1, h1, v1, on1;
  reg  [3:0]  dx1;
  reg  [1:0]  ink;
  wire [15:0] point = odd ? word[31:16] : word[15:0];
  always @(posedge pclk) if (go) begin
    x <= last_x ? 10'd0 : x + 10'd1;
    if (last_x) y <= last_y ? 10'd0 : y + 10'd1;
    // a line is wanted while the one before it is shown
    if (x == 10'd0 && (y < 10'd479 || last_y)) begin line_want <= !line_want; line_number <= last_y ? 9'd0 : y[8:0] + 9'd1; end
    if (x == 10'd0 && y == 10'd500) begin                       // nobody sees it now: where will the pointer be?
      shape <= pointer; at_x <= pointer_x; at_y <= pointer_y;
      tip_x <= pointer == 4'd0 ? 4'd0 : pointer == 4'd2 ? 4'd5 : 4'd7; tip_y <= pointer == 4'd0 || pointer == 4'd2 ? 4'd0 : 4'd7;
    end
    // 1
    word <= lines[{y[0], x[9:1]}]; odd <= x[0]; in1 <= inside; h1 <= !(x >= 10'd656 && x < 10'd752); v1 <= !(y == 10'd490 || y == 10'd491);
    shape_row <= shapes[{shape, dy[3:0]}]; dx1 <= dx[3:0]; on1 <= dx[10:4] == 7'd0 && dy[10:4] == 7'd0 && shape != 4'd8;
    // 2
    visible <= in1; hsync <= h1; vsync <= v1;
    ink = on1 ? shape_row[{dx1, 1'b0} +: 2] : 2'd0;
    red   <= !in1 ? 8'd0 : ink == 2'd1 ? 8'h20 : ink == 2'd2 ? 8'hFF : !lit ? 8'h1A : {point[15:11], point[15:13]};
    green <= !in1 ? 8'd0 : ink == 2'd1 ? 8'h18 : ink == 2'd2 ? 8'hF8 : !lit ? 8'h14 : {point[10:5], point[10:9]};
    blue  <= !in1 ? 8'd0 : ink == 2'd1 ? 8'h30 : ink == 2'd2 ? 8'hEC : !lit ? 8'h28 : {point[4:0], point[4:2]};
  end
  initial begin line_want = 1'b0; end
endmodule
