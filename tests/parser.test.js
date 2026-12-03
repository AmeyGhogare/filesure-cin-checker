import { generateBulkSample } from '../js/constants.js';
import { inspectIdentifier, parseBatch } from '../js/parser.js';

const results = [];

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function test(name, fn) {
  try {
    fn();
    results.push({ name, passed: true });
  } catch (err) {
    results.push({ name, passed: false, error: err.message });
  }
}

test('Valid listed Public Limited Company CIN (Reliance example)', () => {
  const res = inspectIdentifier('L17110MH1973PLC019786', 1, 2026);
  assert(res.valid === true, 'Expected valid');
  assert(res.entity === 'Company', 'Expected Company');
  assert(res.listed === 'Listed', 'Expected Listed');
  assert(res.state === 'Maharashtra', `Got state: ${res.state}`);
  assert(res.year === '1973', `Got year: ${res.year}`);
  assert(res.companyType === 'Public Limited Company', `Got type: ${res.companyType}`);
  assert(res.nicCode === '17110', 'Expected NIC 17110');
  assert(res.rocSerial === '019786', 'Expected serial 019786');
});

test('Valid unlisted Private Limited Company CIN', () => {
  const res = inspectIdentifier('U72900DL2015PTC284123', 1, 2026);
  assert(res.valid === true, 'Expected valid');
  assert(res.listed === 'Unlisted', 'Expected Unlisted');
  assert(res.state === 'Delhi', 'Expected Delhi');
  assert(res.year === '2015', 'Expected 2015');
  assert(res.companyType === 'Private Limited Company', 'Expected PTC');
});

test('Valid One Person Company, GOI, SGC, NPL, FTC, ULL, ULT, FLC, GAP, GAT', () => {
  const cases = [
    ['U74999KA2021OPC145902', 'One Person Company'],
    ['L23201MH1959GOI011388', 'Government of India Company'],
    ['U40109TG2014SGC094123', 'State Government Company'],
    ['U85300TN2019NPL129044', 'Section 8 / Not-for-Profit Company'],
    ['U72200HR2018FTC076543', 'Subsidiary of a Foreign Company'],
    ['U65993GJ2010ULL059123', 'Public Company (Unlimited Liability)'],
    ['U51909WB2012ULT178901', 'Private Company (Unlimited Liability)'],
    ['L65910MH1994FLC080123', 'Financial Leasing Company (Public)'],
    ['U91990DL2005GAP012345', 'General Association (Public)'],
    ['U91990DL2005GAT012346', 'General Association (Private)'],
  ];
  for (const [cin, expectedType] of cases) {
    const res = inspectIdentifier(cin, 1, 2026);
    assert(res.valid === true, `${cin} should be valid: ${res.errors.join('; ')}`);
    assert(res.companyType === expectedType, `${cin} expected ${expectedType}, got ${res.companyType}`);
  }
});

test('Valid pre-1956 historical incorporation year (1907)', () => {
  const res = inspectIdentifier('L27100MH1907PLC000260', 1, 2026);
  assert(res.valid === true, '1907 CIN should be valid');
  assert(res.year === '1907', 'Expected year 1907');
});

test('Pre-2014 OPC remains valid with informational conversion note', () => {
  const res = inspectIdentifier('U74999KA2009OPC145902', 1, 2026);
  assert(res.valid === true, 'Converted OPC with pre-2014 year should be valid');
  assert(res.notes.some((n) => n.includes('2014')), 'Expected OPC conversion note');
});

test('Supports 2026 RoC regional sub-codes and UT codes', () => {
  const codes = [
    ['U72200UW2026PTC004128', 'Uttar Pradesh'],
    ['U17110TZ2025PTC038219', 'Tamil Nadu'],
    ['U74999WR2026PTC012345', 'West Bengal'],
    ['U72900PN2024PTC123456', 'Maharashtra'],
    ['U72900LA2023PTC000123', 'Ladakh'],
    ['U72900CT2020PTC010123', 'Chhattisgarh'],
    ['U72900UT2021PTC012123', 'Uttarakhand'],
  ];
  for (const [cin, state] of codes) {
    const res = inspectIdentifier(cin, 1, 2026);
    assert(res.valid === true, `${cin} should be valid`);
    assert(res.state === state, `Expected ${state}, got ${res.state}`);
  }
});

test('Valid LLPIN (standard and lowercase normalized)', () => {
  const res1 = inspectIdentifier('AAA-1234', 1, 2026);
  assert(res1.valid === true, 'AAA-1234 should be valid');
  assert(res1.entity === 'LLP', 'Expected LLP');
  assert(res1.listed === 'Unlisted', 'Expected Unlisted');
  assert(res1.state === 'Not encoded', 'Expected Not encoded');
  assert(res1.year === 'Not encoded', 'Expected Not encoded');

  const res2 = inspectIdentifier('  aab-5678  ', 1, 2026);
  assert(res2.valid === true, 'aab-5678 should normalize to valid');
  assert(res2.normalized === 'AAB-5678', 'Expected uppercase normalized');
  assert(res2.notes.length > 0, 'Expected lowercase normalization note');
});

test('Detects legal conflict: Listed (L) with PTC, OPC, ULT, or GAT', () => {
  for (const cin of [
    'L74999MH2020PTC123456',
    'L72900DL2022OPC098765',
    'L51909WB2012ULT178901',
    'L91990DL2005GAT012346',
  ]) {
    const res = inspectIdentifier(cin, 1, 2026);
    assert(res.valid === false, `${cin} should be invalid`);
    assert(res.errors.some((e) => e.toLowerCase().includes('listing conflict')), `Expected listing conflict for ${cin}`);
  }
});

