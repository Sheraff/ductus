# Ductus

Prepares the drawings of [Whiteboard Comics](https://github.com/Sheraff/whiteboard-comics): Illustrator exports go in, SVGs that
draw themselves come out. Every letter is made of pen strokes, and every stroke has its moment. Written in
[Blood](https://blood-lang.org), as a replacement for the script that did this in Chrome.

```sh
ductus DRAWINGS
```

It reads `source`, `alphabet` and `list.tsv` in that folder, and writes `ready`: a finished SVG of each drawing, and
`index.json` and `page.json` for the site. Everything goes to `ready.new` first, which takes the place of
`ready` when all drawings are finished.

The *ductus* of a letter is the order and direction of the strokes it is written with.

## Speed

All 194 drawings, on a Ryzen 9 9955HX:

| | With Chrome | Ductus |
|---|---|---|
| Time | 3.4 s | 0.04 s |
| Peak memory, all processes | 752 MB | 2.3 MB |

## How it works

- **Lengths** (`src/length.blood`) are integrated along each curve.
- **Text** (`src/layout.blood`, `src/font.blood`) is where Chrome 159 puts it, down to how it cuts font sizes to hundredths of
  a pixel, splits the kerning of a pair between both letters, and snaps them to 64ths of a pixel on a page that is 1264
  pixels wide.
- **Letters** (`src/alphabet.blood`) are moved to where they cover most of the font's own. Both are compared as bitmaps with
  one bit per pixel, 64 at a time: first small, to find about where they fit, then large, to find it to a 20th of a unit.
- **The timeline and the files** are in `src/finish.blood` and `src/site.blood`.

The font is part of the program (`src/font_data.blood`), and looked up right there. Drawings are finished one at a time in
the same few buffers. Path data is read by [Bloodink](https://github.com/Sheraff/bloodink), which is a dependency.

## Compared with Chrome

- **Letters sit better.** Chrome's hinting bent the font before the comparison, and the script looked only at quarters of a
  unit. Measured at 20 times the size, 58 of 60 letters now cover the font better and none worse: what sticks out or is
  missing went from 943 to 775 square units, and 773 is the least there can be. Letters move by up to 0.4 units.
- **Everything else is the same**, but for 12 numbers in all drawings whose last digit is rounded differently: moments by
  1 ms, lengths by 0.1.
- The site's own tests, which compare pixels with the Illustrator files, pass.

## Limits

This is not a general SVG reader. It knows what Illustrator writes for these drawings, and refuses anything else with a message
instead of leaving it out: other elements and attributes, transforms on anything but text, other fonts, characters
that are not in the alphabet. The first path must be the white eraser.

## Install

```sh
npm install --save-dev "github:Sheraff/ductus#semver:^0.1.1"
```

The program is static, for Linux on x86-64 with AVX2 (2013 or later). [Releases](https://github.com/Sheraff/ductus/releases)
have it without the package.

## Build

Needs Blood 0.0.20 and Clang 16 or later (`$BLOOD_CC` if it is not on `PATH`). The result needs a CPU with AVX2.

```sh
blood pkg fetch                                     # Bloodink, once
blood build -o ductus                               # needs glibc
blood build --target x86_64-linux-musl -o ductus    # static, for any Linux; needs musl-dev
node tools/font.ts                                  # only after a change to the font
```

## Tests

```sh
blood test            # lengths, layout, letters, files, what is refused
node tests/site.ts    # all drawings, compared with the ones in whiteboard-comics
```

The second needs `ductus` to be built and whiteboard-comics to be next to this folder, or as its argument.

## License

[MIT](LICENSE.md). The font in the program, Permanent Marker by Font Diner, is under the
[Apache License 2.0](LICENSE-Permanent-Marker.txt).
