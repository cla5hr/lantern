// Only for simulation: the processor with a memory, whose devices are played by a program outside, and a diary of what it did.
module bench #(parameter WORDS = 4194304) (     // 16 MB
  input  wire        clk,
  input  wire        reset,
  input  wire [31:0] start,
  input  wire [3:0]  irq,
  input  wire [7:0]  slow,       // ticks before the memory begins to answer
  input  wire        rough,      // and sometimes it stops in between
  output wire        port_req,
  output wire        port_write,
  output wire [31:0] port,
  output wire [31:0] port_out,
  input  wire        port_ack,
  input  wire [31:0] port_in,
  input  wire        port_stale,
  output wire        asleep,
  output wire        halted,
  output wire [31:0] halt_cause, output wire [31:0] halt_pc, output wire [31:0] halt_info, output wire [31:0] halt_info2,
  input  wire        writing,    // keep the diary
  input  wire        rewind,
  output reg  [12:0] entries,
  output reg  [31:0] finished,   // instructions so far
  output reg  [31:0] broken,     // how often a rule of the way to the memory was broken
  output wire        stop        // somebody outside has to do something
);
  localparam BITS = $clog2(WORDS);
  wire        req, write, ack, seen, seen_trap, seen_irq, seen_int, seen_float;
  wire [31:2] addr;
  wire [5:0]  more;
  wire [31:0] wdata, rdata, seen_pc, seen_y;
  wire [3:0]  wstrb;
  wire [127:0] seen_why;
  wire [4:0]  seen_reg;
  wire [63:0] seen_fy;
  wire [31:0] pages = WORDS >> 14;
  wick cpu (.clk(clk), .reset(reset), .start(start), .ram_pages(pages[15:0]), .req(req), .write(write), .addr(addr), .more(more), .wdata(wdata), .wstrb(wstrb), .ack(ack), .rdata(rdata),
    .port_req(port_req), .port_write(port_write), .port(port), .port_out(port_out), .port_ack(port_ack), .port_in(port_in), .port_stale(port_stale), .irq(irq), .asleep(asleep),
    .halted(halted), .halt_cause(halt_cause), .halt_pc(halt_pc), .halt_info(halt_info), .halt_info2(halt_info2),
    .seen(seen), .seen_trap(seen_trap), .seen_irq(seen_irq), .seen_pc(seen_pc), .seen_why(seen_why), .seen_int(seen_int), .seen_float(seen_float), .seen_reg(seen_reg), .seen_y(seen_y), .seen_fy(seen_fy));

  reg [31:0] ram [0:WORDS-1];
  reg        busy = 1'b0;
  reg [7:0]  wait_for;
  reg [15:0] dice = 16'd1;
  assign rdata = ram[addr[BITS+1:2]];
  assign ack = busy && wait_for == 8'd0 && !(rough && dice[1:0] == 2'd0);
  always @(posedge clk) begin
    dice <= reset ? 16'd1 : {dice[14:0], dice[15] ^ dice[13] ^ dice[12] ^ dice[10]};
    if (reset) busy <= 1'b0;
    else if (!busy) begin busy <= req; wait_for <= rough ? slow + {5'd0, dice[4:2]} : slow; end
    else if (wait_for != 8'd0) wait_for <= wait_for - 8'd1;
    else if (ack && more == 6'd0) busy <= 1'b0;
    if (ack && write && !reset) begin
      if (wstrb[0]) ram[addr[BITS+1:2]][7:0]   <= wdata[7:0];
      if (wstrb[1]) ram[addr[BITS+1:2]][15:8]  <= wdata[15:8];
      if (wstrb[2]) ram[addr[BITS+1:2]][23:16] <= wdata[23:16];
      if (wstrb[3]) ram[addr[BITS+1:2]][31:24] <= wdata[31:24];
    end
  end

  wire       ok;
  rules #(.W(6)) watch (.clk(clk), .reset(reset), .req(req), .write(write), .addr(addr), .more(more), .ack(ack), .ok(ok));
  always @(posedge clk) if (reset) broken <= 32'd0; else if (!ok) broken <= broken + 32'd1;

  // the diary
  reg [31:0] log_pc [0:4095], log_y [0:4095];
  reg [63:0] log_fy [0:4095], log_why0 [0:4095], log_why1 [0:4095];
  reg [15:0] log_what [0:4095];
  wire note = writing && (seen || seen_irq);
  wire [11:0] line = rewind ? 12'd0 : entries[11:0];
  always @(posedge clk) begin
    if (reset) entries <= 13'd0; else entries <= (rewind ? 13'd0 : entries) + {12'd0, note};
    if (reset) finished <= 32'd0; else if (seen) finished <= finished + 32'd1;
    if (note) begin
      log_pc[line] <= seen_pc; log_y[line] <= seen_y; log_fy[line] <= seen_fy;
      log_why0[line] <= seen_why[63:0]; log_why1[line] <= seen_why[127:64];
      log_what[line] <= {7'd0, seen_irq, seen_trap, seen_float, seen_int, seen_reg};
    end
  end
  assign stop = (port_req && !port_ack) || halted || entries >= 13'd4000 || (asleep && irq == 4'd0 && !seen);
endmodule
