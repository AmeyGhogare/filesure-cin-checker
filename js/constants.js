/**
 * Reference dictionaries and sample datasets for Indian CIN & LLPIN inspection.
 * Grounded in Ministry of Corporate Affairs (MCA) specifications, including
 * S.O. 4850(E) regional RoC codes and NIC-2004 2-digit divisions.
 */

export const MIN_INCORPORATION_YEAR = 1850;

export const STATE_ROC_CODES = {
  AN: { state: 'Andaman & Nicobar Islands', note: 'ROC Andaman & Nicobar' },
  AP: { state: 'Andhra Pradesh', note: 'ROC Vijayawada' },
  AR: { state: 'Arunachal Pradesh', note: 'ROC Shillong' },
  AS: { state: 'Assam', note: 'ROC Guwahati' },
  BR: { state: 'Bihar', note: 'ROC Patna' },
  CG: { state: 'Chhattisgarh', note: 'Legacy code (modern standard: CT)' },
  CH: { state: 'Chandigarh', note: 'ROC Chandigarh' },
  CT: { state: 'Chhattisgarh', note: 'ROC Bilaspur' },
  DC: { state: 'Delhi', note: 'ROC Delhi-II' },
  DD: { state: 'Dadra & Nagar Haveli and Daman & Diu', note: 'Daman & Diu (ROC Goa/Daman)' },
  DL: { state: 'Delhi', note: 'ROC Delhi' },
  DN: { state: 'Dadra & Nagar Haveli and Daman & Diu', note: 'Dadra & Nagar Haveli' },
  GA: { state: 'Goa', note: 'ROC Goa' },
  GJ: { state: 'Gujarat', note: 'ROC Ahmedabad' },
  HP: { state: 'Himachal Pradesh', note: 'ROC Himachal Pradesh' },
  HR: { state: 'Haryana', note: 'ROC Delhi & Haryana' },
  JH: { state: 'Jharkhand', note: 'ROC Ranchi' },
  JK: { state: 'Jammu & Kashmir', note: 'ROC Jammu' },
  KA: { state: 'Karnataka', note: 'ROC Bengaluru' },
  KL: { state: 'Kerala', note: 'ROC Ernakulam' },
  LA: { state: 'Ladakh', note: 'Union Territory (ROC Jammu & Ladakh)' },
  LD: { state: 'Lakshadweep', note: 'ROC Ernakulam' },
  ME: { state: 'Meghalaya', note: 'Alternative code (standard: ML; also used in Nagpur RoC refs)' },
  MH: { state: 'Maharashtra', note: 'ROC Mumbai / Pune' },
  MI: { state: 'Mizoram', note: 'Alternative code (standard: MZ)' },
  ML: { state: 'Meghalaya', note: 'ROC Shillong' },
  MN: { state: 'Manipur', note: 'ROC Shillong' },
  MP: { state: 'Madhya Pradesh', note: 'ROC Gwalior' },
  MR: { state: 'Maharashtra', note: 'ROC Mumbai-II' },
  MZ: { state: 'Mizoram', note: 'ROC Shillong' },
  NL: { state: 'Nagaland', note: 'ROC Shillong' },
  OD: { state: 'Odisha', note: 'Alternative code (standard: OR)' },
  OR: { state: 'Odisha', note: 'ROC Cuttack' },
  PB: { state: 'Punjab', note: 'ROC Chandigarh' },
  PN: { state: 'Maharashtra', note: 'ROC Pune' },
  PY: { state: 'Puducherry', note: 'ROC Puducherry' },
  RJ: { state: 'Rajasthan', note: 'ROC Jaipur' },
  SK: { state: 'Sikkim', note: 'Sikkim Registry / MCA' },
  TG: { state: 'Telangana', note: 'ROC Hyderabad' },
  TN: { state: 'Tamil Nadu', note: 'ROC Chennai' },
  TR: { state: 'Tripura', note: 'ROC Shillong' },
  TS: { state: 'Telangana', note: 'Alternative code for Telangana (ROC Hyderabad)' },
  TZ: { state: 'Tamil Nadu', note: 'ROC Coimbatore' },
  UA: { state: 'Uttarakhand', note: 'Legacy code (modern standard: UT)' },
  UK: { state: 'Uttarakhand', note: 'Alternative code (modern standard: UT)' },
  UP: { state: 'Uttar Pradesh', note: 'ROC Kanpur' },
  UR: { state: 'Uttarakhand', note: 'Legacy code (modern standard: UT)' },
  UT: { state: 'Uttarakhand', note: 'ROC Dehradun' },
  UW: { state: 'Uttar Pradesh', note: 'ROC Uttar Pradesh-II (Noida)' },
  WB: { state: 'West Bengal', note: 'ROC Kolkata' },
  WR: { state: 'West Bengal', note: 'ROC Kolkata-II' },
};

