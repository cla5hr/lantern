// The top of everything for one certain board: the ULX3S with an ECP5-85F chip. Here are the parts that only this kind of chip has (clocks, output cells
// that send two bits per tick), and the wires of the board (names and places: ulx3s.lpf).
//
// NOBODY HAS TRIED THIS ON A REAL BOARD. The parts below it were tried in simulation (tests/chip/board.test.js); what is in this file can't be, and the
// one number about which nobody can be sure without trying is the phase of sdram_clk, see below.
module ulx3s #(parameter MHZ = 40, parameter PAGES = 496) (
  input  wire        clk_25mhz,
  input  wire [6:0]  btn,        // 0: power, pressed = 0; 1, 2: fire; 3 to 6: up, down, left, right
  output wire [7:0]  led,
  output wire        ftdi_rxd,   // to the PC
  input  wire        ftdi_txd,   // from the PC
  output wire        wifi_gpio0, // 1 keeps the other processor of the board from starting something of its own
  output wire [3:0]  gpdi_dp,    // the socket for the screen: blue, green, red, clock
  output wire        sd_clk,
  output wire        sd_cmd,
  inout  wire [3:0]  sd_d,
  output wire        sdram_clk,
  output wire        sdram_cke,
  output wire        sdram_csn,
  output wire        sdram_rasn,
  output wire        sdram_casn,
  output wire        sdram_wen,
  output wire [1:0]  sdram_ba,
  output wire [12:0] sdram_a,
  output wire [1:0]  sdram_dqm,
  inout  wire [15:0] sdram_d
);
  // ---- clocks: an oscillator inside runs at 640 MHz in step with the one of the board and is divided ----
  // clk2 80 MHz, clk 40 MHz, and one of 80 MHz for the memory chip, 225 degrees late: 7.8 ns
  wire clk, clk2, clk_mem, pclk, fast, locked1, locked2;
  (* FREQUENCY_PIN_CLKI = "25", FREQUENCY_PIN_CLKOP = "80", FREQUENCY_PIN_CLKOS = "40", FREQUENCY_PIN_CLKOS2 = "80", ICP_CURRENT = "12", LPF_RESISTOR = "8", MFG_ENABLE_FILTEROPAMP = "1", MFG_GMCREF_SEL = "2" *)
  EHXPLLL #(.PLLRST_ENA("DISABLED"), .INTFB_WAKE("DISABLED"), .STDBY_ENABLE("DISABLED"), .DPHASE_SOURCE("DISABLED"), .FEEDBK_PATH("CLKOP"), .CLKI_DIV(5), .CLKFB_DIV(16),
    .CLKOP_ENABLE("ENABLED"), .CLKOP_DIV(8), .CLKOP_CPHASE(7), .CLKOP_FPHASE(0),
    .CLKOS_ENABLE("ENABLED"), .CLKOS_DIV(16), .CLKOS_CPHASE(15), .CLKOS_FPHASE(0),
    .CLKOS2_ENABLE("ENABLED"), .CLKOS2_DIV(8), .CLKOS2_CPHASE(12), .CLKOS2_FPHASE(0))
  pll1 (.RST(1'b0), .STDBY(1'b0), .CLKI(clk_25mhz), .CLKOP(clk2), .CLKOS(clk), .CLKOS2(clk_mem), .CLKFB(clk2), .CLKINTFB(), .PHASESEL0(1'b0), .PHASESEL1(1'b0), .PHASEDIR(1'b1), .PHASESTEP(1'b1), .PHASELOADREG(1'b1), .PLLWAKESYNC(1'b0), .ENCLKOP(1'b0), .LOCK(locked1));
  // for the screen: 25 MHz per point (25.2 would be right; screens don't mind) and five times that
  (* FREQUENCY_PIN_CLKI = "25", FREQUENCY_PIN_CLKOP = "125", FREQUENCY_PIN_CLKOS = "25", ICP_CURRENT = "12", LPF_RESISTOR = "8", MFG_ENABLE_FILTEROPAMP = "1", MFG_GMCREF_SEL = "2" *)
  EHXPLLL #(.PLLRST_ENA("DISABLED"), .INTFB_WAKE("DISABLED"), .STDBY_ENABLE("DISABLED"), .DPHASE_SOURCE("DISABLED"), .FEEDBK_PATH("CLKOP"), .CLKI_DIV(1), .CLKFB_DIV(5),
    .CLKOP_ENABLE("ENABLED"), .CLKOP_DIV(5), .CLKOP_CPHASE(4), .CLKOP_FPHASE(0),
    .CLKOS_ENABLE("ENABLED"), .CLKOS_DIV(25), .CLKOS_CPHASE(24), .CLKOS_FPHASE(0))
  pll2 (.RST(1'b0), .STDBY(1'b0), .CLKI(clk_25mhz), .CLKOP(fast), .CLKOS(pclk), .CLKFB(fast), .CLKINTFB(), .PHASESEL0(1'b0), .PHASESEL1(1'b0), .PHASEDIR(1'b1), .PHASESTEP(1'b1), .PHASELOADREG(1'b1), .PLLWAKESYNC(1'b0), .ENCLKOP(1'b0), .LOCK(locked2));

  // rest for a while after power-on, until the clocks are steady; and whenever the power button is pressed
  reg  [7:0]  wake = 8'd0;
  reg         reset = 1'b1;
  always @(posedge clk) begin
    if (!locked1 || !locked2 || !btn[0]) wake <= 8'd0; else if (wake != 8'hFF) wake <= wake + 8'd1;
    reset <= wake != 8'hFF;
  end

  // ---- the computer ----
  wire        req, write, ack, line_want, line_write, lit, card_go, card_write, card_done, card_error, card_in, card_works, text_new, off, halted, asleep;
  wire [31:2] addr;
  wire [5:0]  more;
  wire [31:0] wdata, rdata, line_data, card_sector, card_rdata, card_wdata;
  wire [3:0]  wstrb, pointer;
  wire [8:0]  line_number;
  wire [9:0]  line_at;
  wire [10:0] pointer_x, pointer_y;
  wire [6:0]  card_out_at;
  wire [7:0]  text;
  wire        s_new, b_new;
  wire [3:0]  s_type, b_type;
  wire [31:0] s_a, s_b, s_c, b_a, b_b, b_c;
  reg         b_wait = 1'b0;     // the buttons have something to say, but the serial line spoke in the same tick
  always @(posedge clk) b_wait <= (b_new || b_wait) && s_new;
  lantern #(.MHZ(MHZ), .PAGES(PAGES)) box (.clk(clk), .reset(reset), .req(req), .write(write), .addr(addr), .more(more), .wdata(wdata), .wstrb(wstrb), .ack(ack), .rdata(rdata),
    .line_want(line_want), .line_number(line_number), .line_write(line_write), .line_at(line_at), .line_data(line_data), .lit(lit), .pointer(pointer), .pointer_x(pointer_x), .pointer_y(pointer_y),
    .card_go(card_go), .card_write(card_write), .card_sector(card_sector), .card_done(card_done), .card_error(card_error), .card_in(card_in), .card_rdata(card_rdata), .card_wdata(card_wdata), .card_out_at(card_out_at),
    .event_new(s_new || b_new || b_wait), .event_type(s_new ? s_type : b_type), .event_a(s_new ? s_a : b_a), .event_b(s_new ? s_b : b_b), .event_c(s_new ? s_c : b_c),
    .text_new(text_new), .text(text), .off(off), .test_status(), .unix(32'd1767225600), .zone(32'd0), .hurry(1'b0), .halted(halted), .halt_why(), .asleep(asleep),
    .seen(), .seen_trap(), .seen_irq(), .seen_pc(), .seen_why(), .seen_int(), .seen_float(), .seen_reg(), .seen_y(), .seen_fy());
  wick_serial #(.MHZ(MHZ)) serial (.clk(clk), .reset(reset), .text_new(text_new), .text(text), .wire_out(ftdi_rxd), .wire_in(ftdi_txd), .event_new(s_new), .event_type(s_type), .event_a(s_a), .event_b(s_b), .event_c(s_c));
  wick_buttons #(.MHZ(MHZ)) buttons (.clk(clk), .reset(reset), .button({btn[2], btn[1], btn[4], btn[3], btn[6], btn[5]}), .event_new(b_new), .event_type(b_type), .event_a(b_a), .event_b(b_b), .event_c(b_c));
  wick_sdcard card (.clk(clk), .reset(reset), .go(card_go), .write(card_write), .sector(card_sector), .done(card_done), .error(card_error), .in(card_in), .rdata(card_rdata), .wdata(card_wdata), .out_at(card_out_at),
    .works(card_works), .sclk(sd_clk), .mosi(sd_cmd), .miso(sd_d[0]), .cs_n(sd_d[3]));
  assign sd_d[2:0] = 3'bzzz;
  assign led = {halted, off, 1'b0, card_go, asleep, lit, card_works, !reset};
  assign wifi_gpio0 = 1'b1;

  // ---- the memory chip: a tick of clk is two of clk2. Commands go out in the first, then nothing; data in both ----
  wire [2:0]  cmd;
  wire [1:0]  bank;
  wire [12:0] a;
  wire [31:0] mem_q;
  wire [3:0]  mask;
  wire        drive;
  reg  [31:0] mem_d;
  wick_sdram #(.MHZ(MHZ)) memory (.clk(clk), .reset(reset), .req(req), .write(write), .addr(addr), .more(more), .wdata(wdata), .wstrb(wstrb), .ack(ack), .rdata(rdata), .cmd(cmd), .bank(bank), .a(a), .q(mem_q), .mask(mask), .drive(drive), .d(mem_d));
  reg         side = 1'b0, side2 = 1'b0;                        // side changes with clk, side2 follows half a tick later: if they differ, the first half runs
  always @(posedge clk) side <= !side;
  reg  [2:0]  o_cmd = 3'b111;
  reg  [1:0]  o_ba, o_mask;
  reg  [12:0] o_a;
  reg  [15:0] o_q, i_d, i_low;
  reg         o_drive = 1'b0;
  always @(posedge clk2) begin
    side2 <= side;
    if (side != side2) begin o_cmd <= cmd; o_mask <= mask[1:0]; o_q <= mem_q[15:0]; end else begin o_cmd <= 3'b111; o_mask <= mask[3:2]; o_q <= mem_q[31:16]; end
    o_ba <= bank; o_a <= a; o_drive <= drive;
    i_d <= sdram_d; i_low <= i_d;
  end
  always @(posedge clk) mem_d <= {i_d, i_low};
  assign sdram_cke = 1'b1, sdram_csn = 1'b0;
  assign {sdram_rasn, sdram_casn, sdram_wen} = o_cmd;
  assign sdram_ba = o_ba, sdram_a = o_a, sdram_dqm = o_mask;
  assign sdram_d = o_drive ? o_q : 16'hzzzz;
  // When does the memory chip look, and when do we? A command leaves half a tick after `clk` (time 0 below, in ns) and stays 12.5. The chip looks at 7.8. Reading,
  // it shows the first half between 7.8 + 12.5 + 6 = 26.3 and 7.8 + 25 + 2.5 = 35.3, plus about 4 for the way out and back: 30 to 39. We look at 37.5.
  ODDRX1F mem_clock (.D0(1'b1), .D1(1'b0), .SCLK(clk_mem), .RST(1'b0), .Q(sdram_clk));

  // ---- the screen ----
  wire        visible, hsync, vsync;
  wire [7:0]  red, green, blue;
  wick_screen screen (.clk(clk), .line_write(line_write), .line_at(line_at), .line_data(line_data), .pclk(pclk), .go(1'b1), .lit(lit), .pointer(pointer), .pointer_x(pointer_x), .pointer_y(pointer_y),
    .line_want(line_want), .line_number(line_number), .visible(visible), .hsync(hsync), .vsync(vsync), .red(red), .green(green), .blue(blue));
  wire [7:0]  pair;
  wick_dvi dvi (.pclk(pclk), .fast(fast), .visible(visible), .hsync(hsync), .vsync(vsync), .red(red), .green(green), .blue(blue), .pair(pair));
  ODDRX1F out0 (.D0(pair[0]), .D1(pair[1]), .SCLK(fast), .RST(1'b0), .Q(gpdi_dp[0]));
  ODDRX1F out1 (.D0(pair[2]), .D1(pair[3]), .SCLK(fast), .RST(1'b0), .Q(gpdi_dp[1]));
  ODDRX1F out2 (.D0(pair[4]), .D1(pair[5]), .SCLK(fast), .RST(1'b0), .Q(gpdi_dp[2]));
  ODDRX1F out3 (.D0(pair[6]), .D1(pair[7]), .SCLK(fast), .RST(1'b0), .Q(gpdi_dp[3]));
endmodule
