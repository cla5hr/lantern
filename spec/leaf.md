# .leaf: the texts of Writer

`apps/writer/leaf.tlw` writes and reads them. The front of a file is text that anybody can read, line by line; behind it lie the
pictures, byte for byte as they came. A program that only wants the words takes the lines that begin with `: `
(`lib/finder.tlw` does so).

```
LEAF 1
text 204 e9dcf7ec
page a4 edges=7200,6800,7200,6800 numbers=below not-first
look text face=serif size=1150 align=left line=145 after=700
p title
: The Lighthouse
hand 1 bold
p text list=dots
: a lamp and oil
+ 2 0 4 1 8 0
```

* Line 1: `LEAF` and the version. A larger one is refused ("a newer Writer has made this file"); nothing is guessed.
* Line 2: `text`, the number of bytes of all lines that follow, and their CRC-32 in hex. After these bytes the pictures begin.
* Then one thing per line: a word that says what it is, then flags and `key=value`, with one space between. Unknown words, flags and keys are skipped.
* UTF-8, lines end with byte 10. Lengths are hundredths of a point (7200 is an inch), colours `rrggbb`.

## Lines
| Line | Means |
|---|---|
| `from PATH` | only in rescue copies: the file this text belongs to, or its name if it has none yet |
| `page a4` or `page letter` | the paper. `wide`: lying. `edges=top,right,bottom,left`. `numbers=none`, `below`, `right`, `above`. `not-first`: no number, head and foot on the first page |
| `head TEXT`, `foot TEXT` | what stands on each page, `left \| middle \| right`; `#` is the number of the page |
| `look KIND …` | how one kind of paragraph looks: `face=plain`, `serif` or `machine`, `size=`, `bold`, `italic`, `ink=`, `align=`, `line=` (percent of the size), `before=`, `after=`, `left=`, `right=`, `first=` |
| `hand N …` | a way to write, used by its number: `bold thin italic upright under strike up down`, `face= size= ink= mark=`, `thing=N` with `w= h=` for a picture, and last `link=` up to the end of the line |
| `picture N w= h= bytes= crc= alt=` | a picture of w by h points of its own; its bytes lie behind the text, in the order of these lines. `alt=` goes to the end of the line |
| `note N` | a footnote; the next `: ` and `+ ` belong to it |
| `table N widths=…` | the widths of the columns in thousandths. `head`: the first row is one; `bare`: without lines |
| `p KIND …` | a paragraph: see below |
| `: TEXT` | what stands in it. A new line inside a paragraph is U+2028; a picture or a note is U+FFFC, whose hand says which |
| `+ BYTES HAND …` | which parts of the text have which hand, in order; 0 is none. Left out if all of it is 0 |

Kinds: `text title subtitle head1 head2 head3 quote code small`. Of a paragraph: `align=left`, `middle`, `right` or `full`; `list=dots`,
`numbers`, `box` or `ticked`, with `level=` from 0 and `start=`; `line=`; `fresh`: begins a page; `way=left` or `right` if the letters don't
decide it; `cell=TABLE,ROW,COLUMN`; `contents`: the table of contents stands here; `rule`: a line across.

What a hand, a note, a picture or a table is comes before the first paragraph that uses it.

## A file is a stranger's
* What comes out of `leaf_read` is always a text in order: numbers are brought within their limits, tables without holes, no paragraph
  that belongs nowhere, at least one paragraph, at most 400,000 (`script_mend`).
* Links are taken only if they begin with `http://`, `https://`, `mailto:`, `/home/` or `#`.
* Pictures are kept if they begin like a PNG, JPEG or GIF, and unpacked only when they are drawn.
* If something is missing or a sum is wrong, what could be read is shown, Writer says so, and saving asks for a new name: the damaged file stays.

## So that nothing is lost
* Saving writes a second file and puts it in the place of the first in one step (`file_write`): after a power cut or on a full disk the old one is whole.
* While there are changes, a copy lies in `/home/.writer/rescue-TIME-PROCESS.leaf`, a few seconds old at most (a minute, if there is more than 20 MB of pictures).
  It goes away when the text is saved or thrown away by the user. A Writer that starts and finds one whose process is gone offers it.
* If another program has written to the open file, Writer reads it again, or asks if there are changes of its own.

## Other formats
| | read | written | what gets lost |
|---|---|---|---|
| `.docx` (`docx.tlw`) | yes | yes | drawings, comments; text boxes and tables inside of tables become paragraphs; changes that were tracked are taken as accepted |
| web page (`web.tlw`) | yes | yes, as one file | pages, head and foot; what scripts would do |
| Markdown (`mark.tlw`) | yes | yes, pictures beside it | colours, sizes, alignment outside of tables |
| plain text (`plain.tlw`) | yes | yes | everything but the words |
| PDF (`pdf.tlw`) | no | yes | nothing; the letters are inside, as shapes and as text that can be searched |

All readers have limits: 200,000 paragraphs, 40 MB for one part of a `.docx` and 120 MB for all of them, 60 MB of pictures, a bounded amount of
looking ahead in Markdown. Nothing is ever fetched from the internet: pictures that are only an address are left out, and Writer says how many there were.

Tests: `tests/os/writer_script.tlw`, `writer_sheet.tlw`, `writer_leaf.tlw`, `writer_pdf.tlw`, `writer_foreign.tlw` with the `.test.js` beside
them, `writer_floods.test.js` (files made to take all time and memory), `writer_mouse.test.js`, `writer_window.test.js` (senseless keys and clicks), `apps_writer.test.js` (the whole system).
