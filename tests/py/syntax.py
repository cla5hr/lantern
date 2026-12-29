# Reads small programs, each behind a line "#--- number", and tells what is wrong with them
import os, sys, traceback, warnings
warnings.simplefilter("ignore")
text = sys.stdin.read()
for part in ("\n" + text).split("\n#--- ")[1:]:
    number, _, code = part.partition("\n")
    with open("x.py", "w", encoding="utf-8", newline="\n") as f:      # the real one looks for the line there
        f.write(code + "\n")
    try:
        compile(code + "\n", "x.py", "exec")
        print("#---", number, "fine")
    except Exception as e:
        print("#---", number)
        for line in "".join(traceback.format_exception_only(e)).splitlines():
            if line.strip(" ^") or e.end_offset != -1:                # a place without an end: only the real module traceback marks it
                print(line)
os.remove("x.py")
