// The computer around the processor: the devices that Hearth asks for at its ports (spec/os.md, part 1), and who may use the memory when.
// What is particular to a certain board (memory chips, the plug for the screen, the card) is not here: this part ends at plain wires,
// so that it can be simulated as a whole. chip/desk.v puts a pretended memory, card and screen at the other end, chip/board/ real ones.
//
// The memory of the board: PAGES times 64 KB that programs know, and behind them the picture as the screen shows it, 16 bits per point.
// Hearth paints with 32 bits per point into its own memory and says which rectangle is finished (ports 23, 24); that is then copied
// over. So nobody sees half-painted windows, and the screen takes only half as much of the memory's time.
module lantern #(
  parameter MHZ = 40,            // ticks of `clk` in a millionth of a second
  parameter PAGES = 496          // 31 MB
) (
  input  wire        clk,
  input  wire        reset,
  // memory: as in cache.v, but up to 64 words at once
  output wire        req,
  output wire        write,
  output wire [31:2] addr,
  output wire [5:0]  more,
  output wire [31:0] wdata,
  output wire [3:0]  wstrb,
  input  wire        ack,
  input  wire [31:0] rdata,
  // the screen asks for its next line, see screen.v
  input  wire        line_want,  // changes its value for every line it wants
  input  wire [8:0]  line_number,
  output wire        line_write, // and gets it as 320 words
  output wire [9:0]  line_at,    // bit 9: into which half of its memory
  output wire [31:0] line_data,
  output reg         lit,        // something was painted
  output reg  [3:0]  pointer,    // shape of the mouse pointer (port 25) and where it is
  output reg  [10:0] pointer_x,
  output reg  [10:0] pointer_y,
  // the card, one sector of 512 bytes after the other. card_go is held until card_done
  output wire        card_go,
  output wire        card_write,
  output wire [31:0] card_sector,
  input  wire        card_done,
  input  wire        card_error, // with card_done
  input  wire        card_in,    // reading: a word comes
  input  wire [31:0] card_rdata,
  output wire [31:0] card_wdata, // writing: the word at number card_out_at
  input  wire [6:0]  card_out_at,
  // keyboard and mouse: an event with its three numbers (spec/os.md)
  input  wire        event_new,
  input  wire [3:0]  event_type,
  input  wire [31:0] event_a,
  input  wire [31:0] event_b,
  input  wire [31:0] event_c,
  // the rest
  output reg         text_new,   // a letter for the console
  output reg  [7:0]  text,
  output reg         off,        // switched off by the system
  output reg  [31:0] test_status,
  input  wire [31:0] unix,       // the time at power-on, and minutes to add for the time zone
  input  wire [31:0] zone,
  input  wire        hurry,      // for simulation: time runs faster while the processor sleeps
  output wire        halted,
  output wire [127:0] halt_why,
  output wire        asleep,
  // for tests
  output wire        seen, output wire seen_trap, output wire seen_irq, output wire [31:0] seen_pc, output wire [127:0] seen_why, output wire seen_int, output wire seen_float,
  output wire [4:0]  seen_reg, output wire [31:0] seen_y, output wire [63:0] seen_fy
);
  localparam W = 640, H = 480;
  wire [31:0] pages = PAGES;
  wire [31:0] shown = {pages[15:0], 16'd0};                     // where the picture for the screen begins

  // ======== the processor ========
  reg         again;             // the system wants to start anew
  wire        c_open;            // the processor is in the middle of a transfer. It has to finish it, or somebody else would get its words
  wire        c_req, c_write, c_ack, port_req, port_write, port_ack, stale;
  wire [31:2] c_addr;
  wire [5:0]  c_more;
  wire [31:0] c_wdata, c_rdata, port, port_out;
  reg  [31:0] port_in;
  wire [3:0]  c_wstrb;
  wire        timer_due, input_due;
  wire        at_rest;           // no work for the card or the picture is under way: it is finished first too, or its rest would mix with what is asked next
  wire        stopped = reset || ((again || off) && !c_open && at_rest);
  wick cpu (.clk(clk), .reset(stopped), .start(32'h0001_0000), .ram_pages(pages[15:0]), .req(c_req), .write(c_write), .addr(c_addr), .more(c_more), .wdata(c_wdata), .wstrb(c_wstrb), .ack(c_ack), .rdata(c_rdata),
    .port_req(port_req), .port_write(port_write), .port(port), .port_out(port_out), .port_ack(port_ack), .port_in(port_in), .port_stale(stale), .irq({2'b00, input_due, timer_due}), .asleep(asleep),
    .halted(halted), .halt_cause(halt_why[127:96]), .halt_pc(halt_why[95:64]), .halt_info(halt_why[63:32]), .halt_info2(halt_why[31:0]),
    .seen(seen), .seen_trap(seen_trap), .seen_irq(seen_irq), .seen_pc(seen_pc), .seen_why(seen_why), .seen_int(seen_int), .seen_float(seen_float), .seen_reg(seen_reg), .seen_y(seen_y), .seen_fy(seen_fy));

  // The first 4 KB of the addresses belong to the machine (spec/cpu.md). Here they hold the first program, which fetches Hearth from the
  // card (rom.txt). It gives a word every second tick.
  reg  [31:0] rom [0:255];
  initial $readmemh("rom.hex", rom);
  reg  [31:0] rom_q;
  reg         rom_ack;
  wire        in_rom = c_addr[31:12] == 20'd0;
  always @(posedge clk) begin rom_q <= rom[c_addr[9:2]]; rom_ack <= !reset && c_req && in_rom && !rom_ack; end

  // ======== ports ========
  wire        put = port_req && port_write && port_ack, take = port_req && !port_write && port_ack;
  wire [7:0]  p = port[31:8] == 24'd0 ? port[7:0] : 8'hFF;
  // time
  reg  [6:0]  parts;             // of a microsecond
  reg  [9:0]  thousand;
  reg  [31:0] us, ms, seconds;
  reg  [9:0]  second;            // milliseconds of it
  wire        us_new = parts == MHZ - 1 || (hurry && asleep), ms_new = us_new && thousand == 10'd999;
  // timer: counts milliseconds down
  reg  [31:0] timer;
  reg  [9:0]  timer_us;
  reg         timer_on, timer_ring;
  assign      timer_due = timer_ring;
  // chance: a register that is stirred by everything that comes from outside
  reg  [31:0] chance;
  // where the kernel ends, for the kernel; written by the first program
  reg  [31:0] code_end, data_end;

  always @(posedge clk) begin
    parts <= us_new ? 7'd0 : parts + 7'd1;
    if (us_new) begin us <= us + 32'd1; thousand <= ms_new ? 10'd0 : thousand + 10'd1; end
    if (ms_new) begin ms <= ms + 32'd1; second <= second == 10'd999 ? 10'd0 : second + 10'd1; if (second == 10'd999) seconds <= seconds + 32'd1; end
    if (timer_on && us_new) begin
      timer_us <= timer_us == 10'd999 ? 10'd0 : timer_us + 10'd1;
      if (timer_us == 10'd999) begin timer <= timer - 32'd1; if (timer == 32'd1) begin timer_on <= 1'b0; timer_ring <= 1'b1; end end
    end
    if (take && p == 8'h12) timer_ring <= 1'b0;
    if (put && p == 8'h12) begin timer <= port_out; timer_us <= 10'd0; timer_on <= !port_out[31] && port_out != 32'd0; end
    chance <= {chance[30:0], chance[31] ^ chance[21] ^ chance[1] ^ chance[0] ^ event_new ^ card_in} ^ (take && p == 8'h04 ? {us[15:0], 16'd0} : 32'd0);
    text_new <= put && p == 8'h00; if (put && p == 8'h00) text <= port_out[7:0];
    if (put && p == 8'h02) test_status <= port_out;
    if (put && p == 8'h06) code_end <= port_out;
    if (put && p == 8'h07) data_end <= port_out;
    if (put && p == 8'h25) pointer <= port_out[3:0];
    again <= (put && p == 8'h01 && port_out == 32'd1) || (again && !stopped);
    if (put && p == 8'h01 && port_out != 32'd1) off <= 1'b1;
    if (reset) begin
      parts <= 7'd0; thousand <= 10'd0; us <= 32'd0; ms <= 32'd0; second <= 10'd0; seconds <= unix; timer_on <= 1'b0; timer_ring <= 1'b0; chance <= 32'h1ACE_B00C ^ unix;
      text_new <= 1'b0; off <= 1'b0; again <= 1'b0; pointer <= 4'd0; test_status <= 32'd0;
    end
    if (again) begin timer_on <= 1'b0; timer_ring <= 1'b0; end
  end

  // ---- input: a queue of 16 events. While the mouse moves, only its last place matters ----
  reg  [3:0]  ev_t [0:15];
  reg  [31:0] ev_a [0:15], ev_b [0:15], ev_c [0:15];
  reg  [3:0]  e_head, e_tail;
  reg  [4:0]  e_held;
  reg  [31:0] now_a, now_b, now_c;
  reg         e_move;            // the last one in the queue is a movement …
  reg  [31:0] e_keys;            // … with these buttons
  wire        e_take = take && p == 8'h30;
  wire        e_merge = event_type == 4'd3 && e_move && e_keys == event_c && e_held != 5'd0 && !(e_take && e_held == 5'd1);   // not into the one that is just being taken
  wire        e_put = event_new && event_type != 4'd0 && (e_merge || e_held != 5'd16);
  wire        e_some = e_held != 5'd0;
  wire [3:0]  e_place = e_merge ? e_tail - 4'd1 : e_tail;
  assign      input_due = e_held != 5'd0;
  always @(posedge clk) begin
    if (e_put) begin ev_t[e_place] <= event_type; ev_a[e_place] <= event_a; ev_b[e_place] <= event_b; ev_c[e_place] <= event_c; e_move <= event_type == 4'd3; e_keys <= event_c; if (!e_merge) e_tail <= e_tail + 4'd1; end
    if (e_take) begin now_a <= e_some ? ev_a[e_head] : 32'd0; now_b <= e_some ? ev_b[e_head] : 32'd0; now_c <= e_some ? ev_c[e_head] : 32'd0; if (e_some) e_head <= e_head + 4'd1; end
    e_held <= e_held + {4'd0, e_put && !e_merge} - {4'd0, e_take && e_some};
    if (event_new && (event_type == 4'd3 || event_type == 4'd4 || event_type == 4'd5)) begin pointer_x <= event_a[10:0]; pointer_y <= event_b[10:0]; end
    if (reset) begin e_head <= 4'd0; e_tail <= 4'd0; e_held <= 5'd0; e_move <= 1'b0; pointer_x <= 11'd320; pointer_y <= 11'd240; end
  end

  // ---- the card as disks: 0 the system, 1 the user's, 2 the card itself, with which the first program begins ----
  reg  [1:0]  disk;
  reg  [31:0] sector, d_addr, d_count, d_status;
  reg  [31:0] base0, base1, size0, size1;       // where the disks lie on the card (ports 47 and 46, written by the first program)
  wire [31:0] d_base = disk == 2'd0 ? base0 : disk == 2'd1 ? base1 : 32'd0, d_size = disk == 2'd0 ? size0 : disk == 2'd1 ? size1 : 32'hFFFF_FFFF;
  // ---- the picture ----
  reg  [31:0] fb;
  reg  [31:0] rect;

  // Some commands take a while; the processor waits for them at its port.
  localparam IDLE = 3'd0, CARD = 3'd1, FETCH = 3'd2, STORE = 3'd3, NEXT = 3'd4, PAINT = 3'd5, FINISHED = 3'd6;
  reg  [2:0]  job;
  wire        slow = port_write && (p == 8'h44 || p == 8'h24);
  assign      port_ack = port_req && (slow ? job == FINISHED : 1'b1);
  assign      stale = p == 8'h44;
  wire        p_done;            // the picture is copied

  // disk: a sector goes through `box`. The address in memory may be any number, so the words have to be cut and joined
  reg  [31:0] box [0:127];
  reg  [6:0]  box_in;
  reg  [7:0]  word;              // of the 128 or 129 words in memory
  reg  [31:0] before;
  wire [1:0]  odd = d_addr[1:0];
  wire [31:0] box_q = word[7] ? 32'd0 : box[word[6:0]];
  wire [7:0]  final = {1'b1, 7'd0} - {7'd0, odd == 2'd0};       // number of the last word
  wire [63:0] pair_w = {box_q, before}, pair_r = {rdata, before};
  wire [31:0] d_wdata = odd == 2'd0 ? box_q : odd == 2'd1 ? pair_w[55:24] : odd == 2'd2 ? pair_w[47:16] : pair_w[39:8];
  wire [31:0] d_joined = odd == 2'd0 ? rdata : odd == 2'd1 ? pair_r[39:8] : odd == 2'd2 ? pair_r[47:16] : pair_r[55:24];
  wire [3:0]  d_wstrb = word == 8'd0 ? 4'hF << odd : word == 8'd128 ? ~(4'hF << odd) : 4'hF;
  wire        d_req = job == FETCH || job == STORE;
  wire [31:2] d_at = d_addr[31:2] + {22'd0, word};
  wire [7:0]  d_rest = final - word;
  wire [2:0]  d_room = ~d_at[4:2];
  wire [5:0]  d_more = d_rest < {5'd0, d_room} ? d_rest[5:0] : {3'd0, d_room};
  wire        d_ack;
  wire        d_write = port_out == 32'd2;
  assign at_rest = job == IDLE;
  assign card_go = job == CARD;
  assign card_write = d_write;
  assign card_sector = d_base + sector;
  assign card_wdata = box[card_out_at];
  always @(posedge clk) begin
    if (put) case (p)
      8'h40: disk <= port_out[1:0];
      8'h41: sector <= port_out;
      8'h42: d_addr <= {port_out[31:16] - 16'd1, port_out[15:0]};
      8'h43: d_count <= port_out;
      8'h46: if (disk[0]) size1 <= port_out; else size0 <= port_out;
      8'h47: if (disk[0]) base1 <= port_out; else base0 <= port_out;
      8'h22: fb <= {port_out[31:16] - 16'd1, port_out[15:0]};
      8'h23: rect <= port_out;
      default: ;
    endcase
    if (card_in && job == CARD) begin box[box_in] <= card_rdata; box_in <= box_in + 7'd1; end
    if (job == FETCH && d_ack && (odd == 2'd0 || word != 8'd0)) box[word[6:0] - {6'd0, odd != 2'd0}] <= d_joined;
    if (d_ack) before <= job == FETCH ? rdata : box_q;
    if (stopped) job <= IDLE;
    else case (job)
      IDLE: if (port_req && slow) begin
        word <= 8'd0; box_in <= 7'd0;
        if (p == 8'h24) job <= PAINT;
        else begin
          d_status <= 32'd1;
          if (port_out == 32'd3) begin d_status <= 32'd0; job <= FINISHED; end
          else if (d_count == 32'd0) begin d_status <= 32'd0; job <= FINISHED; end
          // sensible? And does all of it lie in the memory?
          else if ((port_out != 32'd1 && port_out != 32'd2) || (d_write && disk != 2'd1) || disk == 2'd3 || d_count[31:16] != 16'd0 || sector[31] || sector + d_count > d_size || {9'd0, d_addr[31:9]} + {31'd0, d_addr[8:0] != 9'd0} + d_count > {9'd0, pages[15:0], 7'd0})
            job <= FINISHED;
          else job <= d_write ? FETCH : CARD;
        end
      end
      CARD: if (card_done) begin
        if (card_error) job <= FINISHED; else job <= d_write ? NEXT : STORE;
      end
      FETCH, STORE: if (d_ack) begin word <= word + 8'd1; if (word == final) job <= job == FETCH ? CARD : NEXT; end
      NEXT: begin
        d_addr <= d_addr + 32'd512; sector <= sector + 32'd1; d_count <= d_count - 32'd1; word <= 8'd0; box_in <= 7'd0;
        if (d_count == 32'd1) begin d_status <= 32'd0; job <= FINISHED; end else job <= d_write ? FETCH : CARD;
      end
      PAINT: if (p_done) job <= FINISHED;
      FINISHED: job <= IDLE;
      default: ;
    endcase
  end

  always @* case (p)
    8'h02: port_in = test_status;
    8'h03: port_in = {pages[15:0], 16'd0};
    8'h04: port_in = chance;
    8'h06: port_in = code_end;
    8'h07: port_in = data_end;
    8'h10: port_in = ms;
    8'h11: port_in = us;
    8'h13: port_in = seconds;
    8'h14: port_in = zone;
    8'h20: port_in = W;
    8'h21: port_in = H;
    8'h30: port_in = e_some ? {28'd0, ev_t[e_head]} : 32'd0;
    8'h31: port_in = now_a;
    8'h32: port_in = now_b;
    8'h33: port_in = now_c;
    8'h45: port_in = d_status;
    8'h46: port_in = d_size;
    default: port_in = 32'd0;    // network, sound, clipboard, files: not there (yet)
  endcase

  // ======== from Hearth's picture to that of the screen ========
  // Pieces of 16 points: read 16 words, write 8. A point has 8 bits each for red, green and blue here, 5, 6 and 5 there. So that evenings
  // don't fall into stripes, a little is added before the rest is cut off, more or less from point to point in a pattern of 4 x 4.
  localparam P_WAIT = 2'd0, P_READ = 2'd1, P_WRITE = 2'd2;
  reg  [1:0]  paint;
  reg  [5:0]  px, px0, px1;      // piece of the row: now, first, last
  reg  [8:0]  py, py1;
  reg  [31:0] p_from, p_to;      // beginning of the row
  reg  [3:0]  pn;                // word of the piece
  reg  [31:0] piece [0:7];
  wire        p_ack;
  wire [31:0] end_x = {16'd0, rect[15:0]} + {16'd0, port_out[15:0]} + 32'd15, end_y = {16'd0, rect[31:16]} + {16'd0, port_out[31:16]};
  reg  [3:0]  grain;
  always @* case ({py[1:0], pn[1:0]})
    4'h0: grain = 4'd0;  4'h1: grain = 4'd8;  4'h2: grain = 4'd2;  4'h3: grain = 4'd10;
    4'h4: grain = 4'd12; 4'h5: grain = 4'd4;  4'h6: grain = 4'd14; 4'h7: grain = 4'd6;
    4'h8: grain = 4'd3;  4'h9: grain = 4'd11; 4'hA: grain = 4'd1;  4'hB: grain = 4'd9;
    4'hC: grain = 4'd15; 4'hD: grain = 4'd7;  4'hE: grain = 4'd13; default: grain = 4'd5;
  endcase
  function [7:0] more_of(input [7:0] c, input [2:0] g); reg [8:0] t; begin t = {1'b0, c} + {6'd0, g}; more_of = t[8] ? 8'hFF : t[7:0]; end endfunction
  wire [7:0]  red = more_of(rdata[7:0], grain[3:1]), green = more_of(rdata[15:8], {1'b0, grain[3:2]}), blue = more_of(rdata[23:16], grain[3:1]);
  wire [15:0] point = {red[7:3], green[7:2], blue[7:3]};
  assign      p_done = job == PAINT && paint == P_WAIT && py == 9'h1FF;
  always @(posedge clk) begin
    if (paint == P_READ && p_ack) begin if (pn[0]) piece[pn[3:1]][31:16] <= point; else piece[pn[3:1]][15:0] <= point; end
    if (stopped) begin paint <= P_WAIT; lit <= 1'b0; py <= 9'd0; end
    else case (paint)
      P_WAIT: if (job == IDLE && port_req && port_write && p == 8'h24) begin          // cut to the screen
        px0 <= rect[9:4]; px <= rect[9:4]; px1 <= end_x[31:4] > 28'd40 ? 6'd39 : end_x[9:4] - 6'd1; pn <= 4'd0;
        py <= rect[24:16]; py1 <= end_y > 32'd480 ? 9'd479 : end_y[8:0] - 9'd1;
        p_from <= fb + {12'd0, rect[24:16], 11'd0} + {14'd0, rect[24:16], 9'd0};
        p_to <= shown + {13'd0, rect[24:16], 10'd0} + {15'd0, rect[24:16], 8'd0};
        if (rect[15:0] >= 16'd640 || rect[31:16] >= 16'd480 || port_out[15:0] == 16'd0 || port_out[31:16] == 16'd0) py <= 9'h1FF; else begin paint <= P_READ; lit <= 1'b1; end
      end else if (job == FINISHED) py <= 9'd0;
      P_READ: if (p_ack) begin pn <= pn + 4'd1; if (pn == 4'd15) paint <= P_WRITE; end
      default: if (p_ack) begin
        pn <= pn + 4'd1;
        if (pn == 4'd7) begin
          pn <= 4'd0; px <= px + 6'd1; paint <= P_READ;
          if (px == px1) begin
            px <= px0; py <= py + 9'd1; p_from <= p_from + 32'd2560; p_to <= p_to + 32'd1280;
            if (py == py1) begin paint <= P_WAIT; py <= 9'h1FF; end
          end
        end
      end
    endcase
  end

  // ======== lines for the screen ========
  // Five pieces of 64 words. The wish comes from the part that runs with the clock of the screen, so it goes through two registers first.
  reg  [2:0]  wish;
  reg         l_busy, l_next;    // l_next: another one is wanted, after this one
  reg  [8:0]  l_at;              // word of the line, 0 to 319
  reg  [31:0] l_from;
  reg         l_half;
  wire        l_ack;
  assign      line_write = l_ack, line_at = {l_half, l_at}, line_data = rdata;
  always @(posedge clk) begin
    wish <= {wish[1:0], line_want};
    l_next <= !reset && (wish[2] != wish[1] || (l_next && l_busy));
    if (reset) begin l_busy <= 1'b0; wish <= 3'd0; end
    else if (l_next && !l_busy) begin l_busy <= 1'b1; l_at <= 9'd0; l_half <= line_number[0]; l_from <= shown + {13'd0, line_number, 10'd0} + {15'd0, line_number, 8'd0}; end
    else if (l_ack) begin l_at <= l_at + 9'd1; if (l_at == 9'd319) l_busy <= 1'b0; end
  end

  // ======== whose turn is it at the memory? ========
  // The screen can't wait, the devices make the processor wait, the processor comes last. A transfer that began is finished first.
  reg         locked;
  reg  [1:0]  owner;
  assign      c_open = locked && owner == 2'd3;
  wire        cpu_req = c_req && !in_rom && (c_open || !(again || off)), paint_req = paint != P_WAIT;
  wire [1:0]  turn = locked ? owner : l_busy ? 2'd0 : paint_req ? 2'd1 : d_req ? 2'd2 : 2'd3;
  wire [31:0] l_place = l_from + {21'd0, l_at, 2'd0}, p_place = paint == P_READ ? p_from + {20'd0, px, pn, 2'd0} : p_to + {21'd0, px, pn[2:0], 2'd0};
  assign req   = turn == 2'd0 ? l_busy : turn == 2'd1 ? paint_req : turn == 2'd2 ? d_req : cpu_req;
  assign write = turn == 2'd1 ? paint == P_WRITE : turn == 2'd2 ? job == STORE : turn == 2'd3 && c_write;
  assign addr  = turn == 2'd0 ? l_place[31:2] : turn == 2'd1 ? p_place[31:2] : turn == 2'd2 ? d_at : c_addr;
  assign more  = turn == 2'd0 ? ~l_at[5:0] : turn == 2'd1 ? (paint == P_READ ? 6'd15 : 6'd7) - {2'd0, pn} : turn == 2'd2 ? d_more : c_more;
  assign wdata = turn == 2'd1 ? piece[pn[2:0]] : turn == 2'd2 ? d_wdata : c_wdata;
  assign wstrb = turn == 2'd1 ? 4'hF : turn == 2'd2 ? d_wstrb : c_wstrb;
  assign l_ack = ack && turn == 2'd0, p_ack = ack && turn == 2'd1, d_ack = ack && turn == 2'd2;
  assign c_ack = in_rom ? rom_ack : ack && turn == 2'd3;
  assign c_rdata = in_rom ? rom_q : rdata;
  always @(posedge clk) begin locked <= !reset && req && !(ack && more == 6'd0); owner <= turn; end
endmodule
