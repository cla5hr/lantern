// Wick, the processor of Lantern, as a chip. What the instructions do is said in spec/cpu.md; this file says how they get done.
//
// An instruction goes through five rooms, one tick in each, and while one is in the second room, the next one is already in the first:
//
//   F  fetch     the word at the address `pc` comes out of the instruction cache. If the next room is taken, it waits in between
//   D  decode    what is it, which registers does it read? The values are taken from the registers, or from a room further on
//   X  execute   the sum, the comparison, the address. Slow things (dividing, floats) stay here for a while and stop what is behind them
//   M  memory    loading and storing, and everything that can go wrong: here an instruction either counts or it doesn't
//   W  write     the result goes into its register
//
// So up to five are under way at the same time, and at best one is finished per tick. Three things spoil that:
//   - an instruction needs the result of the one before, and that comes from memory only at the end of M: D waits;
//   - a jump: what was fetched after it is wrong. Jumps with a fixed target are known in D and branches backwards are guessed there (one tick
//     lost); the truth is known in X (two ticks lost if the guess was wrong);
//   - a cache doesn't have what is wanted: that room waits, and everybody behind it.
// Nothing changes a register or the memory before M is sure that all instructions before it were fine. So a trap is always exact.
module wick (
  input  wire        clk,
  input  wire        reset,
  input  wire [31:0] start,      // address of the first instruction
  input  wire [15:0] ram_pages,  // memory in steps of 64 KB
  // memory: see cache.v. Address 0 here is address 0x10000 for programs
  output wire        req,
  output wire        write,
  output wire [31:2] addr,
  output wire [5:0]  more,
  output wire [31:0] wdata,
  output wire [3:0]  wstrb,
  input  wire        ack,
  input  wire [31:0] rdata,
  // devices: port_req stays up until port_ack
  output wire        port_req,
  output wire        port_write,
  output wire [31:0] port,
  output wire [31:0] port_out,
  input  wire        port_ack,
  input  wire [31:0] port_in,
  input  wire        port_stale, // with port_ack: the device has written into the memory
  input  wire [3:0]  irq,        // interrupt lines
  output wire        asleep,
  output reg         halted,     // a trap that nobody can handle; the next four say which
  output reg  [31:0] halt_cause,
  output reg  [31:0] halt_pc,
  output reg  [31:0] halt_info,
  output reg  [31:0] halt_info2,
  // for tests: what was finished in this tick
  output reg         seen,       // an instruction, the one at seen_pc
  output reg         seen_trap,  // it ended in a trap
  output reg         seen_irq,   // or an interrupt was accepted instead; seen_pc is where the program goes on later
  output reg  [31:0] seen_pc,
  output wire [127:0] seen_why,  // for traps and interrupts: cause, pc, two numbers
  output wire        seen_int,   // it wrote this value into a register …
  output wire        seen_float, // … or this one
  output wire [4:0]  seen_reg,
  output wire [31:0] seen_y,
  output wire [63:0] seen_fy
);
  localparam ILLEGAL = 32'd1, MEMFAULT = 32'd2, DIVZERO = 32'd3, BOUNDS = 32'd4, BREAK = 32'd5, SYSCALL = 32'd6, PRIVILEGE = 32'd7;

  // ---- signals that go from a later room to an earlier one ----
  wire        flush;             // everything behind M is void
  wire        x_free, m_free;    // the room can take the next instruction at the end of this tick
  wire        x_turn;            // X says where to go on
  wire [31:0] x_target;
  reg         resync;            // start fetching at `resume`
  reg  [31:0] resume;
  wire [31:0] x_y, m_result;
  wire [63:0] x_fy, m_fresult;

  // ======== F ========
  reg         f_live;
  wire [31:0] f_pc, f_word;
  wire        f_ready, f_busy, f_forget;
  wire        d_turn;
  wire [31:0] d_target;
  wire        d_free, d_go;
  reg         b_valid;           // the waiting room between F and D: here a word stays if D is not free. So F needn't know at once
  reg  [31:0] b_pc, b_ir;        // whether D is free, which is decided very late in a tick
  wire        f_go = f_live && f_ready && !b_valid;
  wire        n_valid = b_valid || f_go;                        // the word that comes to D next
  wire [31:0] n_pc = b_valid ? b_pc : f_pc, n_ir = b_valid ? b_ir : f_word;
  wire        d_busy;
  wire        can_resync = resync && !f_busy && !d_busy;
  wire [31:0] look = resync ? resume : x_turn ? x_target : d_turn ? d_target : f_go ? f_pc + 32'd4 : f_pc;
  wire        i_req, i_ack;
  wire [31:2] i_addr;
  wire [2:0]  i_more;
  wick_fetch fetch (.clk(clk), .reset(reset), .ram_pages(ram_pages), .look(look), .live(f_live), .pc(f_pc), .word(f_word), .ready(f_ready),
    .forget(f_forget), .busy(f_busy), .req(i_req), .addr(i_addr), .more(i_more), .ack(i_ack), .rdata(rdata));

  // ======== D ========
  reg         d_valid, d_turned;
  reg  [31:0] d_pc, d_ir;
  wire [7:0]  op = d_ir[7:0];
  wire [4:0]  ra = d_ir[12:8], rb = d_ir[17:13], rc = d_ir[22:18];
  wire [31:0] imm14 = {{18{d_ir[31]}}, d_ir[31:18]};

  // What kind of instruction is it? Every line of the table in spec/cpu.md is here.
  reg         k_illegal, k_div, k_mul, k_count, k_float, k_load, k_store, k_branch, k_jump, k_call, k_reg, k_switch, k_chk, k_block, k_priv, k_li;
  reg         use1, use2, use3, usef1, usef2;    // which of the registers matter
  reg         wi, wf;            // writes R[a] / F[a]
  reg         number;            // the second value is the number in the instruction
  reg         wide_form;         // … the one with 19 bits
  reg         swap;              // a and b are compared (branches, chk): R[a] is the first value
  reg  [5:0]  fn;
  reg  [1:0]  size, scale;
  reg         extend, single;
  always @* begin
    k_illegal = 1'b0; k_div = 1'b0; k_mul = 1'b0; k_count = 1'b0; k_float = 1'b0; k_load = 1'b0; k_store = 1'b0; k_branch = 1'b0;
    k_jump = 1'b0; k_call = 1'b0; k_reg = 1'b0; k_switch = 1'b0; k_chk = 1'b0; k_block = 1'b0; k_priv = 1'b0; k_li = 1'b0;
    use1 = 1'b0; use2 = 1'b0; use3 = 1'b0; usef1 = 1'b0; usef2 = 1'b0;
    wi = 1'b0; wf = 1'b0; number = 1'b0; wide_form = 1'b0; swap = 1'b0;
    fn = op[5:0]; size = 2'd2; scale = 2'd0; extend = 1'b0; single = 1'b0;
    casez (op)
      8'h01, 8'h02, 8'h0A, 8'h0B, 8'h0C, 8'h0D, 8'h0E, 8'h0F, 8'h10, 8'h11, 8'h12, 8'h13, 8'h14, 8'h15, 8'h16, 8'h17, 8'h18:
        begin use1 = 1'b1; use2 = 1'b1; wi = 1'b1; end
      8'h03, 8'h04, 8'h05: begin use1 = 1'b1; use2 = 1'b1; wi = 1'b1; k_mul = 1'b1; end
      8'h06, 8'h07, 8'h08, 8'h09: begin use1 = 1'b1; use2 = 1'b1; wi = 1'b1; k_div = 1'b1; end
      8'h19, 8'h1A, 8'h1B: begin use1 = 1'b1; wi = 1'b1; k_count = 1'b1; end
      8'h1C, 8'h1D, 8'h1E: begin use1 = 1'b1; wi = 1'b1; end
      8'h1F: begin use1 = 1'b1; use2 = 1'b1; use3 = 1'b1; wi = 1'b1; end
      8'h2D: begin k_li = 1'b1; wi = 1'b1; fn = 6'h2C; end
      8'h2C: begin number = 1'b1; wide_form = 1'b1; wi = 1'b1; end
      8'h2?: begin               // the forms with a number: say it as the form with registers
        use1 = 1'b1; number = 1'b1; wi = 1'b1;
        case (op[3:0])
          4'h0: fn = 6'h01; 4'h1: begin fn = 6'h03; k_mul = 1'b1; end
          4'h2: fn = 6'h0A; 4'h3: fn = 6'h0B; 4'h4: fn = 6'h0C; 4'h5: fn = 6'h0D; 4'h6: fn = 6'h0E; 4'h7: fn = 6'h0F;
          4'h8: fn = 6'h13; 4'h9: fn = 6'h14; 4'hA: fn = 6'h11; 4'hB: fn = 6'h12;
          default: ;             // 2E, 2F: sgti, sgtui
        endcase
      end
      8'h30, 8'h31, 8'h32, 8'h33, 8'h34: begin use1 = 1'b1; number = 1'b1; wi = 1'b1; k_load = 1'b1; end
      8'h35, 8'h36, 8'h37: begin use1 = 1'b1; use3 = 1'b1; number = 1'b1; k_store = 1'b1; end
      8'h38, 8'h3A: begin use1 = 1'b1; number = 1'b1; wf = 1'b1; k_load = 1'b1; end
      8'h39, 8'h3B: begin use1 = 1'b1; usef1 = 1'b1; number = 1'b1; k_store = 1'b1; k_float = op[1]; end
      8'h3C, 8'h3D, 8'h3E, 8'h3F, 8'h40: begin use1 = 1'b1; use2 = 1'b1; wi = 1'b1; k_load = 1'b1; end
      8'h41, 8'h42, 8'h43: begin use1 = 1'b1; use2 = 1'b1; use3 = 1'b1; k_store = 1'b1; end
      8'h44, 8'h46: begin use1 = 1'b1; use2 = 1'b1; wf = 1'b1; k_load = 1'b1; end
      8'h45, 8'h47: begin use1 = 1'b1; use2 = 1'b1; usef1 = 1'b1; k_store = 1'b1; k_float = op[1]; end
      8'h50, 8'h51, 8'h52, 8'h53, 8'h54, 8'h55: begin use1 = 1'b1; use2 = 1'b1; swap = 1'b1; k_branch = 1'b1; end
      8'h56: k_jump = 1'b1;
      8'h57: begin k_jump = 1'b1; k_call = 1'b1; wi = 1'b1; end
      8'h58: begin use1 = 1'b1; swap = 1'b1; k_reg = 1'b1; k_call = 1'b1; wi = 1'b1; end
      8'h59, 8'h5A: begin use1 = 1'b1; swap = 1'b1; k_reg = 1'b1; end
      8'h5B: begin use1 = 1'b1; swap = 1'b1; number = 1'b1; wide_form = 1'b1; k_switch = 1'b1; end
      8'h60, 8'h61, 8'h62, 8'h63, 8'h64, 8'h65: begin usef1 = 1'b1; usef2 = 1'b1; wf = 1'b1; k_float = 1'b1; end
      8'h66, 8'h67, 8'h68, 8'h69, 8'h6A, 8'h6B, 8'h6C, 8'h6D, 8'h6E: begin usef1 = 1'b1; wf = 1'b1; k_float = 1'b1; end
      8'h70, 8'h71, 8'h72: begin usef1 = 1'b1; usef2 = 1'b1; wi = 1'b1; k_float = 1'b1; end
      8'h73, 8'h74: begin use1 = 1'b1; wf = 1'b1; k_float = 1'b1; end
      8'h75, 8'h76, 8'h77, 8'h78, 8'h79: begin usef1 = 1'b1; wi = 1'b1; k_float = 1'b1; end
      8'h7A: begin use1 = 1'b1; use2 = 1'b1; wf = 1'b1; k_float = 1'b1; end
      8'h80: begin use1 = 1'b1; use2 = 1'b1; use3 = 1'b1; swap = 1'b1; k_chk = 1'b1; end
      8'h81, 8'h82, 8'h83: begin use1 = 1'b1; use2 = 1'b1; use3 = 1'b1; k_block = 1'b1; end
      8'h90, 8'h91, 8'h99: ;     // sys, brk, hint
      8'h92, 8'h93, 8'h98: k_priv = 1'b1;
      8'h94: begin use1 = 1'b1; number = 1'b1; wi = 1'b1; k_priv = 1'b1; end
      8'h95: begin use1 = 1'b1; use3 = 1'b1; number = 1'b1; k_priv = 1'b1; end
      8'h96: begin wi = 1'b1; k_priv = 1'b1; end
      8'h97: begin use3 = 1'b1; k_priv = 1'b1; end
      default: k_illegal = 1'b1;
    endcase
    // sizes of loads and stores: lw lh lhu lb lbu sw sh sb fld fst flw fsw, and the same with an index
    case (op)
      8'h31, 8'h32, 8'h36: size = 2'd1;
      8'h33, 8'h34, 8'h37, 8'h3F, 8'h40, 8'h43: size = 2'd0;
      8'h3D, 8'h3E, 8'h42: begin size = 2'd1; scale = 2'd1; end
      8'h3C, 8'h41, 8'h46, 8'h47: scale = 2'd2;
      8'h38, 8'h39: size = 2'd3;
      8'h44, 8'h45: begin size = 2'd3; scale = 2'd3; end
      default: ;
    endcase
    extend = op == 8'h31 || op == 8'h33 || op == 8'h3D || op == 8'h3F;
    single = op == 8'h3A || op == 8'h46;
  end

  // The registers. Three values can be read at once, one written. Register 0 is never written and always read as 0.
  reg  [31:0] regs [0:31];
  reg  [63:0] fregs [0:15];
  wire [4:0]  n1 = op == 8'h5A ? 5'd31 : swap ? ra : rb;
  wire [4:0]  n2 = swap ? rb : rc;
  wire [4:0]  n3 = op == 8'h1F ? d_ir[27:23] : ra;
  wire [3:0]  m1 = k_store ? ra[3:0] : rb[3:0], m2 = rc[3:0];
  wire [4:0]  d_rd = k_call ? 5'd31 : ra;

  // Is the newest value of a register still on its way? The nearest room counts.
  reg         x_valid, x_wi, x_wf, x_late, x_flate;
  reg  [4:0]  x_rd;
  reg         m_valid, m_wi, m_wf, m_late, m_single;
  reg  [4:0]  m_rd;
  reg         w_wi, w_wf, w_single;
  reg  [4:0]  w_rd;
  reg  [31:0] w_y;
  reg  [63:0] w_raw;
  wire [63:0] w_fy;
  wire        m_done;
  wire x1 = x_valid && x_wi && x_rd == n1, x2 = x_valid && x_wi && x_rd == n2, x3 = x_valid && x_wi && x_rd == n3;
  wire y1 = m_valid && m_wi && m_rd == n1, y2 = m_valid && m_wi && m_rd == n2, y3 = m_valid && m_wi && m_rd == n3;
  wire [31:0] v1 = n1 == 5'd0 ? 32'd0 : x1 ? x_y : y1 ? m_result : w_wi && w_rd == n1 ? w_y : regs[n1];
  wire [31:0] v2 = n2 == 5'd0 ? 32'd0 : x2 ? x_y : y2 ? m_result : w_wi && w_rd == n2 ? w_y : regs[n2];
  wire [31:0] v3 = n3 == 5'd0 ? 32'd0 : x3 ? x_y : y3 ? m_result : w_wi && w_rd == n3 ? w_y : regs[n3];
  wire late1 = x1 ? x_late : y1 && m_late && !m_done, late2 = x2 ? x_late : y2 && m_late && !m_done, late3 = x3 ? x_late : y3 && m_late && !m_done;
  wire fx1 = x_valid && x_wf && x_rd[3:0] == m1, fx2 = x_valid && x_wf && x_rd[3:0] == m2;
  wire fy1 = m_valid && m_wf && m_rd[3:0] == m1, fy2 = m_valid && m_wf && m_rd[3:0] == m2;
  wire [63:0] fv1 = fx1 ? x_fy : fy1 ? m_fresult : w_wf && w_rd[3:0] == m1 ? w_fy : fregs[m1];
  wire [63:0] fv2 = fx2 ? x_fy : fy2 ? m_fresult : w_wf && w_rd[3:0] == m2 ? w_fy : fregs[m2];
  wire flate1 = fx1 ? x_flate : fy1 && m_late && (m_single || !m_done), flate2 = fx2 ? x_flate : fy2 && m_late && (m_single || !m_done);
  wire d_wait = (use1 && late1) || (use2 && late2) || (use3 && late3) || (usef1 && flate1) || (usef2 && flate2);

  // Where jumps go. A branch backwards is taken more often than not: loops.
  wire        d_guess = k_jump || (k_branch && d_ir[31]);
  assign      d_target = d_pc + (k_switch ? 32'd4 : k_jump ? {{6{d_ir[31]}}, d_ir[31:8], 2'd0} : {{16{d_ir[31]}}, d_ir[31:18], 2'd0});
  assign      d_go = d_valid && !d_wait && x_free && !(k_li && !n_valid);
  assign      d_free = !d_valid || d_go;
  assign      d_turn = d_valid && d_guess && !d_turned;         // at once, even if the jump itself has to wait here

  // ======== X ========
  reg  [31:0] x_pc, x_ir, x_1, x_2, x_3, x_to;
  reg  [63:0] x_f1, x_f2;
  reg  [5:0]  x_fn;
  reg  [1:0]  x_size, x_scale;
  reg         x_extend, x_single, x_guess, x_unknown;
  reg         x_div, x_mul, x_count, x_float, x_load, x_store, x_branch, x_jump, x_call, x_reg, x_switch, x_chk, x_block, x_priv, x_fstore;
  wire [7:0]  x_op = x_ir[7:0];
  wire [31:0] alu_y, div_y, float_y;
  wire        eq, lt, ltu, div_done, float_done;
  wick_alu alu (.fn(x_fn), .a(x_1), .b(x_2), .d(x_3), .y(alu_y), .eq(eq), .lt(lt), .ltu(ltu));
  wire        zero = x_div && x_2 == 32'd0;
  wire        x_go;
  wick_div div (.clk(clk), .reset(reset), .go(x_valid && x_div && !zero), .taken(x_go), .is_signed(!x_fn[0]), .want_rest(x_fn[3]), .a(x_1), .b(x_2), .done(div_done), .y(div_y));
  wick_float float (.clk(clk), .reset(reset), .go(x_valid && x_float), .taken(x_go), .op(x_op), .a(x_f1), .b(x_f2), .ia(x_1), .ib(x_2), .done(float_done), .y(x_fy), .iy(float_y));

  wire        inside = x_switch && ltu;                         // the case is one of the table
  wire [31:0] ea = (x_switch ? x_to : x_1) + ((x_switch && inside ? x_1 : x_2) << x_scale);
  wire        taken = x_branch && ((x_fn[2:1] == 2'd0 ? eq : x_fn[2:1] == 2'd1 ? lt : ltu) != x_fn[0]);
  wire [31:0] x_after = x_pc + 32'd4 + {29'd0, x_op == 8'h2D, 2'd0};
  wire [31:0] x_next = x_reg ? {x_1[31:2], x_1[1:0] & {2{x_call}}} : x_switch ? ea : taken || x_jump ? x_to : x_after;
  assign      x_target = x_next;
  assign      x_y = x_call ? x_after : x_div ? div_y : x_float ? float_y : alu_y;
  wire        astray = x_reg && x_call && (x_1[3:0] != 4'd0 || x_1 >= 32'h0081_0000);
  wire        x_bad = x_unknown || zero || (x_chk && !ltu) || astray || x_op == 8'h90 || x_op == 8'h91;
  wire [31:0] x_cause = x_unknown ? ILLEGAL : zero ? DIVZERO : x_chk ? BOUNDS : astray ? MEMFAULT : x_op == 8'h90 ? SYSCALL : BREAK;
  wire        x_done = zero || ((!x_div || div_done) && (!x_float || float_done));
  reg         m_store;
  assign      x_go = x_valid && x_done && m_free && !((x_load || inside) && m_valid && m_store);   // M is just writing into the drawers
  assign      x_free = !x_valid || x_go;
  reg         x_turned;
  assign      x_turn = x_valid && !x_turned && (x_reg || (x_switch && !inside) || (x_branch && taken != x_guess));
  wire        back = $signed(x_next) <= $signed(x_pc);

  // ======== M ========
  reg  [31:0] m_pc, m_ir, m_next, m_y, m_ea;
  reg  [63:0] m_data;
  reg  [31:0] m_cause;
  reg  [1:0]  m_size;
  reg         m_first, m_extend, m_bad, m_astray, m_load, m_mul, m_count, m_switch, m_block, m_priv, m_point;
  wire [7:0]  m_op = m_ir[7:0];

  // system registers
  reg  [31:0] status = 32'd0, estatus, epc, cause, einfo, einfo2, evec, scr0, scr1, scr2, scr3;
  reg         window;            // the last instruction was one after which an interrupt may come
  reg         trapping;          // a trap was found in the tick before …
  reg  [31:0] t_cause, t_pc, t_info, t_info2;    // … this one

  wire        take_irq = window && status[0] && irq != 4'd0 && (!m_valid || m_first) && !trapping;
  wire        m_act = m_valid && !take_irq;
  wire        forbidden = m_priv && status[1];
  // Is the address in the memory? What takes long was found out in X already: is the page outside, or are these the last 8 bytes? Those need a closer look
  reg         m_outside, m_brink;
  wire [3:0]  m_last = {1'b0, m_ea[2:0]} + (4'd1 << m_size);
  wire        nowhere = (m_load || m_store) && (m_outside || (m_brink && m_last > 4'd8));
  wire        block_done, block_bad;
  wire [31:0] block_at;
  wire        plain = !m_bad && !forbidden && !nowhere;
  wire        m_trap = m_act && (m_bad || forbidden || (nowhere && !m_switch) || (block_done && block_bad));

  wire        is_eret = m_priv && m_op == 8'h92, is_wfi = m_priv && m_op == 8'h93, is_in = m_priv && m_op == 8'h94, is_out = m_priv && m_op == 8'h95;
  wire        is_rds = m_priv && m_op == 8'h96, is_wrs = m_priv && m_op == 8'h97, is_fence = m_priv && m_op == 8'h98;
  wire        d_done, d_empty;
  assign      port_req = m_act && !m_bad && !forbidden && (is_in || is_out) && d_empty && !m_first;
  assign      port_write = is_out;
  assign      port = m_ea;
  assign      port_out = m_data[31:0];
  assign      f_forget = m_act && plain && is_fence && (m_first || !d_empty);       // and again until the last store has arrived
  assign      asleep = m_valid && is_wfi && plain;
  wire        ready = m_load || m_store ? d_done || (nowhere && m_switch) : m_block ? block_done : is_in || is_out ? port_req && port_ack : is_wfi ? irq != 4'd0 : is_fence ? !m_first && !f_busy && d_empty : 1'b1;
  assign      m_done = m_act && !m_trap && ready;
  assign      m_free = !m_valid || m_done;
  assign      flush = m_trap || take_irq || (m_done && (is_eret || is_fence || m_switch));

  wire [63:0] loaded;
  wire        d_req, d_ack, q_req, q_ack, q_more, b_req, b_ack, b_write, b_drop;
  wire [31:2] d_addr, q_addr, b_addr;
  wire [2:0]  d_more;
  wire [5:0]  b_more;
  wire [31:0] q_data, b_data;
  wire [3:0]  q_strb, b_strb;
  wire [13:5] b_line;
  wick_data data (.clk(clk), .reset(reset), .look(ea), .next(m_free), .load(m_act && m_load && plain), .store(m_act && m_store && plain), .ea(m_ea), .size(m_size), .extend(m_extend),
    .sdata(m_data), .done(d_done), .ldata(loaded), .forget(port_req && port_ack && port_stale), .drop(b_drop), .drop_line(b_line), .busy(d_busy),
    .want_empty(m_block || m_priv), .empty(d_empty), .r_req(d_req), .r_addr(d_addr), .r_more(d_more), .r_ack(d_ack), .rdata(rdata),
    .w_req(q_req), .w_addr(q_addr), .w_more(q_more), .w_data(q_data), .w_strb(q_strb), .w_ack(q_ack));
  wick_block block (.clk(clk), .reset(reset), .ram_pages(ram_pages), .go(m_act && m_block && d_empty && !m_first), .kind(m_op[1:0]), .to(m_data[31:0]), .from(m_ea), .count(m_data[63:32]),
    .done(block_done), .bad(block_bad), .bad_at(block_at), .drop(b_drop), .drop_line(b_line), .req(b_req), .write(b_write), .addr(b_addr), .more(b_more),
    .wdata(b_data), .wstrb(b_strb), .ack(b_ack), .rdata(rdata));

  // results that are there only at the end of M
  wire [31:0] mul_y;
  wire [5:0]  count_y;
  wick_mul mul (.clk(clk), .go(x_go), .is_signed(x_fn[2:0] == 3'd4), .want_high(x_fn[2]), .a(x_1), .b(x_2), .y(mul_y));
  wick_count counter (.fn(m_op[1:0]), .a(m_ea), .y(count_y));
  reg  [31:0] sys_y;
  always @* case (m_ir[16:13])
    4'd0: sys_y = status;
    4'd1: sys_y = estatus;
    4'd2: sys_y = epc;
    4'd3: sys_y = cause;
    4'd4: sys_y = einfo;
    4'd5: sys_y = einfo2;
    4'd6: sys_y = evec;
    4'd7: sys_y = scr0;
    4'd8: sys_y = scr1;
    4'd9: sys_y = scr2;
    4'd10: sys_y = scr3;
    4'd11: sys_y = {28'd0, irq};
    default: sys_y = 32'd0;
  endcase
  assign m_result = !m_late ? m_y : m_load ? loaded[31:0] : m_mul ? mul_y : m_count ? {26'd0, count_y} : is_in ? port_in : sys_y;
  assign m_fresult = m_load ? loaded : m_data;

  // ======== W ========
  // A float of 32 bits becomes one of 64 on its way into the register.
  wire [63:0] widened;
  wick_widen widen (.a(w_raw[31:0]), .y(widened));
  assign w_fy = w_single ? widened : w_raw;
  assign seen_why = {t_cause, t_pc, t_info, t_info2};
  assign seen_int = w_wi, seen_float = w_wf, seen_reg = w_rd, seen_y = w_y, seen_fy = w_fy;

  // ======== what happens when the clock ticks ========
  reg        turning;            // a switch has its number and has to add it up
  reg [31:0] turn_pc, turn_by;
  wire [31:0] turn_to = turn_pc + turn_by;
  always @(posedge clk) begin
    // F -> D, or into the waiting room
    if (d_free) begin d_pc <= n_pc; d_ir <= n_ir; end
    if (!b_valid) begin b_pc <= f_pc; b_ir <= f_word; end
    if (reset || flush || x_turn) begin d_valid <= 1'b0; b_valid <= 1'b0; end
    else if (d_turn) begin d_valid <= !d_go; b_valid <= 1'b0; end                       // what came after the jump is void
    else if (d_go && k_li) begin d_valid <= 1'b0; b_valid <= 1'b0; end                  // it was the number
    else begin if (d_free) d_valid <= n_valid; b_valid <= n_valid && !d_free; end
    d_turned <= !d_free && (d_turned || d_turn); x_turned <= !x_free && (x_turned || x_turn);
    if (reset || flush) f_live <= 1'b0; else if (can_resync) f_live <= 1'b1;

    // D -> X
    if (x_free) begin
      x_pc <= d_pc; x_ir <= d_ir; x_1 <= v1; x_3 <= v3; x_f1 <= fv1; x_f2 <= fv2; x_to <= d_target; x_guess <= d_guess;
      x_2 <= k_li ? n_ir : !number ? v2 : !wide_form ? imm14 : k_switch ? {13'd0, d_ir[31:13]} : {{13{d_ir[31]}}, d_ir[31:13]};
      x_fn <= fn; x_size <= size; x_scale <= k_switch ? 2'd2 : scale; x_extend <= extend; x_single <= single; x_rd <= d_rd; x_unknown <= k_illegal;
      x_wi <= wi && d_rd != 5'd0; x_wf <= wf; x_late <= k_load || k_mul || k_count || k_priv; x_flate <= k_load;
      x_fstore <= k_store && usef1; x_div <= k_div; x_mul <= k_mul; x_count <= k_count; x_float <= k_float; x_load <= k_load; x_store <= k_store; x_branch <= k_branch; x_jump <= k_jump;
      x_call <= k_call; x_reg <= k_reg; x_switch <= k_switch; x_chk <= k_chk; x_block <= k_block; x_priv <= k_priv;
    end
    if (reset || flush) x_valid <= 1'b0; else if (x_free) x_valid <= d_go && !x_turn;

    // X -> M
    if (m_free) begin
      m_pc <= x_pc; m_ir <= x_ir; m_next <= x_next; m_y <= x_y; m_ea <= x_block || x_count ? x_1 : ea; m_size <= x_size; m_extend <= x_extend; m_single <= x_single;
      m_outside <= ea[31:16] == 16'd0 || ea[31:16] > ram_pages; m_brink <= ea[31:3] == {ram_pages, 13'h1FFF};
      m_data <= x_float ? x_fy : x_fstore ? x_f1 : {x_2, x_3};
      m_rd <= x_rd; m_wi <= x_wi; m_wf <= x_wf; m_late <= x_late; m_load <= x_load || inside; m_store <= x_store; m_mul <= x_mul; m_count <= x_count;
      m_switch <= inside; m_block <= x_block; m_priv <= x_priv; m_bad <= x_bad; m_astray <= astray; m_cause <= x_cause;
      m_point <= x_call || x_reg || ((taken || x_jump) && back) || (x_priv && x_op != 8'h94 && x_op != 8'h96);
    end
    if (reset || flush) m_valid <= 1'b0; else if (m_free) m_valid <= x_go;
    m_first <= m_free;

    // M -> W: here it counts
    w_wi <= !reset && m_wi && (m_done || (m_trap && m_astray)); w_wf <= !reset && m_wf && m_done; w_rd <= m_rd; w_single <= m_load && m_single;
    w_y <= m_result; w_raw <= m_fresult;
    if (w_wi && !reset) regs[w_rd] <= w_y;
    if (w_wf && !reset) fregs[w_rd[3:0]] <= w_fy;
    seen <= !reset && (m_done || m_trap); seen_trap <= m_trap; seen_irq <= !reset && take_irq; seen_pc <= take_irq ? resume : m_pc;

    // jumps that are known late, and interrupts: from the first tick of the next instruction on it is too late for them
    resync <= 1'b0; turning <= 1'b0; trapping <= 1'b0;
    if (resync && !can_resync) resync <= 1'b1;
    if (m_act) window <= 1'b0;
    if (m_done) begin
      if (m_point) begin window <= 1'b1; resume <= m_next; end
      if (is_eret) begin status <= estatus; resume <= {epc[31:2], 2'd0}; resync <= 1'b1; end
      if (is_fence) resync <= 1'b1;
      if (m_switch) begin turning <= 1'b1; turn_pc <= nowhere ? 32'd0 : m_pc; turn_by <= nowhere ? 32'd0 : loaded[31:0]; end
      if (is_wrs) case (m_ir[16:13])
        4'd0: status <= m_data[31:0];
        4'd1: estatus <= m_data[31:0];
        4'd2: epc <= m_data[31:0];
        4'd3: cause <= m_data[31:0];
        4'd4: einfo <= m_data[31:0];
        4'd5: einfo2 <= m_data[31:0];
        4'd6: evec <= m_data[31:0];
        4'd7: scr0 <= m_data[31:0];
        4'd8: scr1 <= m_data[31:0];
        4'd9: scr2 <= m_data[31:0];
        4'd10: scr3 <= m_data[31:0];
        default: ;
      endcase
    end
    if (turning) begin resume <= {turn_to[31:2], 2'd0}; resync <= 1'b1; window <= $signed(turn_to) <= $signed(turn_pc); end

    // traps, in two ticks: collect what is to be told, then jump
    if (m_trap || take_irq) begin
      trapping <= 1'b1; window <= 1'b0; resync <= 1'b0;
      t_cause <= take_irq ? {27'd0, 3'b100, irq[0] ? 2'd0 : irq[1] ? 2'd1 : irq[2] ? 2'd2 : 2'd3} : forbidden ? PRIVILEGE : m_bad ? m_cause : MEMFAULT;
      t_pc    <= take_irq ? resume : m_astray || (m_bad && m_cause == SYSCALL) ? m_next : m_pc;
      t_info  <= take_irq ? 32'd0 : forbidden || (m_bad && m_cause == ILLEGAL) ? m_ir : m_astray ? m_next : m_block ? block_at : nowhere ? m_ea :
                 m_cause == BOUNDS ? m_data[31:0] : m_cause == DIVZERO ? 32'd0 : {{8{m_ir[31]}}, m_ir[31:8]};
      t_info2 <= !take_irq && m_bad && m_cause == BOUNDS ? m_data[63:32] : 32'd0;
    end
    if (trapping) begin
      if (evec == 32'd0 || (!t_cause[4] && status == 32'd0 && t_pc == evec)) begin
        halted <= 1'b1; halt_cause <= t_cause; halt_pc <= t_pc; halt_info <= t_info; halt_info2 <= t_info2;
      end else begin
        estatus <= status; status <= 32'd0; epc <= t_pc; cause <= t_cause; einfo <= t_info; einfo2 <= t_info2;
        resume <= evec; resync <= 1'b1;
      end
    end
    if (reset) begin
      status <= 32'd0; evec <= 32'd0; window <= 1'b0; halted <= 1'b0; turning <= 1'b0; trapping <= 1'b0; resume <= start; resync <= 1'b1;
    end
  end

  // ======== who may use the way to the memory ========
  // The queue of the stores first, so that whoever reads afterwards reads what was written. A transfer that began is finished first.
  reg        locked;
  reg  [1:0] owner;
  wire [1:0] turn = locked ? owner : q_req ? 2'd0 : d_req ? 2'd1 : b_req ? 2'd2 : 2'd3;
  assign req   = turn == 2'd0 ? q_req : turn == 2'd1 ? d_req : turn == 2'd2 ? b_req : i_req;
  assign write = turn == 2'd0 || (turn == 2'd2 && b_write);
  assign addr  = turn == 2'd0 ? q_addr : turn == 2'd1 ? d_addr : turn == 2'd2 ? b_addr : i_addr;
  assign more  = turn == 2'd0 ? {5'd0, q_more} : turn == 2'd1 ? {3'd0, d_more} : turn == 2'd2 ? b_more : {3'd0, i_more};
  assign wdata = turn == 2'd0 ? q_data : b_data;
  assign wstrb = turn == 2'd0 ? q_strb : b_strb;
  assign q_ack = ack && turn == 2'd0;
  assign d_ack = ack && turn == 2'd1;
  assign b_ack = ack && turn == 2'd2;
  assign i_ack = ack && turn == 2'd3;
  always @(posedge clk) begin locked <= !reset && req && !(ack && more == 6'd0); owner <= turn; end
endmodule
