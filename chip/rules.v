// The rules of the way to the memory (cache.v), for one who asks: as long as a transfer is not finished, the wish stays; after every word the address is the
// next one and one word less remains, and it never crosses a border of 256 bytes. `ok` is 0 when
// one of them is broken. Used in the simulations (bench.v, desk.v), so every test looks at it, and in proofs.v.
module rules #(parameter W = 6) (input wire clk, input wire reset, input wire req, input wire write, input wire [31:2] addr, input wire [W-1:0] more, input wire ack, output wire ok);
  reg          open = 1'b0, was_write, moved;
  reg  [31:2]  was;
  reg  [W-1:0] left;
  always @(posedge clk) begin open <= !reset && req && !(ack && more == 0); moved <= ack; was <= addr; left <= more; was_write <= write; end
  wire [31:2]  expect_addr = moved ? was + 30'd1 : was;
  wire [W-1:0] expect_left = moved ? left - 1'b1 : left;
  assign ok = !open || reset || (req && write == was_write && addr == expect_addr && more == expect_left && (!moved || addr[7:2] != 6'd0));
endmodule
