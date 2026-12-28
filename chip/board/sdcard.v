// The SD card, spoken to in its simplest way ("SPI mode"): a clock, a wire to the card, one back, and one that says "you are meant".

// One byte goes over: eight in each direction at the same time, the highest bit first.
module wick_spi (
  input  wire       clk,
  input  wire       reset,
  input  wire       start,
  input  wire       quick,       // clk / 4, or clk / 128 until the card has woken up
  input  wire [7:0] out,
  output reg        arrived,
  output reg  [7:0] got,
  output reg        sclk,
  output reg        mosi,
  input  wire       miso
);
  reg       busy;
  reg [7:0] rest;
  reg [2:0] bits;
  reg [5:0] pace;
  reg [1:0] m;                   // miso comes whenever it likes: through two registers
  always @(posedge clk) begin
    arrived <= 1'b0; m <= {m[0], miso}; pace <= busy && pace != 6'd0 ? pace - 6'd1 : quick ? 6'd1 : 6'd63;
    if (reset) begin busy <= 1'b0; sclk <= 1'b0; mosi <= 1'b1; end
    else if (start) begin busy <= 1'b1; bits <= 3'd0; mosi <= out[7]; rest <= {out[6:0], 1'b1}; end
    else if (busy && pace == 6'd0) begin
      sclk <= !sclk;             // up: the card takes its bit, and we ours (seen two ticks later). Down: the next ones
      if (sclk) begin
        got <= {got[6:0], m[1]}; mosi <= rest[7]; rest <= {rest[6:0], 1'b1}; bits <= bits + 3'd1;
        if (bits == 3'd7) begin busy <= 1'b0; arrived <= 1'b1; end
      end
    end
  end
endmodule

// A command is six bytes: number, four bytes of address, a checksum. The card answers with a byte whose highest bit is 0 as soon as it is ready to.
// Only the first two commands need a true checksum. Cards of 4 GB and more count in sectors, older ones in bytes; command 58 tells which.
module wick_sdcard (
  input  wire        clk,
  input  wire        reset,
  input  wire        go,         // as in system.v: one sector. Held until done
  input  wire        write,
  input  wire [31:0] sector,
  output reg         done,
  output reg         error,
  output reg         in,         // reading: a word is there
  output reg  [31:0] rdata,
  input  wire [31:0] wdata,      // writing: the word at out_at
  output wire [6:0]  out_at,
  output reg         works,      // a card was found
  output wire        sclk,
  output wire        mosi,
  input  wire        miso,
  output reg         cs_n
);
  localparam POWER = 4'd0, COMMAND = 4'd1, ANSWER = 4'd2, MORE = 4'd3, GAP = 4'd4, IDLE = 4'd5, TOKEN = 4'd6, TAKE = 4'd7, GIVE = 4'd8, CHECK = 4'd9, BUSY = 4'd10, FAIL = 4'd11;
  reg  [3:0]  step;
  reg         start;
  reg  [7:0]  out;
  wire        arrived;
  wire [7:0]  got;
  wick_spi spi (.clk(clk), .reset(reset), .start(start), .quick(works), .out(out), .arrived(arrived), .got(got), .sclk(sclk), .mosi(mosi), .miso(miso));

  reg  [5:0]  command, next;     // next: after this one; 63: none
  reg  [9:0]  n;                 // bytes that have gone over in this step
  reg  [19:0] tries;
  reg         large;
  reg  [23:0] w;
  wire [31:0] address = command == 6'd17 || command == 6'd24 ? (large ? sector : {sector[22:0], 9'd0}) : command == 6'd8 ? 32'h0000_01AA : command == 6'd41 ? 32'h4000_0000 : command == 6'd16 ? 32'd512 : 32'd0;
  wire [9:0]  b = n - 10'd1;     // writing: this byte is to go
  assign out_at = b[8:2];
  wire [7:0]  w_byte = b[1:0] == 2'd0 ? wdata[7:0] : b[1:0] == 2'd1 ? wdata[15:8] : b[1:0] == 2'd2 ? wdata[23:16] : wdata[31:24];

  always @(posedge clk) begin
    start <= 1'b0; done <= 1'b0; in <= 1'b0;
    if (reset) begin step <= POWER; n <= 10'd0; start <= 1'b1; out <= 8'hFF; cs_n <= 1'b1; works <= 1'b0; large <= 1'b0; end
    else if (step == IDLE) begin
      if (go && !done) begin command <= write ? 6'd24 : 6'd17; next <= 6'd63; step <= COMMAND; n <= 10'd0; tries <= 20'd0; cs_n <= 1'b0; start <= 1'b1; out <= 8'hFF; end
    end else if (step == FAIL) begin                            // from the beginning
      if (works) begin done <= 1'b1; error <= 1'b1; end
      works <= 1'b0; step <= POWER; n <= 10'd0; cs_n <= 1'b1; start <= 1'b1; out <= 8'hFF;
    end else if (arrived) begin
      start <= 1'b1; out <= 8'hFF; n <= n + 10'd1;              // most of the time we only listen: send ones, and see what comes
      case (step)
        POWER: if (n == 10'd15) begin command <= 6'd0; step <= COMMAND; n <= 10'd0; tries <= 20'd0; cs_n <= 1'b0; end
        COMMAND: case (n[2:0])
          3'd0: out <= {2'b01, command};
          3'd1: out <= address[31:24];
          3'd2: out <= address[23:16];
          3'd3: out <= address[15:8];
          3'd4: out <= address[7:0];
          3'd5: out <= command == 6'd0 ? 8'h95 : command == 6'd8 ? 8'h87 : 8'hFF;
          default: begin step <= ANSWER; n <= 10'd0; end
        endcase
        ANSWER: if (!got[7]) begin
          n <= 10'd0; step <= GAP; cs_n <= 1'b1;
          case (command)
            6'd0: begin next <= 6'd8; if (got != 8'h01) step <= FAIL; end
            6'd8: begin next <= 6'd55; if (!got[2]) begin step <= MORE; cs_n <= 1'b0; end end   // old cards don't know this one
            6'd55: next <= 6'd41;
            6'd41: begin next <= got == 8'd0 ? 6'd58 : 6'd55; tries <= tries + 20'd1; if (tries[12]) step <= FAIL; end    // is it awake?
            6'd58: begin next <= 6'd16; step <= MORE; cs_n <= 1'b0; end
            6'd16: begin next <= 6'd63; works <= 1'b1; end
            6'd17: begin step <= got == 8'd0 ? TOKEN : FAIL; cs_n <= 1'b0; end
            default: begin step <= got == 8'd0 ? GIVE : FAIL; cs_n <= 1'b0; end
          endcase
        end else if (n == 10'd20) step <= FAIL;
        MORE: begin if (command == 6'd58 && n == 10'd0) large <= got[6]; if (n == 10'd3) begin step <= GAP; cs_n <= 1'b1; end end
        GAP: begin               // eight more ticks of its clock, so that the card can finish
          n <= 10'd0; command <= next;
          if (next == 6'd63) begin step <= IDLE; start <= 1'b0; end else begin step <= COMMAND; cs_n <= 1'b0; end
        end
        TOKEN: begin             // it looks for the sector. FE: here it comes
          tries <= tries + 20'd1; n <= 10'd0;
          if (got == 8'hFE) step <= TAKE; else if (got != 8'hFF || tries[19]) step <= FAIL;
        end
        TAKE: begin              // 512 bytes and a checksum of two, which we believe
          w <= {got, w[23:8]};
          if (!n[9] && n[1:0] == 2'd3) begin in <= 1'b1; rdata <= {got, w}; end
          if (n == 10'd513) begin step <= GAP; cs_n <= 1'b1; done <= 1'b1; error <= 1'b0; end
        end
        GIVE: begin if (n == 10'd0) out <= 8'hFE; else if (n <= 10'd512) out <= w_byte; if (n == 10'd515) begin step <= CHECK; n <= 10'd0; end end
        CHECK: if (got[4:0] == 5'b00101) step <= BUSY; else if (got != 8'hFF || n == 10'd9) step <= FAIL;
        default: begin           // it writes, and holds the wire at 0 until that is done
          tries <= tries + 20'd1;
          if (got == 8'hFF) begin step <= GAP; cs_n <= 1'b1; done <= 1'b1; error <= 1'b0; end else if (tries[19]) step <= FAIL;
        end
      endcase
    end
  end
endmodule
