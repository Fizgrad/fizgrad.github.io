# Self-hosted fonts

## MiSans VF (primary UI & body font)

MiSans is Xiaomi's open variable sans-serif, chosen as a PingFang-like UI typeface.
The files in `misans/files/` are the official split WOFF2 slices (Version 4.003,
weight axis 150–700), declared in `assets/fonts/misans/misans.css` with
`unicode-range` so browsers only fetch the slices a page needs.

Source: https://hyperos.mi.com/font/en/download/ (packaged via npm `@luzixu/mi-sans` 0.1.2)

License: MiSans Font Licence — see `misans/LICENSE.pdf` / `misans/LICENSE.txt`.

## Ubuntu fonts

Self-hosted, unmodified WOFF2 files from Canonical's Ubuntu assets service.
The Latin builds cover the site's English text; characters not present in these
fonts use the system fallback stack, including Chinese text.

| Local file | Upstream file |
|---|---|
| `ubuntu-latin.woff2` | https://assets.ubuntu.com/v1/f1ea362b-Ubuntu%5Bwdth,wght%5D-latin-v0.896a.woff2 |
| `ubuntu-latin-italic.woff2` | https://assets.ubuntu.com/v1/90b59210-Ubuntu-Italic%5Bwdth,wght%5D-latin-v0.896a.woff2 |
| `ubuntu-mono-latin.woff2` | https://assets.ubuntu.com/v1/d5fc1819-UbuntuMono%5Bwght%5D-latin-v0.869.woff2 |

Source declarations: https://github.com/canonical/vanilla-framework/blob/main/scss/_base_fontfaces.scss

The original copyright notices are embedded in the unmodified font metadata.
These fonts are distributed under the Ubuntu Font Licence 1.0; see `LICENCE.txt`.
