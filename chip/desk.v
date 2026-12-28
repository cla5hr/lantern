// Only for simulation: the whole computer on a desk. A memory, a card and a screen at the ends of the wires of system.v, and a program
// outside (boot.js) that puts sectors into the card, presses keys and looks at the screen.
module desk #(parameter MHZ = 40) (
  input  wire        clk,
  input  wire        reset,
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
  output reg  [31:0] broken,     // times a rule of the way to the memory was broken
  output wire [31:0] rudeness,   // times the memory chip was treated against its rules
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

  // ---- memory: the controller for the real board, and at its other end a pretended memory chip ----
  wire [2:0]  cmd;
  wire [1:0]  bank;
  wire [12:0] a;
  wire [31:0] mem_q;
  wire [3:0]  mask;
  wire        drive;
  wire [31:0] mem_d;
  wick_sdram #(.MHZ(MHZ)) memory (.clk(clk), .reset(reset), .req(req), .write(write), .addr(addr), .more(more), .wdata(wdata), .wstrb(wstrb), .ack(ack), .rdata(rdata),
    .cmd(cmd), .bank(bank), .a(a), .q(mem_q), .mask(mask), .drive(drive), .d(mem_d));
  pretended_memory #(.WORDS(WORDS), .MHZ(MHZ)) chips (.clk(clk), .reset(reset), .cmd(cmd), .bank(bank), .a(a), .q(mem_q), .mask(mask), .drive(drive), .d(mem_d), .rudeness(rudeness));
  always @(posedge clk) if (reset) mem_ticks <= 32'd0; else if (req) mem_ticks <= mem_ticks + 32'd1;
  wire        ok;
  rules #(.W(6)) watch (.clk(clk), .reset(reset), .req(req), .write(write), .addr(addr), .more(more), .ack(ack), .ok(ok));
  always @(posedge clk) if (reset) broken <= 32'd0; else if (!ok) broken <= broken + 32'd1;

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

// A memory chip as board/sdram.v sees it. It does what its book says, and counts how often it was treated against the rules.
module pretended_memory #(parameter WORDS = 8388608, parameter MHZ = 40) (
  input wire clk, input wire reset, input wire [2:0] cmd, input wire [1:0] bank, input wire [12:0] a, input wire [31:0] q, input wire [3:0] mask, input wire drive,
  output reg [31:0] d, output reg [31:0] rudeness
);
  reg  [31:0] d1, d2;
  reg  [31:0] ram [0:WORDS-1];   // address: row, case, column
  reg  [12:0] row [0:3];
  reg  [3:0]  open;
  reg  [31:0] now, at_open, at_close, at_write, at_fresh;       // ticks: when was the last time?
  reg         set;                                             // it was told how to work
  reg  [3:0]  freshed;
  wire [22:0] place = {row[bank], bank, a[8:1]};
  wire        is_open = cmd == 3'b011, is_read = cmd == 3'b101, is_write = cmd == 3'b100, is_close = cmd == 3'b010, is_fresh = cmd == 3'b001, is_mode = cmd == 3'b000;
  // rules in ticks of 1000 / MHZ ns: 20 ns from opening to reading, 45 to closing, 20 from closing to opening, 15 after writing, 66 for a refresh
  wire        rude = (is_open && (open[bank] || !set || (now - at_close) * 1000 < 20 * MHZ || (now - at_fresh) * 1000 < 66 * MHZ)) ||
                     ((is_read || is_write) && (!open[bank] || (now - at_open) * 1000 < 20 * MHZ)) || (is_write && !drive) || (is_read && drive) ||
                     (is_close && open != 4'd0 && ((now - at_open) * 1000 < 45 * MHZ || (now - at_write) * 1000 < 28 * MHZ)) ||
                     (is_fresh && (open != 4'd0 || (now - at_close) * 1000 < 20 * MHZ || (now - at_fresh) * 1000 < 66 * MHZ)) ||
                     (is_mode && (freshed != 4'd8 || a != 13'h021)) || (set && now - at_fresh > 20 * MHZ);
  always @(posedge clk) begin
    now <= reset ? 32'd1000 : now + 32'd1;
    if (reset) begin open <= 4'd0; set <= 1'b0; freshed <= 4'd0; at_open <= 32'd0; at_close <= 32'd0; at_write <= 32'd0; at_fresh <= 32'd0; rudeness <= 32'd0; end
    else begin
      if (rude) rudeness <= rudeness + 32'd1;
      if (is_open) begin open[bank] <= 1'b1; row[bank] <= a; at_open <= now; end
      if (is_close) begin if (a[10]) open <= 4'd0; else open[bank] <= 1'b0; at_close <= now; end
      if (is_fresh) begin at_fresh <= now; if (freshed != 4'd8) freshed <= freshed + 4'd1; end
      if (is_mode) set <= 1'b1;
      if (is_write) begin
        at_write <= now;
        if (!mask[0]) ram[place][7:0]   <= q[7:0];
        if (!mask[1]) ram[place][15:8]  <= q[15:8];
        if (!mask[2]) ram[place][23:16] <= q[23:16];
        if (!mask[3]) ram[place][31:24] <= q[31:24];
      end
    end
    d2 <= is_read ? ram[place] : 32'hDEAD_BEEF; d1 <= d2; d <= d1;
  end
endmodule