export const COMPANY_TYPES = {
  PLC: {
    label: 'Public Limited Company',
    shortLabel: 'Public Limited',
    canBeListed: true,
    description: 'Company limited by shares that may offer shares to the public.',
  },
  PTC: {
    label: 'Private Limited Company',
    shortLabel: 'Private Limited',
    canBeListed: false,
    description: 'Privately held company limited by shares; restricted from public equity offers.',
  },
  OPC: {
    label: 'One Person Company',
    shortLabel: 'One Person Co.',
    canBeListed: false,
    description: 'Private company incorporated with a single individual shareholder.',
  },
  GOI: {
    label: 'Government of India Company',
    shortLabel: 'Central Govt Co.',
    canBeListed: true,
    description: 'Enterprise in which the Central Government holds majority paid-up share capital.',
  },
  SGC: {
    label: 'State Government Company',
    shortLabel: 'State Govt Co.',
    canBeListed: true,
    description: 'Enterprise in which one or more State Governments hold majority share capital.',
  },
  NPL: {
    label: 'Section 8 / Not-for-Profit Company',
    shortLabel: 'Not-for-Profit',
    canBeListed: true,
    description: 'Licensed charitable/non-profit company applying surplus solely toward its objects.',
  },
  FTC: {
    label: 'Subsidiary of a Foreign Company',
    shortLabel: 'Foreign Subsidiary',
    canBeListed: true,
    description: 'Indian-incorporated subsidiary of a foreign body corporate.',
  },
  ULL: {
    label: 'Public Company (Unlimited Liability)',
    shortLabel: 'Public Unlimited',
    canBeListed: true,
    description: 'Public company where members have unlimited liability.',
  },
  ULT: {
    label: 'Private Company (Unlimited Liability)',
    shortLabel: 'Private Unlimited',
    canBeListed: false,
    description: 'Private company where members have unlimited liability.',
  },
  FLC: {
    label: 'Financial Leasing Company (Public)',
    shortLabel: 'Financial Leasing',
    canBeListed: true,
    description: 'Public limited company classified as a financial leasing institution.',
  },
  GAP: {
    label: 'General Association (Public)',
    shortLabel: 'General Assoc. Public',
    canBeListed: true,
    description: 'Public general association classification on the MCA registry.',
  },
  GAT: {
    label: 'General Association (Private)',
    shortLabel: 'General Assoc. Private',
    canBeListed: false,
    description: 'Private general association classification on the MCA registry.',
  },
};

export const NIC_2004_DIVISIONS = {
  '01': 'Agriculture, hunting & related services',
  '02': 'Forestry, logging & related services',
  '05': 'Fishing & aquaculture',
  '10': 'Mining of coal, lignite & peat',
  '11': 'Extraction of crude petroleum & natural gas',
  '12': 'Mining of uranium & thorium ores',
  '13': 'Mining of metal ores',
  '14': 'Other mining & quarrying',
  '15': 'Manufacture of food products & beverages',
  '16': 'Manufacture of tobacco products',
  '17': 'Manufacture of textiles',
  '18': 'Manufacture of wearing apparel & fur',
  '19': 'Tanning, leather, luggage & footwear',
  '20': 'Manufacture of wood & cork products',
  '21': 'Manufacture of paper & paper products',
  '22': 'Publishing, printing & recorded media',
  '23': 'Manufacture of coke, refined petroleum & nuclear fuel',
  '24': 'Manufacture of chemicals & chemical products',
  '25': 'Manufacture of rubber & plastic products',
  '26': 'Manufacture of non-metallic mineral products',
  '27': 'Manufacture of basic metals',
  '28': 'Manufacture of fabricated metal products',
  '29': 'Manufacture of machinery & equipment n.e.c.',
  '30': 'Manufacture of office & computing machinery',
  '31': 'Manufacture of electrical machinery & apparatus',
  '32': 'Manufacture of radio, TV & telecom equipment',
  '33': 'Manufacture of medical, precision & optical instruments',
  '34': 'Manufacture of motor vehicles & trailers',
  '35': 'Manufacture of other transport equipment',
  '36': 'Manufacture of furniture & manufacturing n.e.c.',
  '37': 'Recycling',
  '40': 'Electricity, gas, steam & hot water supply',
  '41': 'Collection, purification & distribution of water',
  '45': 'Construction',
  '50': 'Sale, maintenance & repair of motor vehicles & fuel',
  '51': 'Wholesale & commission trade',
  '52': 'Retail trade & repair of household goods',
  '55': 'Hotels & restaurants',
  '60': 'Land transport & pipeline transport',
  '61': 'Water transport',
  '62': 'Air transport',
  '63': 'Supporting transport & travel agency activities',
  '64': 'Post & telecommunications',
  '65': 'Financial intermediation',
  '66': 'Insurance & pension funding',
  '67': 'Activities auxiliary to financial intermediation',
  '70': 'Real estate activities',
  '71': 'Renting of machinery & equipment',
  '72': 'Computer & related activities',
  '73': 'Research & development',
  '74': 'Other business activities',
  '75': 'Public administration & defence',
  '80': 'Education',
  '85': 'Health & social work',
  '90': 'Sewage, refuse disposal & sanitation',
  '91': 'Membership organizations n.e.c.',
  '92': 'Recreational, cultural & sporting activities',
  '93': 'Other service activities',
  '95': 'Private households with employed persons',
  '99': 'Extra-territorial organizations & bodies',
};

