// Ways into the computer that need no difficult plug: the serial line (on the ULX3S it is the USB socket through which the chip is loaded as well)
// and the buttons on the board. A real keyboard with a USB plug would need a part that speaks USB; that one is missing.

// ---- bytes over one wire: a 0, eight bits from the lowest up, a 1 ----
module wick_send #(parameter TICKS = 347) (input wire clk, input wire reset, input wire start, input wire [7:0] byte_out, output wire busy, output wire wire_out);
  reg [9:0] rest;
  reg [3:0] bits;
  reg [9:0] pace;
  assign busy = bits != 4'd0;
  assign wire_out = rest[0];
  always @(posedge clk) begin
    if (reset) begin bits <= 4'd0; rest <= 10'h3FF; end
    else if (!busy) begin if (start) begin rest <= {1'b1, byte_out, 1'b0}; bits <= 4'd10; pace <= TICKS - 1; end end
    else if (pace != 10'd0) pace <= pace - 10'd1;
    else begin rest <= {1'b1, rest[9:1]}; bits <= bits - 4'd1; pace <= TICKS - 1; end
  end
endmodule
module wick_receive #(parameter TICKS = 347) (input wire clk, input wire reset, input wire wire_in, output reg arrived, output reg [7:0] got);
  reg [2:0] w;                   // through two registers, because it comes whenever it likes
  reg [3:0] bits;
  reg [9:0] pace;
  always @(posedge clk) begin
    w <= {w[1:0], wire_in}; arrived <= 1'b0;
    if (reset) begin bits <= 4'd0; w <= 3'b111; end
    else if (bits == 4'd0) begin if (w[2] && !w[1]) begin bits <= 4'd10; pace <= TICKS / 2; end end       // it begins: look in the middle of every bit
    else if (pace != 10'd0) pace <= pace - 10'd1;
    else begin
      pace <= TICKS - 1; bits <= bits - 4'd1;
      if (bits == 4'd10) begin if (w[1]) bits <= 4'd0; end      // that was nothing
      else if (bits == 4'd1) arrived <= w[1];
      else got <= {w[1], got[7:1]};
    end
  end
endmodule

// ---- the console goes out, events come in ----
// An event is 15 bytes: E7, its type, three numbers of 4 bytes with the lowest first (spec/os.md, port 30), and the XOR of the 13 bytes between.
module wick_serial #(parameter MHZ = 40, parameter BAUD = 115200) (
  input  wire        clk,
  input  wire        reset,
  input  wire        text_new,
  input  wire [7:0]  text,
  output wire        wire_out,
  input  wire        wire_in,
  output reg         event_new,
  output reg  [3:0]  event_type,
  output reg  [31:0] event_a,
  output reg  [31:0] event_b,
  output reg  [31:0] event_c
);
  localparam TICKS = MHZ * 1000000 / BAUD;
  // letters wait here: the kernel writes faster than the wire is
  reg  [7:0]  waiting [0:1023];
  reg  [9:0]  head, tail;
  reg  [7:0]  letter;
  reg         ready;             // letter is waiting[head]
  wire        busy, go = ready && !busy;
  wick_send #(.TICKS(TICKS)) send (.clk(clk), .reset(reset), .start(go), .byte_out(letter), .busy(busy), .wire_out(wire_out));
  always @(posedge clk) begin
    letter <= waiting[head]; ready <= !reset && head != tail && !go;
    if (text_new) waiting[tail] <= text;
    if (reset) begin head <= 10'd0; tail <= 10'd0; end
    else begin if (text_new && tail + 10'd1 != head) tail <= tail + 10'd1; if (go) head <= head + 10'd1; end
  end

  wire        arrived;
  wire [7:0]  got;
  wick_receive #(.TICKS(TICKS)) receive (.clk(clk), .reset(reset), .wire_in(wire_in), .arrived(arrived), .got(got));
  reg  [3:0]  n;
  reg  [7:0]  sum;
  reg  [15:0] silence;           // a packet that breaks off is forgotten
  always @(posedge clk) begin
    event_new <= 1'b0;
    silence <= arrived ? 16'hFFFF : silence - {15'd0, silence != 16'd0};
    if (reset || (silence == 16'd0 && !arrived)) n <= 4'd0;
    else if (arrived) begin
      n <= n + 4'd1; sum <= sum ^ got;
      if (n == 4'd0) begin sum <= 8'd0; if (got != 8'hE7) n <= 4'd0; end
      else if (n == 4'd1) event_type <= got[3:0];
      else if (n <= 4'd13) {event_c, event_b, event_a} <= {got, event_c, event_b, event_a[31:8]};
      else begin n <= 4'd0; event_new <= sum == got; end
    end
  end
endmodule

// ---- six buttons as a mouse: four move the pointer, faster the longer they are held, two are its buttons ----
module wick_buttons #(parameter MHZ = 40) (
  input  wire        clk,
  input  wire        reset,
  input  wire [5:0]  button,     // left, right, up, down, first, second mouse button; 1: pressed
  output reg         event_new,
  output reg  [3:0]  event_type,
  output reg  [31:0] event_a,
  output reg  [31:0] event_b,
  output reg  [31:0] event_c
);
  reg  [18:0] pace;              // 125 times a second; between two looks a button has stopped trembling
  reg  [5:0]  b1, b2, old;
  reg  [10:0] x, y;
  reg  [5:0]  long;
  wire        look = pace == 19'd0;
  wire [10:0] by = long[5] ? 11'd6 : long[4] ? 11'd3 : 11'd1;
  wire        moves = b2[3:0] != 4'd0;
  wire [31:0] held = {29'd0, b2[5], 1'b0, b2[4]};
  always @(posedge clk) begin
    b1 <= button; if (look) b2 <= b1;
    pace <= reset || look ? MHZ * 8000 - 1 : pace - 19'd1;
    event_new <= 1'b0; event_a <= {21'd0, x}; event_b <= {21'd0, y};
    if (reset) begin x <= 11'd320; y <= 11'd240; old <= 6'd0; b2 <= 6'd0; long <= 6'd0; end
    else if (pace == 19'd3) begin
      long <= !moves ? 6'd0 : long == 6'd63 ? long : long + 6'd1;
      if (b2[0]) x <= x < by ? 11'd0 : x - by; else if (b2[1]) x <= x + by > 11'd639 ? 11'd639 : x + by;
      if (b2[2]) y <= y < by ? 11'd0 : y - by; else if (b2[3]) y <= y + by > 11'd479 ? 11'd479 : y + by;
    end
    else if (pace == 19'd1) begin                               // one event per look: first the buttons
      if (b2[4] != old[4]) begin event_new <= 1'b1; event_type <= b2[4] ? 4'd4 : 4'd5; event_c <= 32'd0; old[4] <= b2[4]; end
      else if (b2[5] != old[5]) begin event_new <= 1'b1; event_type <= b2[5] ? 4'd4 : 4'd5; event_c <= 32'd2; old[5] <= b2[5]; end
      else if (moves) begin event_new <= 1'b1; event_type <= 4'd3; event_c <= held; end
    end
  end
endmodule
