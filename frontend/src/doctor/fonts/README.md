# Font of the sheet for the doctor

Noto Sans from [google/fonts](https://github.com/google/fonts/tree/main/ofl/notosans), SIL Open Font
License 1.1 (`OFL.txt`). A PDF needs the font as a TTF file; the font of the site has neither Greek
letters nor the micro sign, which laboratories print.

The files are cut to Latin, Greek and Cyrillic (with the Kazakh letters), so they have 79 KB each:

```
fonttools varLib.instancer "NotoSans[wdth,wght].ttf" wght=400 wdth=100 --update-name-table -o full.ttf
pyftsubset full.ttf --layout-features=kern --output-file=NotoSans-Regular.ttf \
  --unicodes="U+0020-007E,U+00A0-017F,U+0370-03FF,U+0400-04FF,U+2010-2026,U+2030,U+2032,U+2033,U+2039,U+203A,U+2070-208E,U+20B8,U+2116,U+2122,U+2212,U+2248"
```

`NotoSans-Bold.ttf` is the same with `wght=700`. The font has no arrows and no signs ≤ and ≥;
`pdf.ts` writes the last two as `<=` and `>=`.
