# Ductus

Prepares the drawings of [Whiteboard Comics](https://github.com/Sheraff/whiteboard-comics): Illustrator exports go in, SVGs that
draw themselves come out. Every letter is made of pen strokes, and every stroke has its moment. Written in
[Blood](https://blood-lang.org), as a replacement for the script that did this in Chrome.

```sh
ductus DRAWINGS
```

It reads `source`, `alphabet` and `list.tsv` in that folder, and writes `ready`: a finished SVG of each drawing, and
`index.json` and `page.json` for the site. Everything goes to `ready.new` first, which takes the place of
`ready` in a single step when all drawings are finished.

The *ductus* of a letter is the order and direction of the strokes it is written with.

## Speed

All 194 drawings, on a Ryzen 9 9955HX:

| | With Chrome | Ductus |
|---|---|---|
| Time | 3.4 s | 0.03 s |
| Peak memory, all processes | 752 MB | 2.3 MB |

## How it works

- **Lengths** (`src/path.blood`, `src/length.blood`) are integrated along each curve.
- **Text** (`src/layout.blood`, `src/font.blood`) is set like in Illustrator, with the widths and the kerning of the font.
- **Letters** (`src/alphabet.blood`) are moved to where they cover most of the font's own. Both are compared as bitmaps with
  one bit per pixel, 64 at a time: first small, to find about where they fit, then large, to find it to a 20th of a unit.
- **The timeline and the files** are in `src/finish.blood` and `src/site.blood`.

The font is part of the program (`src/font_data.blood`), and looked up right there. Drawings are finished one at a time in
the same few buffers.

## Compared with Chrome

The script that this replaces asked Chrome where each letter starts. The answer leaves out half of the kerning and is rounded
to the pixels of a screen, so letters were up to 1.3 units from where Illustrator has them. It also compared letters with a font
that hinting had bent.

| Ink that is not where it is in the Illustrator file, at 9 times the size | |
|---|---|
| With Chrome | 137,633 square units |
| Ductus | 66,169 square units |

It is less in every one of the 184 drawings compared. The rest is there because the letters are drawn by hand: they do not have
quite the shape of the font's, wherever they are.

Everything else is the same, but for 12 lengths and times whose last digit is rounded differently. The site's own tests, which
compare pixels with the Illustrator files, pass.

## Limits

This is not a general SVG reader. It knows what Illustrator writes for these drawings, and refuses anything else with a message
instead of leaving it out: other elements and attributes, transforms on anything but text, other fonts, characters
that are not in the alphabet. The first path must be the white eraser.

## Install

```sh
npm install --save-dev "github:Sheraff/ductus#semver:^0.2.1"
```

The program is static, for Linux on x86-64 with AVX2 (2013 or later). [Releases](https://github.com/Sheraff/ductus/releases)
have it without the package.

## Build

Needs Blood 0.0.23 and Clang 16 or later (`$BLOOD_CC` if it is not on `PATH`), with its LLD for `--lto`. The result needs a CPU
with AVX2.

```sh
blood pkg fetch                                                # once, for the tests, but Blood does not build without it
blood build -o ductus                                          # needs glibc
blood build --target x86_64-linux-musl --lto full -o ductus    # static, for any Linux, as it is released; needs musl-dev
node tools/font.ts                                             # only after a change to the font
```

## Tests

```sh
blood test                           # lengths, layout, letters, files, what is refused, and whether Bloodink can animate the result
blood test -k "any path" --fuzz 60s  # looks for path data that is neither read nor refused; "any list" does the same for list.tsv
node tests/site.ts                   # all drawings, compared with the ones in whiteboard-comics
```

The last needs `ductus` to be built and whiteboard-comics to be next to this folder, or as its argument.

## License

[MIT](LICENSE.md). The font in the program, Permanent Marker by Font Diner, is under the
[Apache License 2.0](LICENSE-Permanent-Marker.txt).
