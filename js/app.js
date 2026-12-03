import {
  COMPANY_TYPES,
  MIXED_SAMPLE,
  STATE_ROC_CODES,
  TRICKY_SAMPLE,
  generateBulkSample,
} from './constants.js';
import { parseBatch } from './parser.js';

const PAGE_CHUNK = 500;

const els = {
  cinInput: document.getElementById('cinInput'),
  dropZone: document.getElementById('dropZone'),
  inputMeta: document.getElementById('inputMeta'),
  loadSampleBtn: document.getElementById('loadSampleBtn'),
  loadTrickyBtn: document.getElementById('loadTrickyBtn'),
  load500Btn: document.getElementById('load500Btn'),
  fileUpload: document.getElementById('fileUpload'),
  pasteBtn: document.getElementById('pasteBtn'),
  clearBtn: document.getElementById('clearBtn'),
  emptyState: document.getElementById('emptyState'),
  resultsSection: document.getElementById('resultsSection'),
  filterPills: document.getElementById('filterPills'),
  searchFilter: document.getElementById('searchFilter'),
  copyInvalidBtn: document.getElementById('copyInvalidBtn'),
  exportCsvBtn: document.getElementById('exportCsvBtn'),
  batchBanner: document.getElementById('batchBanner'),
  resultsBody: document.getElementById('resultsBody'),
  noFilterMatch: document.getElementById('noFilterMatch'),
  resetFiltersBtn: document.getElementById('resetFiltersBtn'),
  paginationBar: document.getElementById('paginationBar'),
  paginationInfo: document.getElementById('paginationInfo'),
  loadMoreBtn: document.getElementById('loadMoreBtn'),
  showAllBtn: document.getElementById('showAllBtn'),
  backToTopBtn: document.getElementById('backToTopBtn'),
  openGuideBtn: document.getElementById('openGuideBtn'),
  closeGuideBtn: document.getElementById('closeGuideBtn'),
  guideModal: document.getElementById('guideModal'),
  guideContent: document.getElementById('guideContent'),
  toast: document.getElementById('toast'),
};

const state = {
  batch: { items: [], summary: { total: 0, validTotal: 0, validCompanies: 0, validLlps: 0, invalidCount: 0, duplicateCount: 0, blankLinesSkipped: 0 } },
  filter: 'all',
  search: '',
  renderLimit: PAGE_CHUNK,
  expandedLines: new Set(),
};

let debounceTimer = null;
let toastTimer = null;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, 2600);
}

function runParse() {
  const text = els.cinInput.value;
  state.batch = parseBatch(text);
  state.renderLimit = PAGE_CHUNK;

  // Prune expanded lines that no longer exist
  const validLineSet = new Set(state.batch.items.map((item) => item.lineNumber));
  for (const ln of state.expandedLines) {
    if (!validLineSet.has(ln)) {
      state.expandedLines.delete(ln);
    }
  }

  // If active filter has 0 items after an edit, gracefully fall back to 'all'
  if (state.filter === 'duplicates' && state.batch.summary.duplicateCount === 0) {
    state.filter = 'all';
  }

  render();
}

function scheduleParse() {
  clearTimeout(debounceTimer);
  const lineEstimate = els.cinInput.value.split('\n').length;
  if (lineEstimate < 150) {
    runParse();
  } else {
    debounceTimer = setTimeout(runParse, 60);
  }
}

function setInputText(text, toastMsg = '') {
  els.cinInput.value = text;
  state.filter = 'all';
  state.search = '';
  els.searchFilter.value = '';
  state.expandedLines.clear();
  runParse();
  if (toastMsg) {
    showToast(toastMsg);
  }
}

