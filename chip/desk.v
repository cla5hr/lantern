// Only for simulation: the whole computer on a desk. A memory, a card and a screen at the ends of the wires of system.v, and a program
// outside (boot.js) that puts sectors into the card, presses keys and looks at the screen.
module desk #(parameter MHZ = 40) (
  input  wire        clk,
  input  wire        reset,
  input  wire [7:0]  slow,       // ticks before the memory begins to answer
  input  wire        screen_on,
  input  wire        hurry,
  input  wire [31:0] unix, input wire [31:0] zone,
  output reg         card_wish,  // the program outside has to read or write the sector `card_number`; then it answers with card_ok
  output wire        card_write,
  output wire [31:0] card_number,
  input  wire        card_ok,
  input  wire        event_new, input wire [3:0] event_type, input wire [31:0] event_a, input wire [31:0] event_b, input wire [31:0] event_c,
  output wire        text_new, output wire [7:0] text,
  output wire        off, output wire [31:0] test_status, output wire halted, output wire [127:0] halt_why, output wire asleep,
  output wire        lit,
  output reg  [31:0] pictures,   // how many were shown
  output reg  [31:0] wrong,      // and how many had not exactly 640 x 480 points
  output reg  [31:0] finished,   // instructions
  output reg  [31:0] mem_ticks,  // ticks in which the memory was busy
  input  wire        writing, input wire rewind, output reg [12:0] entries,     // the diary, as in bench.v
  output wire        stop
);
  localparam WORDS = 8388608;    // 32 MB
  wire        req, write, ack, line_want, line_write, card_go, seen, seen_trap, seen_irq, seen_int, seen_float;
  wire [31:2] addr;
  wire [5:0]  more;
  wire [31:0] wdata, rdata, line_data, card_wdata, seen_pc, seen_y;
  wire [3:0]  wstrb, pointer;
  wire [8:0]  line_number;
  wire [9:0]  line_at;
  wire [10:0] pointer_x, pointer_y;
  reg         card_done, card_in;
  reg  [31:0] card_rdata;
  reg  [6:0]  card_at;
  wire [127:0] seen_why;
  wire [4:0]  seen_reg;
  wire [63:0] seen_fy;
  lantern box (.clk(clk), .reset(reset), .req(req), .write(write), .addr(addr), .more(more), .wdata(wdata), .wstrb(wstrb), .ack(ack), .rdata(rdata),
    .line_want(line_want), .line_number(line_number), .line_write(line_write), .line_at(line_at), .line_data(line_data), .lit(lit), .pointer(pointer), .pointer_x(pointer_x), .pointer_y(pointer_y),
    .card_go(card_go), .card_write(card_write), .card_sector(card_number), .card_done(card_done), .card_error(1'b0), .card_in(card_in), .card_rdata(card_rdata), .card_wdata(card_wdata), .card_out_at(card_at),
    .event_new(event_new), .event_type(event_type), .event_a(event_a), .event_b(event_b), .event_c(event_c), .text_new(text_new), .text(text), .off(off), .test_status(test_status),
    .unix(unix), .zone(zone), .hurry(hurry), .halted(halted), .halt_why(halt_why), .asleep(asleep),
    .seen(seen), .seen_trap(seen_trap), .seen_irq(seen_irq), .seen_pc(seen_pc), .seen_why(seen_why), .seen_int(seen_int), .seen_float(seen_float), .seen_reg(seen_reg), .seen_y(seen_y), .seen_fy(seen_fy));

  // ---- memory ----
  reg [31:0] ram [0:WORDS-1];
  reg        busy = 1'b0;
  reg [7:0]  wait_for;
  assign rdata = ram[addr[24:2]];
  assign ack = busy && wait_for == 8'd0;
  always @(posedge clk) begin
    if (reset) busy <= 1'b0;
    else if (!busy) begin busy <= req; wait_for <= slow; end
    else if (wait_for != 8'd0) wait_for <= wait_for - 8'd1;
    else if (more == 6'd0) busy <= 1'b0;
    if (reset) mem_ticks <= 32'd0; else if (busy || req) mem_ticks <= mem_ticks + 32'd1;
    if (ack && write) begin
      if (wstrb[0]) ram[addr[24:2]][7:0]   <= wdata[7:0];
      if (wstrb[1]) ram[addr[24:2]][15:8]  <= wdata[15:8];
      if (wstrb[2]) ram[addr[24:2]][23:16] <= wdata[23:16];
      if (wstrb[3]) ram[addr[24:2]][31:24] <= wdata[31:24];
    end
  end

  // ---- the card: a word every eighth tick, 20 MB in a second at 40 MHz ----
  reg [31:0] sector [0:127];
  reg [2:0]  pace;
  reg [1:0]  c_step;             // 0 waits, 1 the program outside works, 2 words go over
  always @(posedge clk) begin
    card_done <= 1'b0; card_in <= 1'b0; pace <= pace + 3'd1;
    if (reset) begin c_step <= 2'd0; card_wish <= 1'b0; end
    else case (c_step)
      2'd0: if (card_go && !card_done) begin card_at <= 7'd0; pace <= 3'd0; if (card_write) c_step <= 2'd2; else begin c_step <= 2'd1; card_wish <= 1'b1; end end
      2'd1: if (card_ok) begin card_wish <= 1'b0; if (card_write) begin card_done <= 1'b1; c_step <= 2'd0; end else c_step <= 2'd2; end
      default: if (pace == 3'd7) begin
        card_at <= card_at + 7'd1;
        if (card_write) sector[card_at] <= card_wdata; else begin card_in <= 1'b1; card_rdata <= sector[card_at]; end
        if (card_at == 7'd127) begin if (card_write) begin c_step <= 2'd1; card_wish <= 1'b1; end else c_step <= 2'd3; end
        if (c_step == 2'd3) begin c_step <= 2'd0; card_done <= 1'b1; card_in <= 1'b0; end
      end
    endcase
  end

  // ---- the screen: it knows nothing but the signals ----
  reg  [9:0]  beat;
  wire        go = screen_on && beat + 10'd252 >= MHZ * 10;
  wire        visible, hsync, vsync;
  wire [7:0]  red, green, blue;
  wick_screen screen (.clk(clk), .line_write(line_write), .line_at(line_at), .line_data(line_data), .pclk(clk), .go(go), .lit(lit), .pointer(pointer), .pointer_x(pointer_x), .pointer_y(pointer_y),
    .line_want(line_want), .line_number(line_number), .visible(visible), .hsync(hsync), .vsync(vsync), .red(red), .green(green), .blue(blue));
  reg  [31:0] glass [0:307199];
  reg  [18:0] spot;
  reg         was_v;
  always @(posedge clk) begin
    beat <= reset ? 10'd0 : go ? beat + 10'd252 - MHZ * 10 : screen_on ? beat + 10'd252 : 10'd0;
    if (reset) begin spot <= 19'd0; pictures <= 32'd0; wrong <= 32'd0; was_v <= 1'b1; end
    else if (go) begin
      was_v <= vsync;
      if (was_v && !vsync) begin if (spot == 19'd307200) pictures <= pictures + 32'd1; else if (spot != 19'd0) wrong <= wrong + 32'd1; spot <= 19'd0; end
      else if (visible) begin glass[spot] <= {8'hFF, blue, green, red}; spot <= spot + 19'd1; end
    end
  end

  // ---- the diary ----
  reg [31:0] log_pc [0:4095], log_y [0:4095];
  reg [63:0] log_fy [0:4095], log_why0 [0:4095], log_why1 [0:4095];
  reg [15:0] log_what [0:4095];
  wire note = writing && (seen || seen_irq);
  wire [11:0] line = rewind ? 12'd0 : entries[11:0];
  always @(posedge clk) begin
    if (reset) entries <= 13'd0; else entries <= (rewind ? 13'd0 : entries) + {12'd0, note};
    if (reset) finished <= 32'd0; else if (seen) finished <= finished + 32'd1;
    if (note) begin
      log_pc[line] <= seen_pc; log_y[line] <= seen_y; log_fy[line] <= seen_fy; log_why0[line] <= seen_why[63:0]; log_why1[line] <= seen_why[127:64];
      log_what[line] <= {7'd0, seen_irq, seen_trap, seen_float, seen_int, seen_reg};
    end
  end
  assign stop = (card_wish && !card_ok) || text_new || halted || off || entries >= 13'd4000;
endmodule
