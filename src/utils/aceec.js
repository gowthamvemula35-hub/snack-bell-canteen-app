
// ========================================================================
// ACE ENGINEERING COLLEGE (ACEEC) ROLL NUMBER VALIDATION & METADATA ENGINE
// Format: YY + AG + E + A + BB + SS (10 Characters)
// ========================================================================
export const ACEEC_BRANCHES = {
  '01': { short: 'CE', full: 'Civil Engineering' },
  '02': { short: 'EEE', full: 'Electrical & Electronics Engineering' },
  '03': { short: 'ME', full: 'Mechanical Engineering' },
  '04': { short: 'ECE', full: 'Electronics & Communication Engineering' },
  '05': { short: 'CSE', full: 'Computer Science & Engineering' },
  '12': { short: 'IT', full: 'Information Technology' },
  '66': { short: 'CSM', full: 'CSE – AI & ML' },
  '67': { short: 'CSD', full: 'CSE – Data Science' },
  '69': { short: 'CSO', full: 'CSE – IoT' },
  '72': { short: 'AI&DS', full: 'Artificial Intelligence & Data Science' },
};


export const ACEEC_MASTER_REGEX =
  /^(2[2-6])AG([15])A(01|02|03|04|05|12|66|67|69|72)(?!00)[0-9A-Z]{2}$/;


export const parseAceecRollMetadata = (rollNumber) => {
  const normalized = String(rollNumber || '').trim().toUpperCase();
  if (!ACEEC_MASTER_REGEX.test(normalized)) return null;

  const yy = parseInt(normalized.slice(0, 2), 10);
  const entryCode = normalized.charAt(4); // '1' Regular | '5' Lateral Entry
  const branchCode = normalized.slice(6, 8);
  const serial = normalized.slice(8, 10);

  const isLateral = entryCode === '5';
  const cohortStart = isLateral ? 2000 + yy - 1 : 2000 + yy;
  const cohortEndShort = String((cohortStart + 4) % 100).padStart(2, '0');
  const batchLabel = `${cohortStart}–${cohortEndShort} Batch${
    isLateral ? ' (Lateral Entry)' : ''
  }`;

  const branchInfo = ACEEC_BRANCHES[branchCode] || {
    short: branchCode,
    full: 'B.Tech Department',
  };

  return {
    rollNumber: normalized,
    admissionYear: 2000 + yy,
    entryCode,
    entryLabel: isLateral ? 'Lateral Entry' : 'Regular',
    branchCode,
    deptShort: branchInfo.short,
    deptFull: branchInfo.full,
    serial,
    batchLabel,
  };
};


export const validateAceecRollNumber = (input) => {
  const normalized = String(input || '').trim().toUpperCase();
  const segments = {
    year: 'pending',
    college: 'pending',
    entry: 'pending',
    course: 'pending',
    branch: 'pending',
    serial: 'pending',
  };

  if (!normalized) {
    return {
      normalized,
      isValid: false,
      error: '',
      segments,
      metadata: null,
    };
  }

  if (normalized.includes('@') || /^ADMIN/i.test(normalized) || /^FAC/i.test(normalized)) {
    segments.year = 'invalid';
    return {
      normalized,
      isValid: false,
      error:
        'Student portal accepts only valid ACEEC student roll numbers (Admin/Faculty IDs and emails are blocked).',
      segments,
      metadata: null,
    };
  }

  let firstError = '';

  if (normalized.length >= 2) {
    const yyStr = normalized.slice(0, 2);
    if (!/^\d{2}$/.test(yyStr)) {
      segments.year = 'invalid';
      firstError =
        'Invalid admission year (chars 1–2). Must be a 2-digit active ACEEC batch year (22–26).';
    } else {
      const yyNum = parseInt(yyStr, 10);
      if (yyNum <= 21) {
        segments.year = 'invalid';
        firstError = 'This batch has graduated. Only active ACEEC students can log in.';
      } else if (yyNum < 22 || yyNum > 26) {
        segments.year = 'invalid';
        firstError = 'Invalid admission year (chars 1–2). Active ACEEC batches are 22 to 26.';
      } else {
        segments.year = 'valid';
      }
    }
  } else if (!/^\d$/.test(normalized)) {
    segments.year = 'invalid';
    firstError = 'Roll number must start with 2-digit admission year (22–26).';
  }

  if (normalized.length >= 4) {
    const collegeStr = normalized.slice(2, 4);
    if (collegeStr === 'AG') {
      segments.college = 'valid';
    } else {
      segments.college = 'invalid';
      if (!firstError) {
        firstError =
          'Invalid college code. Only ACE Engineering College (AG) roll numbers are permitted.';
      }
    }
  } else if (normalized.length === 3 && normalized.charAt(2) !== 'A') {
    segments.college = 'invalid';
    if (!firstError) {
      firstError =
        'Invalid college code. Only ACE Engineering College (AG) roll numbers are permitted.';
    }
  }

  if (normalized.length >= 5) {
    const entryChar = normalized.charAt(4);
    if (entryChar === '1' || entryChar === '5') {
      segments.entry = 'valid';
    } else {
      segments.entry = 'invalid';
      if (!firstError) {
        firstError =
          'Invalid entry type (char 5). Must be 1 (Regular) or 5 (Lateral Entry).';
      }
    }
  }

  if (normalized.length >= 6) {
    const courseChar = normalized.charAt(5);
    if (courseChar === 'A') {
      segments.course = 'valid';
    } else {
      segments.course = 'invalid';
      if (!firstError) {
        firstError = 'Invalid course code (char 6). Must strictly be A (B.Tech).';
      }
    }
  }

  if (normalized.length >= 8) {
    const branchStr = normalized.slice(6, 8);
    if (Object.prototype.hasOwnProperty.call(ACEEC_BRANCHES, branchStr)) {
      segments.branch = 'valid';
    } else {
      segments.branch = 'invalid';
      if (!firstError) {
        firstError = 'Invalid ACEEC department code.';
      }
    }
  }

  if (normalized.length === 10) {
    const serialStr = normalized.slice(8, 10);
    if (/^[0-9A-Z]{2}$/.test(serialStr) && serialStr !== '00') {
      segments.serial = 'valid';
    } else {
      segments.serial = 'invalid';
      if (!firstError) {
        firstError =
          'Invalid student serial (chars 9–10). Must be 2 alphanumeric characters (01–99 or A0–ZZ), excluding 00.';
      }
    }
  } else if (normalized.length === 9 && !/^[0-9A-Z]$/.test(normalized.charAt(8))) {
    segments.serial = 'invalid';
    if (!firstError) {
      firstError = 'Invalid student serial (chars 9–10). Only 0–9 and A–Z are allowed.';
    }
  }

  if (!firstError && normalized.length < 10) {
    firstError = `Incomplete roll number (${normalized.length}/10 characters). Format: YYAG1ABBSS.`;
  }

  const isValid =
    normalized.length === 10 && ACEEC_MASTER_REGEX.test(normalized) && !firstError;

  return {
    normalized,
    isValid,
    error: isValid ? '' : firstError || 'Invalid ACEEC student roll number format.',
    segments,
    metadata: isValid ? parseAceecRollMetadata(normalized) : null,
  };
};
