/* stdio.h with real files */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>
int main(void)
{
    const char *name = "files_test.tmp";
    FILE *f;
    char b[300], *line = NULL;
    size_t room = 0;
    int i, n, a, sum = 0;
    static unsigned char big[70000], back[70000];
    f = fopen("does_not_exist.tmp", "r"); printf("%d %d\n", f == NULL, errno == ENOENT);
    f = fopen(name, "w"); if (!f) return 1;
    for (i = 0; i < 1000; i++) fprintf(f, "line %d\n", i);
    fputs("last", f); printf("%ld %d\n", ftell(f), fclose(f));
    f = fopen(name, "r");
    for (n = 0; fgets(b, sizeof b, f); n++) sum += strlen(b);
    printf("%d %d %d %d\n", n, sum, feof(f), ferror(f)); printf("%s\n", b);
    rewind(f); printf("%d ", fscanf(f, "line %d\n", &a)); printf("%d ", a); fscanf(f, "line %d", &a); printf("%d\n", a);
    fseek(f, -4, SEEK_END); printf("%s ", fgets(b, 10, f)); fseek(f, 5, SEEK_SET); printf("%c ", getc(f)); fseek(f, 6, SEEK_CUR); printf("%ld %c\n", ftell(f), getc(f));
    ungetc('Z', f); printf("%c%c\n", getc(f), getc(f)); fclose(f);
    f = fopen(name, "a"); fputs("+more", f); fclose(f);
    f = fopen(name, "r+"); fseek(f, 0, SEEK_END); printf("%ld\n", ftell(f)); fseek(f, 0, SEEK_SET); fputs("LINE", f); fseek(f, 0, SEEK_CUR); printf("%s", fgets(b, 20, f)); fclose(f);
    f = fopen(name, "r"); n = 0; while (getline(&line, &room, f) != -1) n++; printf("%d %s\n", n, line); free(line); fclose(f);
    for (i = 0; i < 70000; i++) big[i] = i * 7 + (i >> 8);
    f = fopen(name, "wb"); printf("%zu ", fwrite(big, 1, 10, f)); printf("%zu ", fwrite(big + 10, 10, 6999, f)); fclose(f);
    f = fopen(name, "rb"); printf("%zu ", fread(back, 7, 3, f)); printf("%zu ", fread(back + 21, 1, 70000, f)); printf("%d %d\n", memcmp(big, back, 70000), feof(f) != 0); fclose(f);
    f = fopen(name, "w+b"); setvbuf(f, NULL, _IONBF, 0); fputc(65, f); fputc(66, f); rewind(f); a = getc(f); printf("%d %d %d\n", a, getc(f), getc(f)); fclose(f);
    printf("%d ", remove(name)); f = fopen(name, "r"); printf("%d\n", f == NULL);
    printf("%d\n", fopen(name, "q") == NULL);
    fprintf(stderr, "%s", ""); setvbuf(stdout, NULL, _IOLBF, 0); printf("done\n");
    return 0;
}
