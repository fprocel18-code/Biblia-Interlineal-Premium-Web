/**
 * Transliteración académica determinística para griego koiné y hebreo bíblico.
 * Solo se usa como apoyo de lectura cuando el corpus no incluye transliteración propia.
 */

const GREEK_MAP = {
  α: 'a', β: 'b', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'ē', θ: 'th',
  ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', ο: 'o', π: 'p',
  ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'ph', χ: 'ch', ψ: 'ps', ω: 'ō'
};

const HEBREW_CONS_MAP = {
  א: 'ʾ', ב: 'b', ג: 'g', ד: 'd', ה: 'h', ו: 'w', ז: 'z', ח: 'ḥ',
  ט: 'ṭ', י: 'y', כ: 'k', ך: 'k', ל: 'l', מ: 'm', ם: 'm', נ: 'n',
  ן: 'n', ס: 's', ע: 'ʿ', פ: 'p', ף: 'p', צ: 'ṣ', ץ: 'ṣ', ק: 'q',
  ר: 'r', ש: 'sh', ת: 't'
};

const HEBREW_NIQQUD_MAP = {
  '\u05B0': 'ə', // shewa
  '\u05B1': 'ĕ', // hatef segol
  '\u05B2': 'ă', // hatef patah
  '\u05B3': 'ŏ', // hatef qamats
  '\u05B4': 'i', // hiriq
  '\u05B5': 'ē', // tsere
  '\u05B6': 'e', // segol
  '\u05B7': 'a', // patah
  '\u05B8': 'ā', // qamats
  '\u05B9': 'ō', // holam
  '\u05BA': 'ō', // holam haser
  '\u05BB': 'u'  // qubuts
};

export function transliterateGreek(raw = '') {
  const input = String(raw || '').normalize('NFD');
  let out = '';
  let roughNext = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '\u0314') { // espíritu áspero
      roughNext = true;
      continue;
    }
    if (ch === '\u0345') { // iota suscrita
      out += 'i';
      continue;
    }
    if (/[\u0300-\u036f]/.test(ch)) continue;
    const lower = ch.toLowerCase();
    // dígrafos γγ/γκ/γξ/γχ
    const nextRaw = (input[i + 1] || '').toLowerCase();
    if (lower === 'γ' && ['γ', 'κ', 'ξ', 'χ'].includes(nextRaw)) {
      out += 'n';
      continue;
    }
    const mapped = GREEK_MAP[lower];
    if (mapped) {
      if (roughNext) {
        if (lower === 'ρ') out += 'rh';
        else out += `h${mapped}`;
        roughNext = false;
      } else {
        out += mapped;
      }
    } else if (!/[·.,;¶[\]()ʼ'"«»]/.test(ch)) {
      out += ch;
    }
  }
  return out.trim();
}

export function transliterateHebrew(raw = '') {
  const input = String(raw || '').replace(/[\u0591-\u05AF\u05C0\u05C3]/g, '');
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '\u05BE') { out += '-'; continue; } // maqaf
    if (ch === '\u05BC' || ch === '\u05BD') continue; // dagesh/meteg
    if (ch === '\u05C1') { continue; } // shin dot
    if (ch === '\u05C2') { // sin dot: reemplaza sh anterior por s
      if (out.endsWith('sh')) out = out.slice(0, -2) + 's';
      continue;
    }
    if (HEBREW_NIQQUD_MAP[ch]) {
      out += HEBREW_NIQQUD_MAP[ch];
      continue;
    }
    if (HEBREW_CONS_MAP[ch]) {
      out += HEBREW_CONS_MAP[ch];
      continue;
    }
    if (ch === ' ') out += ' ';
  }
  return out.trim();
}

export function transliterateWord(raw, language) {
  return language === 'hebrew' ? transliterateHebrew(raw) : transliterateGreek(raw);
}
