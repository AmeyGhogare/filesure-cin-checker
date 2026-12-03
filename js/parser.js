import {
  COMPANY_TYPES,
  MIN_INCORPORATION_YEAR,
  NIC_2004_DIVISIONS,
  STATE_ROC_CODES,
} from './constants.js';

const DASH_GLOBAL = /[\u2010-\u2015\u2212]/g;
const DASH_TEST = /[\u2010-\u2015\u2212]/;
const INVISIBLE_CHAR_GLOBAL = /[\u200B-\u200D\uFEFF\u00AD]/g;
const INVISIBLE_CHAR_TEST = /[\u200B-\u200D\uFEFF\u00AD]/;

/**
 * Inspects a single CIN or LLPIN string and returns structured validation,
 * decoded fields, segment anatomy, error diagnostics, and optional fix suggestions.
 */
export function inspectIdentifier(rawLine, lineNumber = 1, maxYear = new Date().getFullYear()) {
  const raw = String(rawLine ?? '');
  const trimmed = raw.trim();

  if (!trimmed) {
    return null;
  }

  const notes = [];
  const errors = [];

  const hasInvisible = INVISIBLE_CHAR_TEST.test(trimmed);
  if (hasInvisible) {
    errors.push('Contains invisible/zero-width Unicode characters (likely copied from a PDF or formatted document).');
  }

  const hasNonAscii = /[^\x20-\x7E]/.test(trimmed.replace(DASH_GLOBAL, '-').replace(INVISIBLE_CHAR_GLOBAL, ''));
  if (hasNonAscii) {
    errors.push('Contains non-ASCII characters; CINs and LLPINs only allow standard English letters A–Z, digits 0–9, and "-" (for LLPIN).');
  }

  const hasLowercase = /[a-z]/.test(trimmed);
  if (hasLowercase) {
    notes.push('Lowercase letters normalized to uppercase.');
  }

  const upper = trimmed.toUpperCase();

  // Check for Foreign Company / Foreign LLP pattern (e.g., F01234)
  if (/^F-?\d{4,6}$/.test(upper)) {
    return buildUnknownResult({
      lineNumber,
      raw: trimmed,
      normalized: upper,
      errors: [
        'Starts with "F" followed by digits — resembles an MCA Foreign Company (FCRN) or Foreign LLP (FLLPIN) identifier, not a 21-character Indian CIN or AAA-1234 LLPIN.',
      ],
      notes,
    });
  }

  // Exact LLPIN check: AAA-1234
  if (/^[A-Z]{3}-\d{4}$/.test(upper)) {
    return evaluateExactLlpin(upper, trimmed, lineNumber, errors, notes);
  }

  // Attempted LLPIN heuristics (missing hyphen, wrong separator, wrong part lengths)
  if (looksLikeAttemptedLlpin(upper)) {
    return evaluateMalformedLlpin(upper, trimmed, lineNumber, errors, notes, maxYear);
  }

  // Exact 21-character contiguous CIN check
  if (upper.length === 21 && !/\s/.test(upper) && /^[A-Z0-9]+$/.test(upper)) {
    return evaluateCin21(upper, trimmed, lineNumber, maxYear, errors, notes);
  }

  // Check if stripping internal spaces, hyphens, or CSV wrappers yields a valid CIN/LLPIN
  return evaluateMalformedGeneral(upper, trimmed, lineNumber, maxYear, errors, notes);
}