export const MIXED_SAMPLE = [
  'L17110MH1973PLC019786',
  'U72900DL2015PTC284123',
  'U74999KA2021OPC145902',
  'L23201MH1959GOI011388',
  'U85300TN2019NPL129044',
  'AAA-1234',
  'AAB-4890',
  'L17110XX2099PTC019786',
  'AAA1234',
].join('\n');

export const TRICKY_SAMPLE = [
  'L27100MH1907PLC000260',
  'U72200UW2026PTC004128',
  'U17110TZ2025PTC038219',
  'L74999MH2020PTC123456',
  'L72900DL2022OPC098765',
  'u74999ka2021opc145902',
  'U74999KA2021OPC145902',
  'AAA1234',
  'AA-1234',
  'AAA-0000',
  'F01234',
  'X17110ZZ2099XYZ000000',
  'L17110MH1973PLC01978',
  'L17110 MH 1973 PLC 019786',
].join('\n');

/**
 * Generates a realistic deterministic batch of N lines containing valid companies,
 * valid LLPs, duplicates, and diverse error cases for stress-testing bulk views.
 */
export function generateBulkSample(count = 500) {
  const states = ['MH', 'DL', 'KA', 'TN', 'GJ', 'TG', 'WB', 'UP', 'RJ', 'HR', 'KL', 'PN', 'UW', 'TZ'];
  const nics = ['72900', '74999', '17110', '24230', '45200', '65993', '80904', '85110', '55101', '29100'];
  const types = ['PTC', 'PTC', 'PTC', 'PLC', 'OPC', 'NPL', 'GOI', 'SGC', 'FTC'];
  const lines = [];

  for (let i = 0; i < count; i++) {
    const mod = i % 16;
    if (mod === 3 || mod === 11) {
      // Valid LLPIN
      const a = String.fromCharCode(65 + ((i >> 4) % 26));
      const b = String.fromCharCode(65 + ((i >> 2) % 26));
      const c = String.fromCharCode(65 + (i % 26));
      const serial = String(((i * 37) % 9998) + 1).padStart(4, '0');
      lines.push(`${a}${b}${c}-${serial}`);
    } else if (mod === 7) {
      // Intentional errors of varied kinds
      const errKind = Math.floor(i / 16) % 5;
      if (errKind === 0) lines.push(`L17110XX2020PLC${String(100000 + i).slice(0, 6)}`);
      else if (errKind === 1) lines.push(`U72900MH2099PTC${String(100000 + i).slice(0, 6)}`);
      else if (errKind === 2) lines.push(`L74999DL2021PTC${String(100000 + i).slice(0, 6)}`);
      else if (errKind === 3) lines.push(`AAB${String((i % 9000) + 1000)}`);
      else lines.push(`U72900KA2018PLC${String(10000 + i).slice(0, 5)}`);
    } else if (mod === 15 && lines.length > 2) {
      // Intentional duplicate of an earlier valid entry
      lines.push(lines[0]);
    } else {
      const state = states[i % states.length];
      const nic = nics[i % nics.length];
      const type = types[i % types.length];
      const listed = type === 'PLC' || type === 'GOI' || type === 'SGC' ? (i % 4 === 0 ? 'L' : 'U') : 'U';
      const year = String(1965 + ((i * 3) % 62));
      const serial = String(100001 + i * 17).slice(0, 6);
      lines.push(`${listed}${nic}${state}${year}${type}${serial}`);
    }
  }

  return lines.join('\n');
}
