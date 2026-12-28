// The memory chip of the board: 32 MB of SDRAM with 16 wires for data. This part speaks its language.
//
// Such a chip is a cupboard with 4 cases (banks) of 8192 rows of 512 halves of a word. Before anything can be read or written, its row has to be
// opened (ACTIVATE); that takes a while; then halves come out quickly, one per tick of the chip's own clock; then the row has to be closed (PRECHARGE)
// before another one of the same case can be opened. And because the bits are little buckets that leak, every row must be filled up again
// (REFRESH) at least every 64 thousandths of a second.
//
// The chip runs twice as fast as the computer, so two halves, one word, go over per tick of `clk`. Commands are given only in the first half of a tick;
// here everything is written as if the wires were twice as wide. ulx3s.v does the splitting. All waiting times hold for up to 50 MHz.
//
// Bus: as in cache.v, with up to 64 words at once that don't cross a border of 256 bytes, so they always lie in one row.
module wick_sdram #(parameter MHZ = 40) (
  input  wire        clk,
  input  wire        reset,
  input  wire        req,
  input  wire        write,
  input  wire [31:2] addr,
  input  wire [5:0]  more,
  input  wire [31:0] wdata,
  input  wire [3:0]  wstrb,
  output wire        ack,
  output wire [31:0] rdata,
  // to the chip
  output reg  [2:0]  cmd,        // RAS, CAS, WE: 0 means yes
  output reg  [1:0]  bank,
  output reg  [12:0] a,
  output reg  [31:0] q,          // first the lower half
  output reg  [3:0]  mask,       // 1: leave this byte alone
  output reg         drive,      // we hold the data wires, not the chip
  input  wire [31:0] d           // what a READ, visible at the chip in tick T, brings is here in tick T+3
);
  localparam NOTHING = 3'b111, ACTIVATE = 3'b011, READ = 3'b101, WRITE = 3'b100, PRECHARGE = 3'b010, REFRESH = 3'b001, MODE = 3'b000;
  localparam START = 3'd0, IDLE = 3'd1, MOVE = 3'd2, WAIT = 3'd3, CLOSE = 3'd4;
  reg  [2:0]  step = START;
  reg  [13:0] early = 14'd0;     // the ticks after power-on: 200 microseconds of rest, then the beginning
  reg  [2:0]  pause;             // ticks until the next command may come
  reg  [8:0]  since;             // ticks since the last REFRESH
  reg         due;
  reg         writes;
  reg  [5:0]  left;              // words after this one
  reg  [7:0]  column;
  reg  [3:0]  coming;            // READs under way
  wire        restful = early >= MHZ * 200;
  wire [6:0]  after = early[6:0] - (MHZ * 200);        // counts on from 0

  assign ack = (step == MOVE && writes) || coming[3];
  assign rdata = d;
  always @(posedge clk) begin
    cmd <= NOTHING; mask <= 4'd0; drive <= 1'b0; coming <= {coming[2:0], 1'b0};
    if (pause != 3'd0) pause <= pause - 3'd1;
    since <= since + 9'd1; if (since == MHZ * 7) begin since <= 9'd0; due <= 1'b1; end              // 8192 in 64 ms: one in 7.8 us
    if (reset) begin step <= START; early <= 14'd0; coming <= 4'd0; due <= 1'b0; since <= 9'd0; pause <= 3'd0; end
    else case (step)
      START: begin               // close all, refresh eight times, say how it shall work: bursts of 2, data 2 ticks after the command
        early <= early + 14'd1;
        if (restful) begin
          if (after == 7'd0) begin cmd <= PRECHARGE; a <= 13'h0400; end
          else if (after[2:0] == 3'd4 && after[6:3] < 4'd8) cmd <= REFRESH;
          else if (after == 7'd72) begin cmd <= MODE; bank <= 2'd0; a <= 13'b0_0000_0010_0001; end
          else if (after == 7'd76) step <= IDLE;
        end
      end
      IDLE: if (pause == 3'd0) begin
        if (due) begin cmd <= REFRESH; due <= 1'b0; pause <= 3'd4; end
        else if (req) begin
          cmd <= ACTIVATE; a <= addr[24:12]; bank <= addr[11:10]; column <= addr[9:2]; left <= more; writes <= write; step <= MOVE;
        end
      end
      MOVE: begin                // a word per tick. When writing, `ack` takes it from the bus now, and it goes out with the command
        cmd <= writes ? WRITE : READ; a <= {4'd0, column, 1'b0}; q <= wdata; mask <= writes ? ~wstrb : 4'd0; drive <= writes; coming[0] <= !writes;
        column <= column + 8'd1; left <= left - 6'd1;
        if (left == 6'd0) begin step <= WAIT; pause <= 3'd1; end
      end
      WAIT: if (pause == 3'd0) begin cmd <= PRECHARGE; a <= 13'd0; step <= writes ? IDLE : CLOSE; end   // the last bytes written need a moment
      CLOSE: if (coming[2:0] == 3'd0) step <= IDLE;                                                    // until the last word has arrived
      default: step <= START;
    endcase
  end
endmodule