function evaluateExactLlpin(upper, raw, lineNumber, preErrors, notes) {
  const [prefix, serial] = upper.split('-');
  const errors = [...preErrors];
  const serialValid = serial !== '0000';

  if (!serialValid) {
    errors.push(`Serial "${serial}": All-zero LLPIN serial "0000" is invalid (allotted numbers start at 0001).`);
  }

  const valid = errors.length === 0;
  const segments = [
    {
      label: 'Series Prefix',
      value: prefix,
      role: 'llp-prefix',
      valid: true,
      title: `Chronological alphabetical block "${prefix}"`,
    },
    {
      label: 'Serial',
      value: serial,
      role: 'llp-serial',
      valid: serialValid,
      title: serialValid ? `Sequential LLP number ${serial}` : 'Invalid all-zero serial',
    },
  ];

  return {
    lineNumber,
    raw,
    normalized: upper,
    kind: 'LLPIN',
    valid,
    entity: valid ? 'LLP' : 'LLP (Invalid)',
    listed: valid ? 'Unlisted' : '—',
    listedDetail: valid ? 'LLPs cannot list equity under the LLP Act, 2008' : '',
    state: valid ? 'Not encoded' : '—',
    stateCode: '',
    stateNote: valid ? 'LLPINs are purely sequential and do not encode state.' : '',
    year: valid ? 'Not encoded' : '—',
    yearNote: valid ? 'LLPINs do not encode incorporation year.' : '',
    companyType: valid ? 'Limited Liability Partnership' : '—',
    companyTypeShort: valid ? 'LLP' : '—',
    companyTypeCode: '',
    nicCode: '',
    nicSector: '',
    rocSerial: serial,
    segments,
    errors,
    notes,
    suggestion: null,
  };
}

function looksLikeAttemptedLlpin(upper) {
  const normalizedDash = upper.replace(DASH_GLOBAL, '-');
  if (normalizedDash.length <= 14 && /[-_/\s]/.test(normalizedDash) && /^[A-Z0-9\s\-_/]+$/.test(normalizedDash)) {
    const tokens = normalizedDash.split(/[\s\-_/]+/).filter(Boolean);
    if (tokens.length === 2 && tokens[0].length <= 5 && tokens[1].length <= 6) {
      return true;
    }
  }
  if (/^[A-Z]{2,4}\d{3,5}$/.test(upper)) {
    return true;
  }
  return false;
}

function evaluateMalformedLlpin(upper, raw, lineNumber, preErrors, notes) {
  const errors = [...preErrors];
  let suggestion = null;
  const cleanInvisible = upper.replace(INVISIBLE_CHAR_GLOBAL, '');
  const hasTypographicDash = DASH_TEST.test(cleanInvisible);
  const dashNormalized = cleanInvisible.replace(DASH_GLOBAL, '-');

  if (hasTypographicDash) {
    errors.push('Uses a typographic en/em dash instead of a standard ASCII hyphen "-".');
  }

  // Case 1: Missing hyphen, e.g. AAA1234
  if (/^[A-Z]{2,4}\d{3,5}$/.test(dashNormalized)) {
    const match = dashNormalized.match(/^([A-Z]+)(\d+)$/);
    const prefix = match[1];
    const serial = match[2];
    errors.push('Missing hyphen "-" between the 3-letter prefix and 4-digit serial (expected AAA-1234).');
    if (prefix.length !== 3) {
      errors.push(`Prefix "${prefix}" has ${prefix.length} letter(s) — expected 3 uppercase letters (A–Z).`);
    }
    if (serial.length !== 4) {
      errors.push(`Serial "${serial}" has ${serial.length} digit(s) — expected 4 digits.`);
    } else if (serial === '0000') {
      errors.push('Serial "0000" is invalid (allotted numbers start at 0001).');
    }
    if (prefix.length === 3 && serial.length === 4 && serial !== '0000') {
      suggestion = `${prefix}-${serial}`;
    }
    return buildLlpinErrorResult(raw, upper, lineNumber, prefix, serial, errors, notes, suggestion);
  }

  // Case 2: Separated into 2 parts by space, hyphen, underscore, or slash
  const matchParts = dashNormalized.match(/^([A-Z0-9]+)\s*([-_/])\s*([A-Z0-9]+)$/);
  const spaceParts = dashNormalized.match(/^([A-Z0-9]+)\s+([A-Z0-9]+)$/);

  let prefix = '';
  let serial = '';

  if (matchParts) {
    prefix = matchParts[1];
    const sep = matchParts[2];
    serial = matchParts[3];
    if (/\s/.test(dashNormalized)) {
      errors.push('Unexpected spaces around separator — LLPIN must have no spaces (expected AAA-1234).');
    }
    if (sep !== '-') {
      errors.push(`Invalid separator "${sep}" — LLPIN requires a hyphen "-" (expected AAA-1234).`);
    }
  } else if (spaceParts) {
    prefix = spaceParts[1];
    serial = spaceParts[2];
    errors.push('Separated by a space instead of a hyphen "-" (expected AAA-1234).');
  } else {
    errors.push('Invalid LLPIN structure — expected 3 uppercase letters, a hyphen "-", and 4 digits (e.g., AAA-1234).');
    return buildUnknownResult({ lineNumber, raw, normalized: upper, errors, notes });
  }

  const prefixLettersOnly = /^[A-Z]+$/.test(prefix);
  const serialDigitsOnly = /^\d+$/.test(serial);

  if (!prefixLettersOnly) {
    errors.push(`Prefix "${prefix}" contains non-letter characters — first 3 characters must be letters A–Z.`);
  } else if (prefix.length !== 3) {
    errors.push(`Prefix "${prefix}" has ${prefix.length} letter(s) — expected 3 letters (A–Z).`);
  }

  if (!serialDigitsOnly) {
    errors.push(`Serial "${serial}" contains non-digit characters — last 4 characters must be digits 0–9.`);
  } else if (serial.length !== 4) {
    errors.push(`Serial "${serial}" has ${serial.length} digit(s) — expected 4 digits (0001–9999).`);
  } else if (serial === '0000') {
    errors.push('Serial "0000" is invalid — LLPIN serial numbers start at 0001.');
  }

  if (prefixLettersOnly && prefix.length === 3 && serialDigitsOnly && serial.length === 4 && serial !== '0000') {
    suggestion = `${prefix}-${serial}`;
  }

  return buildLlpinErrorResult(raw, upper, lineNumber, prefix, serial, errors, notes, suggestion);
}

