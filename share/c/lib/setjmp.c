#include <setjmp.h>
/* r: s0-s11, sp, ra, and how far the pile of arrays with worked-out lengths was in use */
extern char *__vla_top;
__attribute__((naked)) int (setjmp)(jmp_buf to)
{
    __asm__(
        "sw s0, 0(a0)\n sw s1, 4(a0)\n sw s2, 8(a0)\n sw s3, 12(a0)\n sw s4, 16(a0)\n sw s5, 20(a0)\n"
        "sw s6, 24(a0)\n sw s7, 28(a0)\n sw s8, 32(a0)\n sw s9, 36(a0)\n sw s10, 40(a0)\n sw s11, 44(a0)\n"
        "sw sp, 48(a0)\n sw ra, 52(a0)\n li t0, &__vla_top\n lw t0, 0(t0)\n sw t0, 56(a0)\n"
        "fst f8, 64(a0)\n fst f9, 72(a0)\n fst f10, 80(a0)\n fst f11, 88(a0)\n fst f12, 96(a0)\n fst f13, 104(a0)\n fst f14, 112(a0)\n fst f15, 120(a0)\n"
        "li a0, 0\n ret\n");
}
__attribute__((naked)) void longjmp(jmp_buf to, int value)
{
    __asm__(
        "lw s0, 0(a0)\n lw s1, 4(a0)\n lw s2, 8(a0)\n lw s3, 12(a0)\n lw s4, 16(a0)\n lw s5, 20(a0)\n"
        "lw s6, 24(a0)\n lw s7, 28(a0)\n lw s8, 32(a0)\n lw s9, 36(a0)\n lw s10, 40(a0)\n lw s11, 44(a0)\n"
        "lw sp, 48(a0)\n lw ra, 52(a0)\n lw t1, 56(a0)\n li t0, &__vla_top\n sw t1, 0(t0)\n"
        "fld f8, 64(a0)\n fld f9, 72(a0)\n fld f10, 80(a0)\n fld f11, 88(a0)\n fld f12, 96(a0)\n fld f13, 104(a0)\n fld f14, 112(a0)\n fld f15, 120(a0)\n"
        "mv a0, a1\n bne a1, zero, given\n li a0, 1\ngiven:\n ret\n");
}