test('Reports ALL segment errors simultaneously on a multi-error 21-char CIN', () => {
  const res = inspectIdentifier('X00000ZZ2099XYZ000000', 1, 2026);
  assert(res.valid === false, 'Expected invalid');
  assert(res.errors.length === 6, `Expected 6 errors, got ${res.errors.length}: ${res.errors.join(' | ')}`);
});

test('Flags pre-1850 and future incorporation years', () => {
  const future = inspectIdentifier('U72900MH2027PTC123456', 1, 2026);
  assert(future.valid === false, 'Future year should be invalid');
  assert(future.errors.some((e) => e.includes('future')), 'Expected future year message');

  const ancient = inspectIdentifier('U72900MH1800PTC123456', 1, 2026);
  assert(ancient.valid === false, 'Pre-1850 year should be invalid');
});

test('LLPIN error diagnostics and 1-click suggestions', () => {
  const missingHyphen = inspectIdentifier('AAA1234', 1, 2026);
  assert(missingHyphen.valid === false, 'AAA1234 should be invalid');
  assert(missingHyphen.suggestion === 'AAA-1234', 'Expected suggestion AAA-1234');

  const enDash = inspectIdentifier('AAA\u20131234', 1, 2026);
  assert(enDash.valid === false, 'En-dash LLPIN should be invalid');
  assert(enDash.suggestion === 'AAA-1234', 'Expected suggestion AAA-1234 for en-dash');

  const enDash2 = inspectIdentifier('AAB\u20135678', 2, 2026);
  assert(enDash2.valid === false && enDash2.suggestion === 'AAB-5678', 'Repeated en-dash check must not fail due to regex lastIndex');

  const shortPrefix = inspectIdentifier('AA-1234', 1, 2026);
  assert(shortPrefix.valid === false && shortPrefix.errors.some((e) => e.includes('2 letter')), 'Expected prefix length diagnostic');

  const zeroSerial = inspectIdentifier('AAA-0000', 1, 2026);
  assert(zeroSerial.valid === false && zeroSerial.errors.some((e) => e.includes('0000')), 'Expected zero serial diagnostic');
});

test('Foreign LLP / FCRN prefix hint and length errors', () => {
  const fllp = inspectIdentifier('F01234', 1, 2026);
  assert(fllp.valid === false, 'F01234 should not pass as CIN/LLPIN');
  assert(fllp.errors[0].includes('FLLPIN'), 'Expected FLLPIN explanation');

  const shortCin = inspectIdentifier('L17110MH1973PLC01978', 1, 2026);
  assert(shortCin.valid === false, '20-char CIN should be invalid');
  assert(shortCin.errors.some((e) => e.includes('5 digit(s) instead of 6')), 'Expected truncated serial hint');
});

test('Internal spaces and invisible Unicode characters produce exact diagnostics + suggestion', () => {
  const spaced = inspectIdentifier('L17110 MH 1973 PLC 019786', 1, 2026);
  assert(spaced.valid === false, 'Spaced CIN should be invalid');
  assert(spaced.suggestion === 'L17110MH1973PLC019786', 'Expected clean CIN suggestion');

  const zw1 = inspectIdentifier('L17110\u200BMH1973PLC019786', 1, 2026);
  const zw2 = inspectIdentifier('L17110\u200BMH1973PLC019786', 2, 2026);
  assert(zw1.valid === false && zw1.suggestion === 'L17110MH1973PLC019786', 'Zero-width space should be detected with suggestion');
  assert(zw2.valid === false && zw2.errors.some((e) => e.includes('invisible')), 'Second zero-width call must also detect invisible char');
});

test('Batch parsing skips blank lines, preserves line numbers, and flags duplicates', () => {
  const batch = parseBatch('\nL17110MH1973PLC019786\n\n  l17110mh1973plc019786  \nAAA-1234\n', 2026);
  assert(batch.summary.total === 3, `Expected 3 entries, got ${batch.summary.total}`);
  assert(batch.summary.blankLinesSkipped === 3, `Expected 3 blank lines, got ${batch.summary.blankLinesSkipped}`);
  assert(batch.summary.duplicateCount === 1, 'Expected 1 duplicate');
  assert(batch.items[0].lineNumber === 2, 'Line 1 was blank, first entry is line 2');
  assert(batch.items[1].lineNumber === 4, 'Second entry is line 4');
  assert(batch.items[1].isDuplicate === true && batch.items[1].duplicateOfLine === 2, 'Should reference line 2');
});

test('500-line bulk batch parses completely and quickly', () => {
  const bulk = generateBulkSample(500);
  const t0 = performance.now();
  const batch = parseBatch(bulk, 2026);
  const elapsed = performance.now() - t0;
  assert(batch.summary.total === 500, `Expected 500 entries, got ${batch.summary.total}`);
  assert(batch.summary.validCompanies > 0 && batch.summary.validLlps > 0 && batch.summary.invalidCount > 0, 'Expected mixed valid/invalid counts');
  assert(elapsed < 250, `Expected fast parse (<250ms), took ${elapsed.toFixed(1)}ms`);
});

export function renderTestResults(container) {
  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;

  const summaryEl = document.getElementById('testSummary');
  summaryEl.textContent = `${passed}/${results.length} passed (${failed} failed)`;
  summaryEl.className = failed === 0 ? 'summary pass' : 'summary fail';

  container.innerHTML = results
    .map(
      (r) =>
        `<li class="${r.passed ? 'pass' : 'fail'}"><strong>${r.passed ? 'PASS' : 'FAIL'}</strong> — ${r.name}${
          r.error ? `<pre>${r.error}</pre>` : ''
        }</li>`
    )
    .join('');
}