function buildLlpinErrorResult(raw, normalized, lineNumber, prefix, serial, errors, notes, suggestion) {
  return {
    lineNumber,
    raw,
    normalized,
    kind: 'LLPIN',
    valid: false,
    entity: 'LLP (Invalid)',
    listed: '—',
    listedDetail: '',
    state: '—',
    stateCode: '',
    stateNote: '',
    year: '—',
    yearNote: '',
    companyType: '—',
    companyTypeShort: '—',
    companyTypeCode: '',
    nicCode: '',
    nicSector: '',
    rocSerial: serial || '',
    segments: [
      {
        label: 'Series Prefix',
        value: prefix || '?',
        role: 'llp-prefix',
        valid: /^[A-Z]{3}$/.test(prefix),
        title: 'Must be 3 uppercase letters',
      },
      {
        label: 'Serial',
        value: serial || '?',
        role: 'llp-serial',
        valid: /^\d{4}$/.test(serial) && serial !== '0000',
        title: 'Must be 4 digits (0001–9999)',
      },
    ],
    errors,
    notes,
    suggestion,
  };
}

function evaluateCin21(upper, raw, lineNumber, maxYear, preErrors, notes) {
  const errors = [...preErrors];
  const listingChar = upper.slice(0, 1);
  const nicCode = upper.slice(1, 6);
  const stateCode = upper.slice(6, 8);
  const yearStr = upper.slice(8, 12);
  const typeCode = upper.slice(12, 15);
  const serialStr = upper.slice(15, 21);

  // 1. Listing status
  const listingValid = listingChar === 'L' || listingChar === 'U';
  if (!listingValid) {
    errors.push(`Position 1 ("${listingChar}"): Invalid listing status — must be "L" (Listed) or "U" (Unlisted).`);
  }

  // 2. NIC 5-digit code
  const nicDigitsValid = /^\d{5}$/.test(nicCode);
  const nicNonZero = nicCode !== '00000';
  const nicValid = nicDigitsValid && nicNonZero;
  if (!nicDigitsValid) {
    errors.push(`Positions 2–6 ("${nicCode}"): Industry NIC code must be 5 numeric digits.`);
  } else if (!nicNonZero) {
    errors.push('Positions 2–6 ("00000"): All-zero NIC industry code is invalid.');
  }
  const nicDivision = nicDigitsValid ? nicCode.slice(0, 2) : '';
  const nicSector = nicDivision ? NIC_2004_DIVISIONS[nicDivision] || `NIC Division ${nicDivision}` : '';

  // 3. State / RoC code
  const stateLettersValid = /^[A-Z]{2}$/.test(stateCode);
  const stateInfo = stateLettersValid ? STATE_ROC_CODES[stateCode] : undefined;
  const stateValid = Boolean(stateInfo);
  if (!stateLettersValid) {
    errors.push(`Positions 7–8 ("${stateCode}"): State/RoC code must be 2 letters (e.g., MH, DL, KA).`);
  } else if (!stateInfo) {
    errors.push(`Positions 7–8 ("${stateCode}"): Unrecognized MCA state or RoC jurisdiction code.`);
  }

  // 4. Year of incorporation
  const yearDigitsValid = /^\d{4}$/.test(yearStr);
  const yearNum = yearDigitsValid ? Number(yearStr) : NaN;
  const yearValid = yearDigitsValid && yearNum >= MIN_INCORPORATION_YEAR && yearNum <= maxYear;
  if (!yearDigitsValid) {
    errors.push(`Positions 9–12 ("${yearStr}"): Incorporation year must be 4 numeric digits.`);
  } else if (yearNum > maxYear) {
    errors.push(`Positions 9–12 ("${yearStr}"): Incorporation year cannot be in the future (max ${maxYear}).`);
  } else if (yearNum < MIN_INCORPORATION_YEAR) {
    errors.push(`Positions 9–12 ("${yearStr}"): Year is earlier than Indian corporate registry history (${MIN_INCORPORATION_YEAR}–${maxYear}).`);
  }

  // 5. Company type code
  const typeLettersValid = /^[A-Z]{3}$/.test(typeCode);
  const typeInfo = typeLettersValid ? COMPANY_TYPES[typeCode] : undefined;
  const typeValid = Boolean(typeInfo);
  if (!typeLettersValid) {
    errors.push(`Positions 13–15 ("${typeCode}"): Company type must be 3 letters (e.g., PLC, PTC, OPC).`);
  } else if (!typeInfo) {
    errors.push(`Positions 13–15 ("${typeCode}"): Unrecognized MCA company type code.`);
  }

  // 6. RoC registration serial number
  const serialDigitsValid = /^\d{6}$/.test(serialStr);
  const serialNonZero = serialStr !== '000000';
  const serialValid = serialDigitsValid && serialNonZero;
  if (!serialDigitsValid) {
    errors.push(`Positions 16–21 ("${serialStr}"): RoC registration number must be 6 numeric digits.`);
  } else if (!serialNonZero) {
    errors.push('Positions 16–21 ("000000"): All-zero RoC registration serial is invalid.');
  }

  // 7. Cross-segment legal rule: private / OPC types cannot have Listed ('L') equity
  let listingConflict = false;
  if (listingValid && typeValid && listingChar === 'L' && !typeInfo.canBeListed) {
    listingConflict = true;
    errors.push(
      `Listing conflict ("L" + "${typeCode}"): A ${typeInfo.label} cannot have publicly listed equity shares under the Companies Act, 2013 — expected "U" (Unlisted) or a public company type such as "PLC".`
    );
  }

  // Helpful domain notes
  if (typeValid && typeCode === 'OPC' && yearValid && yearNum < 2014) {
    notes.push('OPC was introduced in 2014 (Companies Act, 2013); earlier years typically reflect a Private Limited company later converted to an OPC.');
  }
  if (stateInfo && (stateInfo.note.includes('Legacy') || stateInfo.note.includes('Alternative'))) {
    notes.push(`State code "${stateCode}": ${stateInfo.note}.`);
  }

  const valid = errors.length === 0;

  const segments = [
    {
      label: 'Listing',
      value: listingChar,
      role: 'cin-listing',
      valid: listingValid && !listingConflict,
      title: listingValid ? (listingChar === 'L' ? 'Listed' : 'Unlisted') : 'Must be L or U',
    },
    {
      label: 'NIC Code',
      value: nicCode,
      role: 'cin-nic',
      valid: nicValid,
      title: nicValid ? nicSector : 'Must be 5 digits (non-zero)',
    },
    {
      label: 'State / RoC',
      value: stateCode,
      role: 'cin-state',
      valid: stateValid,
      title: stateValid ? `${stateInfo.state} (${stateInfo.note})` : 'Unknown MCA state/RoC code',
    },
    {
      label: 'Year',
      value: yearStr,
      role: 'cin-year',
      valid: yearValid,
      title: yearValid ? `Incorporated in ${yearStr}` : `Must be ${MIN_INCORPORATION_YEAR}–${maxYear}`,
    },
    {
      label: 'Type',
      value: typeCode,
      role: 'cin-type',
      valid: typeValid && !listingConflict,
      title: typeValid ? typeInfo.label : 'Unknown company type code',
    },
    {
      label: 'RoC Serial',
      value: serialStr,
      role: 'cin-serial',
      valid: serialValid,
      title: serialValid ? `RoC registration #${serialStr}` : 'Must be 6 digits (non-zero)',
    },
  ];

  return {
    lineNumber,
    raw,
    normalized: upper,
    kind: 'CIN',
    valid,
    entity: valid ? 'Company' : 'Company (Invalid)',
    listed: listingValid ? (listingChar === 'L' ? 'Listed' : 'Unlisted') : '—',
    listedDetail: listingValid
      ? listingChar === 'L'
        ? 'Equity listed on a recognized Indian stock exchange'
        : 'Unlisted company'
      : '',
    state: stateValid ? stateInfo.state : '—',
    stateCode: stateValid ? stateCode : '',
    stateNote: stateValid ? stateInfo.note : '',
    year: yearValid ? yearStr : '—',
    yearNote: '',
    companyType: typeValid ? typeInfo.label : '—',
    companyTypeShort: typeValid ? typeInfo.shortLabel : '—',
    companyTypeCode: typeValid ? typeCode : '',
    nicCode: nicValid ? nicCode : '',
    nicSector,
    rocSerial: serialValid ? serialStr : '',
    segments,
    errors,
    notes,
    suggestion: null,
  };
}

