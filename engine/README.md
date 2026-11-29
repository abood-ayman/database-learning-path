# SQL engine copy

`sql-wasm.js` is sql.js 1.13.0 (SQLite compiled to WebAssembly), MIT license, see `LICENSE`.
The WebAssembly file is stored as base64 text in `sql-wasm.wasm.b64.part1.txt` to `part4.txt` (the site joins and decodes them in the browser). The decoded file is byte-identical to `sql-wasm.wasm` from jsDelivr and unpkg for sql.js@1.13.0 (SHA-256 0734155c83e493983d1f2ff5b09a4fab6e35a32e9449c7e4e545756439f62d73). `sql-wasm.js` is the same code as the CDN file for that version, except that the blank line at its start and its trailing newline were trimmed and its last closing brace got two extra spaces of indent when it was added through the GitHub web editor (the CDN file's SHA-256 is 694ca5b36aa3e6e71f417819d7df390b65343665fcfa5c69015ca33d93d291b3).
The site loads this copy first and falls back to the CDNs only if it cannot.
