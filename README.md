# FileSure — CIN & LLPIN Checker

A fast, zero-dependency web application for validating and decoding Indian **Corporate Identity Numbers (CIN)** and **LLP Identification Numbers (LLPIN)** in bulk—built for Chartered Accountants, lawyers, compliance teams, and founders.

## What It Checks & Decodes

Paste one or hundreds (or thousands) of identifiers, one per line, or drag-and-drop a `.txt`/`.csv` file:

- **Validation & Exact Diagnostics**: Inspects all 6 segments of a 21-character CIN (`[L|U][5-digit NIC][2-letter State/RoC][4-digit Year][3-letter Type][6-digit Serial]`) and the `AAA-1234` LLPIN format, reporting every error found with exact character positions and 1-click fixes for common copy-paste issues (missing hyphens, en-dashes, internal spaces, invisible zero-width Unicode characters).
- **Entity Classification**: Company vs. Limited Liability Partnership (`LLP`).
- **Listing Status**: `Listed` (`L`) vs. `Unlisted` (`U`), plus legal conflict detection when a Private (`PTC`), One Person (`OPC`), Private Unlimited (`ULT`), or Private General Association (`GAT`) company is prefixed with `L`.
- **State & RoC Jurisdiction**: Supports all 28 Indian States, 8 Union Territories, legacy/alternative codes (`TS`, `OD`, `CT`/`CG`, `UT`/`UR`/`UA`/`UK`), and 2026 MCA regional RoC sub-codes (`UW` Noida, `WR` Kolkata-II, `TZ` Coimbatore, `PN` Pune, `DC` Delhi-II, `MR` Mumbai-II).
- **Year of Incorporation**: Validates historical corporate registrations (`1850`–current year) and distinguishes pre-2014 Private-to-OPC conversions.
- **Company Type & NIC-2004 Sector**: Decodes all 12 MCA company type codes (`PLC`, `PTC`, `OPC`, `GOI`, `SGC`, `NPL`, `FTC`, `ULL`, `ULT`, `FLC`, `GAP`, `GAT`) and maps the 2-digit NIC-2004 division.
- **Bulk & Mobile Ergonomics**: Filter pills (`All`, `Valid`, `Invalid`, `Companies`, `LLPs`, `Duplicates`), instant search, duplicate line detection, CSV export (UTF-8 BOM for Excel), copy-invalid shortcut, expandable character anatomy drawer, and responsive table-to-card layout on phones.

## Project Structure

- `index.html` — Semantic page structure and Format Reference modal
- `styles.css` — Responsive styles (desktop table + mobile card grid + segment anatomy tokens)
- `js/constants.js` — MCA state/RoC dictionary, company type definitions, NIC-2004 divisions, and sample generators
- `js/parser.js` — Pure CIN/LLPIN validation, segment breakdown, and batch parser
- `js/app.js` — UI state, filters, CSV export, file upload, and DOM rendering
- `tests/test.html` & `tests/parser.test.js` — Browser-runnable unit test suite

## Running Locally

Serve the folder with any static server (needed for ES modules):

```bash
python -m http.server 4173
```

Then open:
- App: `http://127.0.0.1:4173/index.html`
- Unit tests: `http://127.0.0.1:4173/tests/test.html`

## Deploying

Because there is no build step, the repository deploys directly as a static site on **GitHub Pages**, **Vercel**, or **Netlify** from the repository root.