function evaluateMalformedGeneral(upper, raw, lineNumber, maxYear, preErrors, notes) {
  const errors = [...preErrors];
  let suggestion = null;

  const clean = upper.replace(INVISIBLE_CHAR_GLOBAL, '').replace(DASH_GLOBAL, '-');
  const hasInternalWhitespace = /\s/.test(clean);
  const strippedAlnum = clean.replace(/[^A-Z0-9]/g, '');

  // Check if stripping spaces/separators/invisible chars produces a 21-char CIN
  if (strippedAlnum.length === 21 && (clean !== strippedAlnum || preErrors.length > 0)) {
    if (clean !== strippedAlnum) {
      if (hasInternalWhitespace) {
        errors.push(`Contains internal spaces — a CIN must be 21 contiguous characters without spaces.`);
      } else {
        errors.push(`Contains unexpected punctuation or separators — a CIN must be 21 alphanumeric characters.`);
      }
    }

    const candidate = evaluateCin21(strippedAlnum, raw, lineNumber, maxYear, [], []);
    if (candidate.valid) {
      suggestion = strippedAlnum;
      notes.push(`Removing spaces/punctuation yields a valid CIN for ${candidate.companyType} (${candidate.state}, ${candidate.year}).`);
    } else {
      for (const subErr of candidate.errors) {
        errors.push(`After removing spaces/separators: ${subErr}`);
      }
    }

    return {
      ...candidate,
      valid: false,
      entity: 'Company (Invalid)',
      normalized: clean,
      errors,
      notes,
      suggestion,
    };
  }

  // Check if stripping quotes/commas yields a valid LLPIN
  const strippedLlp = clean.replace(/^["'\s,;]+|["'\s,;]+$/g, '');
  if (/^[A-Z]{3}-\d{4}$/.test(strippedLlp) && strippedLlp !== clean) {
    errors.push('Contains surrounding quotes or punctuation around the LLPIN.');
    suggestion = strippedLlp;
    return buildLlpinErrorResult(raw, clean, lineNumber, strippedLlp.slice(0, 3), strippedLlp.slice(4), errors, notes, suggestion);
  }

  if (hasInternalWhitespace) {
    errors.push('Contains internal spaces — CINs (21 characters) and LLPINs (AAA-1234) cannot contain spaces.');
  }

  const invalidSymbols = clean.replace(/[A-Z0-9\-\s]/g, '');
  if (invalidSymbols.length > 0 && preErrors.length === 0) {
    const uniqueSymbols = [...new Set(invalidSymbols.split(''))].join(' ');
    errors.push(`Contains invalid character(s): ${uniqueSymbols}.`);
  }

  const len = clean.length;
  if (len < 21) {
    const diff = 21 - len;
    errors.push(
      `Length is ${len} character${len === 1 ? '' : 's'} (${diff} short of a 21-character CIN, and does not match the AAA-1234 LLPIN format).`
    );
    // Helpful hint when it looks like a truncated CIN
    if (len >= 16 && /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d*$/.test(strippedAlnum)) {
      const serialLen = strippedAlnum.length - 15;
      errors.push(`RoC serial number at the end has ${serialLen} digit(s) instead of 6.`);
    }
  } else if (len > 21) {
    const diff = len - 21;
    errors.push(`Length is ${len} characters (${diff} extra character${diff === 1 ? '' : 's'} beyond the 21-character CIN limit).`);
  } else {
    // len === 21 but had invalid characters/spaces
    errors.push('Must be 21 contiguous alphanumeric characters (A–Z and 0–9) with no spaces or symbols.');
  }

  return buildUnknownResult({
    lineNumber,
    raw,
    normalized: clean,
    errors,
    notes,
    suggestion,
  });
}

function buildUnknownResult({ lineNumber, raw, normalized, errors, notes, suggestion = null }) {
  return {
    lineNumber,
    raw,
    normalized,
    kind: 'UNKNOWN',
    valid: false,
    entity: 'Invalid',
    listed: '—',
    listedDetail: '',
    state: '—',
    stateCode: '',
    stateNote: '',
    year: '—',
    yearNote: '',
    companyType: '—',
    companyTypeShort: '—',
    companyTypeCode: '',
    nicCode: '',
    nicSector: '',
    rocSerial: '',
    segments: [],
    errors,
    notes,
    suggestion,
  };
}

/**
 * Parses a multi-line text block of CINs and LLPINs (one per line).
 * Skips blank lines while preserving original 1-based line numbers and tracks duplicates.
 */
export function parseBatch(text, maxYear = new Date().getFullYear()) {
  const rawLines = String(text ?? '').split(/\r?\n/);
  const items = [];
  const seen = new Map();
  let blankLinesSkipped = 0;

  let validCompanies = 0;
  let validLlps = 0;
  let invalidCount = 0;
  let duplicateCount = 0;

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (!line.trim()) {
      blankLinesSkipped++;
      continue;
    }

    const result = inspectIdentifier(line, i + 1, maxYear);
    if (!result) {
      blankLinesSkipped++;
      continue;
    }

    const dupKey = result.normalized;
    if (seen.has(dupKey)) {
      result.isDuplicate = true;
      result.duplicateOfLine = seen.get(dupKey);
      duplicateCount++;
    } else {
      result.isDuplicate = false;
      result.duplicateOfLine = null;
      seen.set(dupKey, result.lineNumber);
    }

    if (result.valid) {
      if (result.kind === 'LLPIN') {
        validLlps++;
      } else {
        validCompanies++;
      }
    } else {
      invalidCount++;
    }

    items.push(result);
  }

  return {
    items,
    summary: {
      total: items.length,
      validTotal: validCompanies + validLlps,
      validCompanies,
      validLlps,
      invalidCount,
      duplicateCount,
      blankLinesSkipped,
    },
  };
}
