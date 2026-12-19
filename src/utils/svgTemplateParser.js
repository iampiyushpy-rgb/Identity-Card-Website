/**
 * Utilities for parsing uploaded SVG ID card templates, auto-detecting student
 * data placeholders/labels and photo frames, and resolving student values.
 */

export const CUSTOM_SYSTEM_FONTS_KEY = 'idcard_custom_system_fonts_v1';

export const ID_CARD_FONT_OPTIONS = [
  { label: 'Inter (Default)', value: '"Inter", system-ui, sans-serif' },
  { label: 'System Font (OS Default)', value: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' },
  { label: 'Poppins', value: '"Poppins", sans-serif' },
  { label: 'Roboto', value: '"Roboto", sans-serif' },
  { label: 'Montserrat', value: '"Montserrat", sans-serif' },
  { label: 'Lato', value: '"Lato", sans-serif' },
  { label: 'Open Sans', value: '"Open Sans", sans-serif' },
  { label: 'Oswald (Condensed)', value: '"Oswald", sans-serif' },
  { label: 'Arial / Clean Sans', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Trebuchet MS', value: '"Trebuchet MS", Helvetica, sans-serif' },
  { label: 'Georgia (Serif)', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Playfair Display (Serif)', value: '"Playfair Display", Georgia, serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Roboto Mono (Monospace)', value: '"Roboto Mono", "Courier New", monospace' },
];

export const loadCustomSystemFonts = () => {
  try {
    const raw = localStorage.getItem(CUSTOM_SYSTEM_FONTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((f) => f && f.label && f.value) : [];
  } catch {
    return [];
  }
};

export const ensureCustomFontsLoaded = (fontsList = null) => {
  if (typeof document === 'undefined') return;
  const fonts = fontsList || loadCustomSystemFonts();
  const styleId = 'idcard-custom-system-fonts';
  let styleEl = document.getElementById(styleId);
  const faceCss = fonts
    .filter((f) => f.dataUrl && f.familyName)
    .map(
      (f) =>
        `@font-face { font-family: "${String(f.familyName).replace(/"/g, '')}"; src: url("${f.dataUrl}"); font-display: swap; }`
    )
    .join('\n');
  if (!faceCss) {
    if (styleEl) styleEl.textContent = '';
    return;
  }
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = faceCss;
};

export const saveCustomSystemFonts = (fonts) => {
  try {
    localStorage.setItem(CUSTOM_SYSTEM_FONTS_KEY, JSON.stringify(fonts));
  } catch {
    // ignore storage quota errors
  }
  ensureCustomFontsLoaded(fonts);
};

export const STUDENT_FIELD_OPTIONS = [
  { key: 'full_name', label: 'Student Name' },
  { key: 'class_section', label: 'Class & Section' },
  { key: 'class_name', label: 'Class Only' },
  { key: 'section_name', label: 'Section Only' },
  { key: 'roll_number', label: 'Roll No' },
  { key: 'admission_number', label: 'Admission No' },
  { key: 'father_name', label: 'Father Name' },
  { key: 'mother_name', label: 'Mother Name' },
  { key: 'dob', label: 'Date of Birth' },
  { key: 'blood_group', label: 'Blood Group' },
  { key: 'emergency_contact', label: 'Mobile No' },
  { key: 'address', label: 'Address' },
  { key: 'session_name', label: 'Session' },
  { key: 'photo_number', label: 'Photo No' },
  { key: 'school_name', label: 'School Name' },
  { key: 'principal_name', label: 'Principal Name' },
];

export const TEACHER_FIELD_OPTIONS = [
  { key: 'full_name', label: 'Teacher Name' },
  { key: 'employee_id', label: 'Employee ID' },
  { key: 'designation', label: 'Designation' },
  { key: 'qualification', label: 'Qualification' },
  { key: 'father_name', label: 'Father / Guardian Name' },
  { key: 'dob', label: 'Date of Birth' },
  { key: 'blood_group', label: 'Blood Group' },
  { key: 'emergency_contact', label: 'Phone / Mobile' },
  { key: 'email', label: 'Email' },
  { key: 'address', label: 'Address' },
  { key: 'joining_date', label: 'Joining Date' },
  { key: 'school_name', label: 'School Name' },
  { key: 'principal_name', label: 'Principal Name' },
];

const LABEL_FIELD_RULES = [
  { fieldKey: 'photo_number', label: 'Photo No', aliases: ['photo number', 'photo no', 'pic no', 'photo id'] },
  { fieldKey: 'father_name', label: 'Father Name', aliases: ["father's name", 'father name', 'f name', 'f.name', 'guardian name', 'guardian'] },
  { fieldKey: 'mother_name', label: 'Mother Name', aliases: ["mother's name", 'mother name', 'm name', 'm.name'] },
  { fieldKey: 'roll_number', label: 'Roll No', aliases: ['roll number', 'roll no', 'roll #', 'roll'] },
  { fieldKey: 'admission_number', label: 'Admission No', aliases: ['admission number', 'admission no', 'adm number', 'adm no', 'registration no', 'reg no', 'student id', 'id no'] },
  { fieldKey: 'dob', label: 'Date of Birth', aliases: ['date of birth', 'birth date', 'd.o.b', 'dob'] },
  { fieldKey: 'blood_group', label: 'Blood Group', aliases: ['blood group', 'b.group', 'b group', 'blood', 'b.g'] },
  { fieldKey: 'emergency_contact', label: 'Mobile No', aliases: ['mobile number', 'mobile no', 'mob number', 'mob no', 'phone number', 'phone no', 'contact no', 'emergency contact', 'mobile', 'phone', 'mob', 'contact', 'tel'] },
  { fieldKey: 'address', label: 'Address', aliases: ['residential address', 'permanent address', 'address', 'addr'] },
  { fieldKey: 'class_section', label: 'Class', aliases: ['class & sec', 'class and section', 'class/sec', 'class'] },
  { fieldKey: 'section_name', label: 'Section', aliases: ['section', 'sec'] },
  { fieldKey: 'session_name', label: 'Session', aliases: ['academic session', 'session'] },
  { fieldKey: 'full_name', label: 'Student Name', aliases: ['student name', 'full name', 'candidate name', 'pupil name', 'name'] },
];

const TOKEN_FIELD_MAP = {
  name: 'full_name',
  full_name: 'full_name',
  student_name: 'full_name',
  first_name: 'full_name',
  class: 'class_section',
  class_name: 'class_name',
  class_section: 'class_section',
  section: 'section_name',
  section_name: 'section_name',
  roll: 'roll_number',
  roll_no: 'roll_number',
  roll_number: 'roll_number',
  admission: 'admission_number',
  adm_no: 'admission_number',
  admission_number: 'admission_number',
  id: 'admission_number',
  father_name: 'father_name',
  f_name: 'father_name',
  guardian: 'father_name',
  mother_name: 'mother_name',
  m_name: 'mother_name',
  dob: 'dob',
  date_of_birth: 'dob',
  blood: 'blood_group',
  blood_group: 'blood_group',
  phone: 'emergency_contact',
  mobile: 'emergency_contact',
  mob_no: 'emergency_contact',
  emergency_contact: 'emergency_contact',
  address: 'address',
  session: 'session_name',
  session_name: 'session_name',
  photo_no: 'photo_number',
  photo_number: 'photo_number',
  school_name: 'school_name',
  principal_name: 'principal_name',
  employee_id: 'employee_id',
  emp_id: 'employee_id',
  teacher_id: 'employee_id',
  designation: 'designation',
  qualification: 'qualification',
  joining_date: 'joining_date',
  email: 'email',
};

const LABEL_MAP_BY_KEY = STUDENT_FIELD_OPTIONS.reduce((acc, item) => {
  acc[item.key] = item.label;
  return acc;
}, {});

function formatDob(rawDob) {
  if (!rawDob) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(rawDob));
  if (match) return `${match[3]}-${match[2]}-${match[1]}`;
  return String(rawDob);
}

const EXTRA_FIELD_ALIASES = {
  full_name: ['full name', 'student name', 'students name', 'name', 'candidate name', 'pupil name'],
  class_name: ['class name', 'class', 'cls', 'grade', 'standard', 'std'],
  section_name: ['section name', 'section', 'sec'],
  roll_number: ['roll number', 'roll no', 'rollno', 'roll', 'r no'],
  admission_number: ['admission number', 'admission no', 'adm number', 'adm no', 'admno', 'reg no', 'registration no', 'student id'],
  father_name: ['father name', 'fathers name', 'father s name', 'f name', 'fname', 'father', 'guardian name', 'guardian'],
  mother_name: ['mother name', 'mothers name', 'mother s name', 'm name', 'mname', 'mother'],
  dob: ['date of birth', 'd o b', 'dob', 'birth date', 'birthdate'],
  blood_group: ['blood group', 'b g', 'b group', 'blood'],
  emergency_contact: [
    'emergency contact', 'emergency phone', 'mobile number', 'mobile no', 'mobileno',
    'mob number', 'mob no', 'mobno', 'phone number', 'phone no', 'phoneno',
    'contact number', 'contact no', 'whatsapp no', 'whatsapp', 'mobile', 'phone', 'contact', 'mob', 'tel',
  ],
  address: [
    'address', 'residential address', 'permanent address', 'present address',
    'home address', 'full address', 'addr', 'village', 'vill', 'at po',
  ],
  session_name: ['session name', 'academic session', 'session'],
  photo_number: ['photo number', 'photo no', 'photono', 'photo id', 'image no', 'img no', 'pic no'],
  employee_id: ['employee id', 'emp id', 'emp no', 'teacher id', 'staff id', 'faculty id'],
  designation: ['designation', 'desig', 'post', 'role'],
  qualification: ['qualification', 'qual', 'degree', 'education'],
  email: ['email', 'email id', 'e mail'],
  joining_date: ['joining date', 'date of joining', 'doj', 'd o j'],
};

function normalizeExtraKey(key) {
  return String(key || '')
    .toLowerCase()
    .replace(/['’._\-/:()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findInExtraFields(extraFields, fieldKey) {
  if (!extraFields || typeof extraFields !== 'object') return '';
  const direct = extraFields[fieldKey];
  if (direct !== undefined && direct !== null && String(direct).trim() !== '') {
    return String(direct).trim();
  }
  const aliases = EXTRA_FIELD_ALIASES[fieldKey];
  if (!aliases) return '';
  const entries = Object.entries(extraFields);
  for (const alias of aliases) {
    for (const [k, v] of entries) {
      if (v === undefined || v === null || String(v).trim() === '') continue;
      if (normalizeExtraKey(k) === alias) {
        return String(v).trim();
      }
    }
  }
  return '';
}

/**
 * Resolve a mapped student or school field value for live card preview/print.
 */
export function resolveStudentFieldValue(fieldKey, student, school) {
  const s = student || {};
  const extra = s.extra_fields && typeof s.extra_fields === 'object' ? s.extra_fields : null;
  const classText = s.class_name || findInExtraFields(extra, 'class_name') || '';
  const sectionText = s.section_name || findInExtraFields(extra, 'section_name') || '';
  const fullName =
    s.full_name ||
    `${s.first_name || ''} ${s.last_name || ''}`.trim() ||
    findInExtraFields(extra, 'full_name');

  let value = '';
  switch (fieldKey) {
    case 'full_name':
      value = fullName;
      break;
    case 'class_section':
      value = classText ? (sectionText ? `${classText} - ${sectionText}` : classText) : sectionText;
      break;
    case 'class_name':
      value = classText;
      break;
    case 'section_name':
      value = sectionText;
      break;
    case 'roll_number':
      value = s.roll_number || findInExtraFields(extra, 'roll_number');
      break;
    case 'admission_number':
      value = s.admission_number || findInExtraFields(extra, 'admission_number');
      break;
    case 'father_name':
      value = s.father_name || findInExtraFields(extra, 'father_name');
      break;
    case 'mother_name':
      value = s.mother_name || findInExtraFields(extra, 'mother_name');
      break;
    case 'dob':
      value = formatDob(s.dob || findInExtraFields(extra, 'dob'));
      break;
    case 'blood_group':
      value = s.blood_group || findInExtraFields(extra, 'blood_group');
      break;
    case 'emergency_contact':
      value = s.emergency_contact || s.phone || findInExtraFields(extra, 'emergency_contact');
      break;
    case 'employee_id':
      value = s.employee_id || findInExtraFields(extra, 'employee_id');
      break;
    case 'designation':
      value = s.designation || findInExtraFields(extra, 'designation');
      break;
    case 'qualification':
      value = s.qualification || findInExtraFields(extra, 'qualification');
      break;
    case 'email':
      value = s.email || findInExtraFields(extra, 'email');
      break;
    case 'joining_date':
      value = formatDob(s.joining_date || findInExtraFields(extra, 'joining_date'));
      break;
    case 'address':
      value = s.address || findInExtraFields(extra, 'address');
      break;
    case 'session_name':
      value = s.session_name || findInExtraFields(extra, 'session_name');
      break;
    case 'photo_number':
      value = s.photo_number || findInExtraFields(extra, 'photo_number');
      break;
    case 'school_name':
      value = s.school_name || school?.name || '';
      break;
    case 'principal_name':
      value = school?.principal_name || s.principal_name || '';
      break;
    default:
      value = extra?.[fieldKey] || '';
      break;
  }

  return value || '';
}

function normalizeLabelText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[._\-:=]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchLabelRule(text) {
  const norm = normalizeLabelText(text);
  if (!norm || /school|academy|college|vidyalaya/.test(norm)) return null;
  for (const rule of LABEL_FIELD_RULES) {
    for (const alias of rule.aliases) {
      const a = normalizeLabelText(alias);
      if (norm === a || norm.startsWith(`${a} `)) {
        return rule;
      }
    }
  }
  return null;
}

function isUnsafeUri(value) {
  const compact = String(value || '').replace(/[\s\x00-\x1f]+/g, '').toLowerCase();
  if (compact.startsWith('javascript:') || compact.startsWith('vbscript:')) return true;
  if (compact.startsWith('data:') && !/^data:image\/(png|jpe?g|webp|gif);/i.test(compact)) {
    return true;
  }
  return false;
}

function sanitizeSvgDom(svgEl) {
  svgEl
    .querySelectorAll('script, foreignObject, iframe, object, embed, applet, meta, link, base')
    .forEach((node) => node.remove());

  svgEl.querySelectorAll('animate, set, animateTransform, animateMotion').forEach((node) => {
    const targetAttr = (node.getAttribute('attributeName') || '').trim().toLowerCase();
    if (targetAttr === 'href' || targetAttr === 'xlink:href' || targetAttr === 'src' || targetAttr.startsWith('on')) {
      node.remove();
    }
  });

  svgEl.querySelectorAll('style').forEach((node) => {
    const css = (node.textContent || '').toLowerCase();
    if (css.includes('@import') || css.includes('javascript:') || css.includes('expression(')) {
      node.remove();
    }
  });

  const allNodes = [svgEl, ...svgEl.querySelectorAll('*')];
  allNodes.forEach((node) => {
    Array.from(node.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      const val = (attr.value || '').trim();
      const valLower = val.toLowerCase();
      if (name.startsWith('on')) {
        node.removeAttribute(attr.name);
      } else if ((name === 'href' || name === 'xlink:href' || name === 'src') && isUnsafeUri(val)) {
        node.removeAttribute(attr.name);
      } else if (
        name === 'style' &&
        (valLower.includes('javascript:') || valLower.includes('expression(') || valLower.includes('@import'))
      ) {
        node.removeAttribute(attr.name);
      }
    });
  });

  svgEl.setAttribute('width', '100%');
  svgEl.setAttribute('height', '100%');
  if (!svgEl.getAttribute('preserveAspectRatio')) {
    svgEl.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  }
}

/**
 * Strip potentially unsafe tags/handlers from uploaded SVG markup before rendering.
 */
export function sanitizeSvgMarkup(svgText) {
  if (!svgText) return '';
  try {
    const stripped = String(svgText).replace(/<!(?:DOCTYPE|ENTITY)[^>]*>/gi, '');
    const parser = new DOMParser();
    const doc = parser.parseFromString(stripped, 'image/svg+xml');
    if (doc.querySelector('parsererror')) return '';
    const svgEl = doc.querySelector('svg');
    if (!svgEl) return '';

    sanitizeSvgDom(svgEl);
    return new XMLSerializer().serializeToString(svgEl);
  } catch {
    return '';
  }
}

/**
 * Replace any {{token}} or {token} placeholders directly inside sanitized SVG DOM text nodes.
 */
export function fillSvgPlaceholders(svgText, student, school, showPlaceholders = false) {
  const cleanSvg = sanitizeSvgMarkup(svgText);
  if (!cleanSvg) return '';

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(cleanSvg, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    if (!svgEl) return '';

    const walker = doc.createTreeWalker(svgEl, NodeFilter.SHOW_TEXT);
    const tokenRegex = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}|\{\s*([a-zA-Z0-9_]+)\s*\}/g;

    let textNode;
    while ((textNode = walker.nextNode())) {
      const parentTag = textNode.parentElement?.tagName?.toLowerCase() || '';
      if (parentTag === 'style' || parentTag === 'script') continue;
      const original = textNode.nodeValue || '';
      if (!original.includes('{')) continue;

      textNode.nodeValue = original.replace(tokenRegex, (full, doubleKey, singleKey) => {
        const rawKey = String(doubleKey || singleKey || '').toLowerCase();
        const mappedKey = TOKEN_FIELD_MAP[rawKey];
        if (!mappedKey) return full;
        return resolveStudentFieldValue(mappedKey, student, school, showPlaceholders);
      });
    }

    return new XMLSerializer().serializeToString(svgEl);
  } catch {
    return '';
  }
}

/**
 * Parse an uploaded SVG string using a hidden DOM measurement pass to detect:
 * 1. viewBox & aspectRatio
 * 2. {{token}} placeholders (handled inline in SVG) OR printed field labels (e.g. Class -, Roll No. -)
 * 3. Photo placeholder shapes/images
 */
export function detectSvgTemplateFields(svgText) {
  const fallback = {
    fileType: 'svg',
    aspectRatio: 0.6538,
    layout: 'vertical',
    photoBox: null,
    fields: [],
  };

  if (!svgText || typeof document === 'undefined') return fallback;

  const cleanSvg = sanitizeSvgMarkup(svgText);
  if (!cleanSvg) return fallback;

  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-99999px';
  wrapper.style.top = '-99999px';
  wrapper.style.width = '500px';
  wrapper.style.height = '800px';
  wrapper.style.visibility = 'hidden';
  wrapper.style.pointerEvents = 'none';
  wrapper.innerHTML = cleanSvg;

  document.body.appendChild(wrapper);

  try {
    const svgEl = wrapper.querySelector('svg');
    if (!svgEl) return fallback;

    let vbX = 0;
    let vbY = 0;
    let vbW = 340;
    let vbH = 520;
    const vbAttr = svgEl.getAttribute('viewBox');
    if (vbAttr) {
      const nums = vbAttr.trim().split(/[\s,]+/).map(Number);
      if (nums.length === 4 && nums.every((n) => !Number.isNaN(n)) && nums[2] > 0 && nums[3] > 0) {
        [vbX, vbY, vbW, vbH] = nums;
      }
    } else {
      const rect = svgEl.getBBox();
      if (rect && rect.width > 0 && rect.height > 0) {
        vbX = rect.x;
        vbY = rect.y;
        vbW = rect.width;
        vbH = rect.height;
      }
    }

    const aspectRatio = Number((vbW / vbH).toFixed(4)) || 0.6538;
    const layout = vbH > vbW ? 'vertical' : 'horizontal';
    const rootCtm = svgEl.getScreenCTM();

    const toRootRect = (el) => {
      try {
        const bbox = el.getBBox();
        const elCtm = el.getScreenCTM();
        if (!bbox || !rootCtm || !elCtm) return null;
        const rel = rootCtm.inverse().multiply(elCtm);
        const pt1 = svgEl.createSVGPoint();
        pt1.x = bbox.x;
        pt1.y = bbox.y;
        const pt2 = svgEl.createSVGPoint();
        pt2.x = bbox.x + bbox.width;
        pt2.y = bbox.y + bbox.height;
        const p1 = pt1.matrixTransform(rel);
        const p2 = pt2.matrixTransform(rel);
        return {
          x: Math.min(p1.x, p2.x) - vbX,
          y: Math.min(p1.y, p2.y) - vbY,
          width: Math.abs(p2.x - p1.x),
          height: Math.abs(p2.y - p1.y),
        };
      } catch {
        return null;
      }
    };

    const detectedFields = [];
    const seenKeys = new Set();
    let tokenCount = 0;

    svgEl.querySelectorAll('text').forEach((textEl) => {
      const rawText = (textEl.textContent || '').trim();
      if (!rawText) return;

      const tokenMatches = Array.from(rawText.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}|\{\s*([a-zA-Z0-9_]+)\s*\}/g));
      if (tokenMatches.length > 0) {
        tokenMatches.forEach((m) => {
          const key = TOKEN_FIELD_MAP[String(m[1] || m[2]).toLowerCase()];
          if (key && !seenKeys.has(key)) {
            seenKeys.add(key);
            tokenCount += 1;
          }
        });
        return;
      }

      const rule = matchLabelRule(rawText);
      if (!rule || seenKeys.has(rule.fieldKey)) return;

      const box = toRootRect(textEl);
      if (!box || box.height <= 0) return;

      seenKeys.add(rule.fieldKey);
      const style = window.getComputedStyle(textEl);
      const fillColor = style?.fill && style.fill !== 'none' && !style.fill.startsWith('url')
        ? style.fill
        : '#111827';

      const xPct = Number(Math.min(84, ((box.x + box.width) / vbW) * 100 + 1.5).toFixed(2));
      const yPct = Number(Math.max(4, Math.min(92, (box.y / vbH) * 100)).toFixed(2));
      const fontSizePct = Number(Math.max(2.3, Math.min(4.5, (box.height / vbH) * 90)).toFixed(2));

      detectedFields.push({
        id: `field_${rule.fieldKey}_${detectedFields.length + 1}`,
        fieldKey: rule.fieldKey,
        label: rule.label,
        xPct,
        yPct,
        maxWidthPct: Number(Math.max(14, 93 - xPct).toFixed(2)),
        fontSizePct,
        color: fillColor === 'rgb(255, 255, 255)' ? '#111827' : fillColor,
        fontWeight: 700,
        align: 'left',
      });
    });

    let photoBox = null;
    const explicitPhotoEl = svgEl.querySelector(
      '[id*="photo" i], [id*="avatar" i], [id*="portrait" i], [class*="photo" i], image'
    );
    if (explicitPhotoEl) {
      const box = toRootRect(explicitPhotoEl);
      if (box && box.width > vbW * 0.12 && box.height > vbH * 0.1) {
        photoBox = {
          xPct: Number(((box.x / vbW) * 100).toFixed(2)),
          yPct: Number(((box.y / vbH) * 100).toFixed(2)),
          widthPct: Number(((box.width / vbW) * 100).toFixed(2)),
          heightPct: Number(((box.height / vbH) * 100).toFixed(2)),
          borderRadius: 4,
        };
      }
    }

    if (!photoBox) {
      let bestArea = 0;
      svgEl.querySelectorAll('rect').forEach((rectEl) => {
        const box = toRootRect(rectEl);
        if (!box) return;
        const wPct = (box.width / vbW) * 100;
        const hPct = (box.height / vbH) * 100;
        const yPct = (box.y / vbH) * 100;
        const ratio = box.width / box.height;
        if (
          wPct >= 18 && wPct <= 55 &&
          hPct >= 16 && hPct <= 48 &&
          yPct >= 12 && yPct <= 64 &&
          ratio >= 0.62 && ratio <= 1.25 &&
          box.width * box.height > bestArea
        ) {
          bestArea = box.width * box.height;
          photoBox = {
            xPct: Number(((box.x / vbW) * 100).toFixed(2)),
            yPct: Number(yPct.toFixed(2)),
            widthPct: Number(wPct.toFixed(2)),
            heightPct: Number(hPct.toFixed(2)),
            borderRadius: 4,
          };
        }
      });
    }

    return {
      fileType: 'svg',
      aspectRatio,
      layout,
      tokenCount,
      photoBox,
      fields: detectedFields,
      svgContent: cleanSvg,
    };
  } finally {
    if (wrapper.parentNode) {
      wrapper.parentNode.removeChild(wrapper);
    }
  }
}