function getFilteredItems() {
  const q = state.search.trim().toLowerCase();
  return state.batch.items.filter((item) => {
    if (state.filter === 'valid' && !item.valid) return false;
    if (state.filter === 'invalid' && item.valid) return false;
    if (state.filter === 'company' && !(item.valid && item.kind === 'CIN')) return false;
    if (state.filter === 'llp' && !(item.valid && item.kind === 'LLPIN')) return false;
    if (state.filter === 'duplicates' && !item.isDuplicate) return false;

    if (!q) return true;
    const haystack = [
      item.raw,
      item.normalized,
      item.entity,
      item.listed,
      item.state,
      item.stateCode,
      item.stateNote,
      item.year,
      item.companyType,
      item.companyTypeCode,
      item.nicCode,
      item.nicSector,
      ...item.errors,
      ...item.notes,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
}

function renderInputMeta() {
  const { total, validTotal, invalidCount, blankLinesSkipped } = state.batch.summary;
  els.clearBtn.disabled = els.cinInput.value.length === 0;

  if (total === 0) {
    els.inputMeta.textContent = blankLinesSkipped > 0 ? `0 entries (${blankLinesSkipped} blank lines)` : '0 lines';
    return;
  }

  const parts = [`${total} ${total === 1 ? 'entry' : 'entries'}`];
  parts.push(`${validTotal} valid`);
  if (invalidCount > 0) parts.push(`${invalidCount} invalid`);
  els.inputMeta.textContent = parts.join(' \u00b7 ');
}

function renderFilterPills() {
  const { total, validTotal, validCompanies, validLlps, invalidCount, duplicateCount } = state.batch.summary;
  const pills = [
    { id: 'all', label: 'All', count: total },
    { id: 'valid', label: 'Valid', count: validTotal, dot: 'valid' },
    { id: 'invalid', label: 'Invalid', count: invalidCount, dot: 'invalid', highlightError: invalidCount > 0 },
    { id: 'company', label: 'Companies', count: validCompanies },
    { id: 'llp', label: 'LLPs', count: validLlps },
  ];

  if (duplicateCount > 0) {
    pills.push({ id: 'duplicates', label: 'Duplicates', count: duplicateCount, dot: 'warn' });
  }

  els.filterPills.innerHTML = pills
    .map((p) => {
      const classes = ['filter-pill'];
      if (state.filter === p.id) classes.push('active');
      if (p.highlightError) classes.push('has-errors');
      const dotHtml = p.dot ? `<span class="pill-dot pill-dot-${p.dot}" aria-hidden="true"></span>` : '';
      return `<button type="button" class="${classes.join(' ')}" data-filter="${p.id}" role="tab" aria-selected="${state.filter === p.id}">${dotHtml}${escapeHtml(p.label)} (${p.count})</button>`;
    })
    .join('');

  els.copyInvalidBtn.classList.toggle('hidden', invalidCount === 0);
}

function renderBanner(filteredCount) {
  const { total, blankLinesSkipped, duplicateCount } = state.batch.summary;
  const messages = [];

  if (blankLinesSkipped > 0) {
    messages.push(`${blankLinesSkipped} blank line${blankLinesSkipped === 1 ? '' : 's'} skipped`);
  }
  if (duplicateCount > 0) {
    messages.push(`${duplicateCount} duplicate entr${duplicateCount === 1 ? 'y' : 'ies'} flagged`);
  }
  if (filteredCount !== total) {
    messages.push(`Showing ${filteredCount} of ${total} entries`);
  }

  if (messages.length === 0) {
    els.batchBanner.classList.add('hidden');
    els.batchBanner.textContent = '';
    return;
  }

  els.batchBanner.classList.remove('hidden');
  els.batchBanner.innerHTML = `<span>${escapeHtml(messages.join(' \u00b7 '))}</span><span>Click any row to inspect character anatomy</span>`;
}

function buildDiagnosticHtml(item) {
  const parts = [];

  if (item.valid) {
    if (item.kind === 'CIN') {
      const nicText = item.nicSector ? `NIC ${item.nicCode} \u00b7 ${item.nicSector}` : `NIC ${item.nicCode}`;
      parts.push(`<div class="valid-summary">${escapeHtml(nicText)}</div>`);
    } else {
      parts.push(`<div class="valid-summary">LLP series ${escapeHtml(item.segments[0]?.value || '')}, serial #${escapeHtml(item.rocSerial)}</div>`);
    }
  } else if (item.errors.length === 1) {
    parts.push(`<p class="diag-single">${escapeHtml(item.errors[0])}</p>`);
  } else if (item.errors.length > 1) {
    parts.push(`<ul class="diag-list">${item.errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>`);
  }

  if (item.notes.length > 0) {
    for (const note of item.notes) {
      parts.push(`<span class="note-inline">${escapeHtml(note)}</span>`);
    }
  }

  if (item.suggestion) {
    parts.push(
      `<button type="button" class="fix-btn" data-fix-line="${item.lineNumber}" data-fix-value="${escapeHtml(item.suggestion)}">Apply fix &rarr; ${escapeHtml(item.suggestion)}</button>`
    );
  }

  return parts.join('');
}

function buildDetailDrawerHtml(item) {
  const segHtml =
    item.segments.length > 0
      ? `<div class="detail-segments">${item.segments
          .map((seg) => {
            const cls = seg.valid ? `seg-${seg.role}` : 'is-bad';
            return `
              <div class="detail-seg-box ${cls}">
                <span class="detail-seg-label">${escapeHtml(seg.label)}</span>
                <span class="detail-seg-value">${escapeHtml(seg.value)}</span>
                <span class="detail-seg-desc">${escapeHtml(seg.title)}</span>
              </div>
            `;
          })
          .join('')}</div>`
      : '';

  const metaItems = [];
  if (item.kind === 'CIN') {
    if (item.nicCode) {
      metaItems.push(`<span><strong>NIC Code:</strong> ${escapeHtml(item.nicCode)} (${escapeHtml(item.nicSector)})</span>`);
    }
    if (item.stateNote) {
      metaItems.push(`<span><strong>Jurisdiction:</strong> ${escapeHtml(item.stateNote)}</span>`);
    }
    if (item.rocSerial) {
      metaItems.push(`<span><strong>RoC Serial:</strong> ${escapeHtml(item.rocSerial)}</span>`);
    }
  } else if (item.kind === 'LLPIN') {
    metaItems.push('<span><strong>Registry Scope:</strong> Pan-India LLP Registry (MCA)</span>');
    metaItems.push(`<span><strong>Listing Rule:</strong> ${escapeHtml(item.listedDetail || 'LLPs cannot list equity')}</span>`);
  }

  if (item.isDuplicate) {
    metaItems.push(`<span><strong>Duplicate:</strong> Matches line #${item.duplicateOfLine}</span>`);
  }

  if (item.raw !== item.normalized) {
    metaItems.push(`<span><strong>Raw input:</strong> <code>${escapeHtml(item.raw)}</code></span>`);
  }

  const metaHtml = metaItems.length > 0 ? `<div class="detail-meta-grid">${metaItems.join('')}</div>` : '';

  return `<tr class="detail-row"><td colspan="9"><div class="detail-panel">${segHtml}${metaHtml}</div></td></tr>`;
}

function buildRowHtml(item) {
  const isExpanded = state.expandedLines.has(item.lineNumber);
  const rowClasses = ['result-row'];
  if (!item.valid) rowClasses.push('row-invalid');
  if (isExpanded) rowClasses.push('row-expanded');

  const statusHtml = item.valid
    ? '<span class="status-pill status-valid">Valid</span>'
    : '<span class="status-pill status-invalid">Invalid</span>';

  let entityClass = 'entity-invalid';
  if (item.valid && item.kind === 'CIN') entityClass = 'entity-company';
  if (item.valid && item.kind === 'LLPIN') entityClass = 'entity-llp';
  const entityHtml = `<span class="entity-pill ${entityClass}">${escapeHtml(item.entity)}</span>`;

  const badges = [];
  if (item.isDuplicate) {
    badges.push(`<span class="mini-badge mini-dup">Duplicate of #${item.duplicateOfLine}</span>`);
  }
  if (item.raw !== item.normalized && item.raw.toUpperCase() === item.normalized) {
    badges.push('<span class="mini-badge mini-norm">normalized</span>');
  }
  const badgesHtml = badges.length > 0 ? `<div class="id-badges">${badges.join('')}</div>` : '';

  const stateCellHtml =
    item.stateCode && item.state !== '—'
      ? `${escapeHtml(item.state)}<span class="sub-val">Code: ${escapeHtml(item.stateCode)}</span>`
      : `<span class="${item.state === '—' ? 'muted-val' : ''}">${escapeHtml(item.state)}</span>`;

  const typeCellHtml =
    item.companyTypeCode && item.companyType !== '—'
      ? `${escapeHtml(item.companyType)}<span class="sub-val">${escapeHtml(item.companyTypeCode)}</span>`
      : `<span class="${item.companyType === '—' ? 'muted-val' : ''}">${escapeHtml(item.companyType)}</span>`;

  const listedHtml = item.listed === '—' ? '<span class="muted-val">&mdash;</span>' : escapeHtml(item.listed);
  const yearHtml = item.year === '—' ? '<span class="muted-val">&mdash;</span>' : escapeHtml(item.year);

  const mainRow = `
    <tr class="${rowClasses.join(' ')}" data-line="${item.lineNumber}" tabindex="0" aria-expanded="${isExpanded}">
      <td class="col-line" data-label="Line">${item.lineNumber}</td>
      <td class="col-id" data-label="Identifier">
        <div class="id-cell">
          <span class="id-code">${escapeHtml(item.normalized)}</span>
          ${badgesHtml}
        </div>
      </td>
      <td class="col-status" data-label="Status">${statusHtml}</td>
      <td class="col-entity" data-label="Entity">${entityHtml}</td>
      <td class="col-listed" data-label="Listing">${listedHtml}</td>
      <td class="col-state" data-label="State / RoC">${stateCellHtml}</td>
      <td class="col-year" data-label="Year">${yearHtml}</td>
      <td class="col-type" data-label="Company Type">${typeCellHtml}</td>
      <td class="col-details" data-label="Details">${buildDiagnosticHtml(item)}</td>
    </tr>
  `;

  return isExpanded ? mainRow + buildDetailDrawerHtml(item) : mainRow;
}

function render() {
  renderInputMeta();

  const hasEntries = state.batch.summary.total > 0;
  els.emptyState.classList.toggle('hidden', hasEntries);
  els.resultsSection.classList.toggle('hidden', !hasEntries);
  els.backToTopBtn.classList.toggle('hidden', state.batch.summary.total < 25);

  if (!hasEntries) {
    els.resultsBody.innerHTML = '';
    return;
  }

  renderFilterPills();

  const filtered = getFilteredItems();
  renderBanner(filtered.length);

  if (filtered.length === 0) {
    els.resultsBody.innerHTML = '';
    els.noFilterMatch.classList.remove('hidden');
    els.paginationBar.classList.add('hidden');
    return;
  }

  els.noFilterMatch.classList.add('hidden');

  const visibleSlice = filtered.slice(0, state.renderLimit);
  els.resultsBody.innerHTML = visibleSlice.map(buildRowHtml).join('');

  if (filtered.length > visibleSlice.length) {
    els.paginationBar.classList.remove('hidden');
    els.paginationInfo.textContent = `Showing ${visibleSlice.length} of ${filtered.length} matching entries`;
  } else {
    els.paginationBar.classList.add('hidden');
  }
}

function applyFixToLine(lineNumber, newValue) {
  const lines = els.cinInput.value.split(/\r?\n/);
  const idx = lineNumber - 1;
  if (idx >= 0 && idx < lines.length) {
    lines[idx] = newValue;
    els.cinInput.value = lines.join('\n');
    runParse();
    showToast(`Updated line ${lineNumber} to ${newValue}`);
  }
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function exportCsv() {
  const items = getFilteredItems();
  if (items.length === 0) {
    showToast('No rows to export.');
    return;
  }

  const headers = [
    'Line',
    'Raw Input',
    'Normalized',
    'Valid',
    'Entity',
    'Listing Status',
    'State / RoC',
    'State Code',
    'Year of Incorporation',
    'Company Type',
    'Type Code',
    'NIC Code',
    'NIC-2004 Sector',
    'RoC Serial',
    'Duplicate Of Line',
    'Errors',
    'Notes',
  ];

  const rows = [headers.map(escapeCsvCell).join(',')];
  for (const item of items) {
    rows.push(
      [
        item.lineNumber,
        item.raw,
        item.normalized,
        item.valid ? 'Valid' : 'Invalid',
        item.entity,
        item.listed,
        item.state,
        item.stateCode,
        item.year,
        item.companyType,
        item.companyTypeCode,
        item.nicCode,
        item.nicSector,
        item.rocSerial,
        item.isDuplicate ? item.duplicateOfLine : '',
        item.errors.join(' | '),
        item.notes.join(' | '),
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  const csvContent = '\uFEFF' + rows.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `filesure-cin-report-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast(`Exported ${items.length} row${items.length === 1 ? '' : 's'} to CSV`);
}

function handleUploadedFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const raw = String(reader.result ?? '');
    const isCsv = file.name.toLowerCase().endsWith('.csv');
    let text = raw;

    if (isCsv) {
      const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
      const firstColLines = lines.map((line) => {
        const cleaned = line.trim();
        if (cleaned.startsWith('"')) {
          const endQuote = cleaned.indexOf('"', 1);
          if (endQuote > 0) return cleaned.slice(1, endQuote);
        }
        return cleaned.split(',')[0].trim();
      });
      // Skip common CSV header row if present
      if (firstColLines.length > 0 && /^(cin|llpin|identifier|cin\s*\/\s*llpin)$/i.test(firstColLines[0])) {
        firstColLines.shift();
      }
      text = firstColLines.join('\n');
    }

    setInputText(text, `Loaded ${file.name}`);
  };
  reader.readAsText(file);
}

function renderFormatGuide() {
  const typeCards = Object.entries(COMPANY_TYPES)
    .map(
      ([code, info]) => `
      <div class="guide-item">
        <code>${escapeHtml(code)}</code> &mdash; ${escapeHtml(info.label)}
        <span>${escapeHtml(info.description)}</span>
      </div>`
    )
    .join('');

  const stateCards = Object.entries(STATE_ROC_CODES)
    .map(
      ([code, info]) => `
      <div class="guide-item">
        <code>${escapeHtml(code)}</code> &mdash; ${escapeHtml(info.state)}
        <span>${escapeHtml(info.note)}</span>
      </div>`
    )
    .join('');

  els.guideContent.innerHTML = `
    <div class="guide-section">
      <h3>21-Character CIN Structure</h3>
      <p>Format: <code>[L|U][5-digit NIC][2-letter State/RoC][4-digit Year][3-letter Type][6-digit Serial]</code></p>
      <p>Example: <code>L17110MH1973PLC019786</code> &rarr; Listed, NIC 17110 (Textiles), Maharashtra, incorporated 1973, Public Limited, RoC serial 019786.</p>
    </div>
    <div class="guide-section">
      <h3>LLPIN Structure</h3>
      <p>Format: <code>[3 Letters]-[4 Digits]</code> (e.g., <code>AAA-1234</code>, serial 0001&ndash;9999). LLPINs are sequential and do not encode state or year. Under Indian law, LLPs cannot list equity.</p>
    </div>
    <div class="guide-section">
      <h3>MCA Company Type Codes (Positions 13&ndash;15)</h3>
      <div class="guide-grid">${typeCards}</div>
    </div>
    <div class="guide-section">
      <h3>MCA State &amp; RoC Codes (Positions 7&ndash;8)</h3>
      <div class="guide-grid">${stateCards}</div>
    </div>
  `;
}

function openGuide() {
  if (!els.guideContent.hasChildNodes()) {
    renderFormatGuide();
  }
  els.guideModal.classList.remove('hidden');
  els.closeGuideBtn.focus();
}

function closeGuide() {
  els.guideModal.classList.add('hidden');
  els.openGuideBtn.focus();
}

function bindEvents() {
  els.cinInput.addEventListener('input', scheduleParse);

  els.loadSampleBtn.addEventListener('click', () => setInputText(MIXED_SAMPLE, 'Loaded mixed sample (9 entries)'));
  els.loadTrickyBtn.addEventListener('click', () => setInputText(TRICKY_SAMPLE, 'Loaded tricky edge cases'));
  els.load500Btn.addEventListener('click', () => setInputText(generateBulkSample(500), 'Generated 500-line test batch'));

  document.querySelectorAll('.load-one-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-value') || '';
      setInputText(val);
      els.cinInput.focus();
    });
  });

  els.clearBtn.addEventListener('click', () => {
    setInputText('');
    els.cinInput.focus();
  });

  els.pasteBtn.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setInputText(text, 'Pasted from clipboard');
      } else {
        showToast('Clipboard is empty.');
      }
    } catch {
      els.cinInput.focus();
      showToast('Press Ctrl+V / Cmd+V in the box to paste.');
    }
  });

  els.fileUpload.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    handleUploadedFile(file);
    els.fileUpload.value = '';
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    els.dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      els.dropZone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    els.dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      els.dropZone.classList.remove('drag-over');
    });
  });

  els.dropZone.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handleUploadedFile(file);
    }
  });

  els.filterPills.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    state.filter = btn.getAttribute('data-filter');
    state.renderLimit = PAGE_CHUNK;
    render();
  });

  els.searchFilter.addEventListener('input', () => {
    state.search = els.searchFilter.value;
    state.renderLimit = PAGE_CHUNK;
    render();
  });

  els.resetFiltersBtn.addEventListener('click', () => {
    state.filter = 'all';
    state.search = '';
    els.searchFilter.value = '';
    render();
  });

  els.resultsBody.addEventListener('click', (e) => {
    const fixBtn = e.target.closest('[data-fix-line]');
    if (fixBtn) {
      e.stopPropagation();
      const ln = Number(fixBtn.getAttribute('data-fix-line'));
      const val = fixBtn.getAttribute('data-fix-value');
      applyFixToLine(ln, val);
      return;
    }

    const row = e.target.closest('tr.result-row');
    if (!row) return;
    const ln = Number(row.getAttribute('data-line'));
    if (state.expandedLines.has(ln)) {
      state.expandedLines.delete(ln);
    } else {
      state.expandedLines.add(ln);
    }
    render();
  });

  els.resultsBody.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const row = e.target.closest('tr.result-row');
    if (!row || e.target.closest('button')) return;
    e.preventDefault();
    const ln = Number(row.getAttribute('data-line'));
    if (state.expandedLines.has(ln)) {
      state.expandedLines.delete(ln);
    } else {
      state.expandedLines.add(ln);
    }
    render();
  });

  els.copyInvalidBtn.addEventListener('click', async () => {
    const invalidLines = state.batch.items.filter((i) => !i.valid).map((i) => i.raw);
    if (invalidLines.length === 0) return;
    try {
      await navigator.clipboard.writeText(invalidLines.join('\n'));
      showToast(`Copied ${invalidLines.length} invalid line${invalidLines.length === 1 ? '' : 's'}`);
    } catch {
      showToast('Clipboard permission denied — export CSV instead.');
    }
  });

  els.exportCsvBtn.addEventListener('click', exportCsv);

  els.loadMoreBtn.addEventListener('click', () => {
    state.renderLimit += PAGE_CHUNK;
    render();
  });

  els.showAllBtn.addEventListener('click', () => {
    state.renderLimit = Infinity;
    render();
  });

  els.backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  els.openGuideBtn.addEventListener('click', openGuide);
  els.closeGuideBtn.addEventListener('click', closeGuide);
  els.guideModal.addEventListener('click', (e) => {
    if (e.target === els.guideModal) closeGuide();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.guideModal.classList.contains('hidden')) {
      closeGuide();
    }
  });
}

bindEvents();
render();
