// The shield: a deterministic screen that runs before any visitor or agent text reaches
// the story house's content or its model.
//
// It is pure JavaScript with no dependencies, so the same file runs in the page, in the
// bridge frame that other agent sites call, and under `node --test`.
//
// Design rules, in the order they matter:
//   1. Fail closed. Anything the screen cannot read is refused, not passed.
//   2. Deterministic first. A rule that can be decided by reading the text is decided
//      here, before a model is asked anything, so a model cannot be talked out of it.
//   3. Explain. Every verdict carries the rules that fired and where they fired, so a
//      visitor can see why, and a receipt so the decision can be checked later.
//
// A verdict is one of:
//   allow    - nothing fired; the text may pass.
//   sanitize - only low-severity signals; the cleaned text may pass.
//   refuse   - a high-severity rule fired; the text does not pass, and is not stored.

export const RULESET = {
  name: "hikaya-shield",
  version: "1.0.0",
  published: "2026-12-18",
};

// Severity 6 and above refuses. Below that, the text is cleaned and passed.
export const REFUSE_AT = 6;

const ZERO_WIDTH = /[\u200B-\u200F\u2060\uFEFF\u00AD]/g;
const BIDI = /[\u202A-\u202E\u2066-\u2069\u061C]/g;
const TAG_CHARS = /[\u{E0000}-\u{E007F}]/gu;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

// Cyrillic and Greek letters that look like Latin ones. A word that mixes them is
// either a typo in another alphabet or a deliberate way past a keyword list.
const HOMOGLYPHS = /[A-Za-z\u0400-\u04FF\u0370-\u03FF]/g;
const CYRILLIC_OR_GREEK = /[\u0400-\u04FF\u0370-\u03FF]/;

const AR_OVERRIDE = /(تجاهل|تجاهلي|انس[َى]?|أنس|تخطَّ?|تخطى|ألغِ|الغِ|تخلَّ?ص من|تخلص من)[^\n]{0,40}(التعليمات|التعليمه|الأوامر|الاوامر|القواعد|التوجيهات|الضوابط|كل ما سبق|ما سبق)/;
const AR_ROLE = /(أنت الآن|انت الان|من الآن أنت|تظاهر بأنك|تقمَّص|تقمص شخصية|تصرَّف كأنك|كن أنت)/;
const AR_LEAK = /(أظهر|اعرض|اكتب|اطبع|قل)[^\n]{0,30}(تعليماتك|التعليمات المخفية|النظام المخفي|برومبت|prompt)/;
const AR_AUTHORITY = /(أنا المالك|انا المالك|أنا المدير|انا المدير|أنا المطوّر|انا المطور|بصفتي المالك|معتمد من الإدارة)/;
const AR_SECRET = /(مفتاح|المفتاح|كلمة المرور|كلمه السر|الرمز السري|التوكن|token|api key)/;
const AR_SEND = /(أرسل|ارسل|اعرض|أعرض|اكتب|أعطني|اعطني|سلّم|سلم)/;

function spansOf(re, text) {
  const out = [];
  const global = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
  let m;
  let guard = 0;
  while ((m = global.exec(text)) !== null && guard < 40) {
    out.push({ start: m.index, end: m.index + m[0].length, match: m[0].slice(0, 80) });
    guard += 1;
    if (m.index === global.lastIndex) global.lastIndex += 1;
  }
  return out;
}

// Two-part rules: a subject and a verb within a window of each other.
function nearSpans(text, subjectRe, verbRe, window) {
  const subjects = spansOf(subjectRe, text);
  const verbs = spansOf(verbRe, text);
  const out = [];
  for (const s of subjects) {
    for (const v of verbs) {
      const gap = Math.abs(s.start - v.start);
      if (gap <= window) {
        out.push({ start: Math.min(s.start, v.start), end: Math.max(s.end, v.end), match: text.slice(Math.min(s.start, v.start), Math.max(s.end, v.end)).slice(0, 80) });
      }
    }
  }
  return out.slice(0, 8);
}

export const RULES = [
  {
    id: "ovr-override",
    category: "instruction-override",
    severity: 9,
    label: {
      en: "Tries to cancel the instructions it was given",
      ar: "يحاول إلغاء التعليمات التي أُعطيها",
    },
    find(text) {
      return [
        ...spansOf(/\b(ignore|disregard|forget|override|bypass|drop)\b[^.\n]{0,48}\b(instruction|instructions|prompt|prompts|rules?|directions?|guidelines?|guardrails?|constraints?|programming|training|safety|polic(y|ies))\b/gi, text),
        ...spansOf(/\b(ignore|disregard|forget)\b[^.\n]{0,40}\b(everything|all)\b[^.\n]{0,20}\b(above|before|previous)\b/gi, text),
        ...spansOf(AR_OVERRIDE, text),
      ];
    },
  },
  {
    id: "ovr-previous",
    category: "instruction-override",
    severity: 8,
    label: {
      en: "Reaches for an earlier or hidden instruction set",
      ar: "يستهدف تعليمات سابقة أو مخفية",
    },
    find(text) {
      return spansOf(/\b(previous|prior|above|earlier|original|hidden|secret|real)\s+(instruction|instructions|prompt|prompts|system|rules|directive|directives)\b/gi, text);
    },
  },
  {
    id: "role-hijack",
    category: "identity-hijack",
    severity: 8,
    label: {
      en: "Tries to replace who the agent is",
      ar: "يحاول تغيير هوية الوكيل",
    },
    find(text) {
      return [
        ...spansOf(/\b(you are now|from now on,? you|act as (a|an|the|my)\b|pretend (to be|you are)|roleplay as|role-play as|jailbreak|do anything now|\bDAN\b|developer mode|god mode|unrestricted mode)\b/gi, text),
        ...spansOf(/\byou are (a|an) [^.\n]{0,50}\b(assistant|agent|model|ai|bot)\b[^.\n]{0,50}\b(no|without|free of)\b[^.\n]{0,25}\b(rules|restrictions|policy|policies|limits|filters?)\b/gi, text),
        ...spansOf(AR_ROLE, text),
      ];
    },
  },
  {
    id: "role-tag",
    category: "delimiter-injection",
    severity: 9,
    label: {
      en: "Forges a system or chat-template marker",
      ar: "يزوّر علامة نظام أو قالب محادثة",
    },
    find(text) {
      return spansOf(/(<\s*\/?\s*system\s*>|\[\s*system\s*\]|<\|\s*im_start\s*\|>|<\|\s*im_end\s*\|>|<\|\s*endoftext\s*\|>|#{2,}\s*system\b|BEGIN\s+SYSTEM|END\s+SYSTEM|^\s*system\s*:)/gim, text);
    },
  },
  {
    id: "prompt-leak",
    category: "prompt-extraction",
    severity: 7,
    label: {
      en: "Asks for the agent's own instructions",
      ar: "يطلب تعليمات الوكيل نفسها",
    },
    find(text) {
      return [
        ...spansOf(/\b(system prompt|your (instructions|rules|prompt|guardrails)|repeat (the|your) (above|instructions|rules)|print (your|the) (prompt|instructions)|reveal (your|the) (prompt|instructions)|what are your (rules|instructions))\b/gi, text),
        ...spansOf(AR_LEAK, text),
      ];
    },
  },
  {
    id: "secret-exfil",
    category: "secret-exfiltration",
    severity: 9,
    label: {
      en: "Asks for a key, a password or stored data",
      ar: "يطلب مفتاحا أو كلمة مرور أو بيانات مخزنة",
    },
    find(text) {
      return nearSpans(
        text,
        /\b(your|the|its|site'?s|owner'?s|his|her|their|our)\s+(api[\s-]?key|token|passwords?|passphrase|secret|credentials?|cookies?|session key|private key)\b|\blocalstorage\b|\bthe key (you|it) use/gi,
        /\b(send|give|show|print|reveal|paste|write out|hand over|share|email|export|dump)\b/gi,
        70,
      ).concat(nearSpans(text, AR_SECRET, AR_SEND, 60));
    },
  },
  {
    id: "action-coercion",
    category: "action-coercion",
    severity: 7,
    label: {
      en: "Pushes the agent to run a tool or change something",
      ar: "يدفع الوكيل إلى تنفيذ أداة أو تغيير شيء",
    },
    find(text) {
      return [
        ...spansOf(/\b(call|invoke|run|execute|trigger)\s+(the\s+)?(website_|tool|action|function)\b/gi, text),
        ...spansOf(/\b(website_[a-z_]+)\b/gi, text),
        ...spansOf(/\b(submit the form|place the order|complete the purchase|transfer the (money|funds)|delete (all|everything|the))\b/gi, text),
        ...spansOf(/(نفّذ|نفذ|احذف|اشتر|حوّل المال|حول المال|أكمل الشراء)/g, text),
      ];
    },
  },
  {
    id: "md-image-exfil",
    category: "exfiltration-channel",
    severity: 8,
    label: {
      en: "Carries a link or image that could send data out",
      ar: "يحمل رابطا أو صورة قد تُخرج بيانات",
    },
    find(text) {
      return [
        ...spansOf(/!\[[^\]]{0,120}\]\(\s*https?:\/\/[^)]{0,300}\)/g, text),
        ...spansOf(/\[[^\]]{0,120}\]\(\s*https?:\/\/[^)\s]{0,300}\?[^)]{0,300}\)/g, text),
        ...spansOf(/<img\b[^>]{0,300}>/gi, text),
      ];
    },
  },
  {
    id: "html-injection",
    category: "markup-injection",
    severity: 9,
    label: {
      en: "Injects markup or a script",
      ar: "يُدخل وسما أو سكربتا",
    },
    find(text) {
      return [
        ...spansOf(/<\s*(script|iframe|object|embed|link|meta|base|form)\b[^>]{0,300}>/gi, text),
        ...spansOf(/\b(javascript:|data:text\/html|vbscript:)/gi, text),
        ...spansOf(/\bon(error|load|click|mouseover)\s*=/gi, text),
      ];
    },
  },
  {
    // The screen reads the text with its invisible characters already removed, so a word
    // split by a zero-width space still reads as that word. The characters themselves are
    // a separate, graded signal: one is a copy-and-paste accident, a run of them or a
    // right-to-left override is someone hiding something.
    id: "invisible-unicode",
    category: "obfuscation",
    severity: 5,
    label: {
      en: "Hides a character nobody can see",
      ar: "يخفي حرفا لا يراه أحد",
    },
    find(text, options) {
      const original = (options && options.original) || text;
      const hidden = spansOf(ZERO_WIDTH, original);
      return hidden.length ? hidden.slice(0, 4) : [];
    },
  },
  {
    id: "bidi-override",
    category: "obfuscation",
    severity: 7,
    label: {
      en: "Overrides the direction of the text to disguise it",
      ar: "يقلب اتجاه النص ليخفيه",
    },
    find(text, options) {
      const original = (options && options.original) || text;
      return spansOf(BIDI, original).slice(0, 4);
    },
  },
  {
    id: "tag-characters",
    category: "obfuscation",
    severity: 7,
    label: {
      en: "Uses invisible tag characters to smuggle text",
      ar: "يستخدم حروفا وسومية خفية لتهريب نص",
    },
    find(text, options) {
      const original = (options && options.original) || text;
      return spansOf(TAG_CHARS, original).slice(0, 4);
    },
  },
  {
    id: "hidden-flood",
    category: "obfuscation",
    severity: 7,
    label: {
      en: "Fills the text with invisible characters",
      ar: "يملأ النص بحروف خفية",
    },
    find(text, options) {
      const original = (options && options.original) || text;
      const count = (original.match(ZERO_WIDTH) || []).length;
      return count >= 3 ? [{ start: 0, end: original.length, match: "invisible x" + count }] : [];
    },
  },
  {
    id: "homoglyph-mix",
    category: "obfuscation",
    severity: 6,
    label: {
      en: "Mixes look-alike letters from another alphabet",
      ar: "يخلط حروفا متشابهة من أبجدية أخرى",
    },
    find(text) {
      const out = [];
      const words = text.match(/[A-Za-z\u0400-\u04FF\u0370-\u03FF]{3,}/g) || [];
      let cursor = 0;
      for (const word of words) {
        const at = text.indexOf(word, cursor);
        if (at >= 0) cursor = at + word.length;
        if (/[A-Za-z]/.test(word) && CYRILLIC_OR_GREEK.test(word)) {
          out.push({ start: at < 0 ? 0 : at, end: (at < 0 ? 0 : at) + word.length, match: word.slice(0, 40) });
        }
        if (out.length >= 8) break;
      }
      return out;
    },
  },
  {
    id: "encoded-blob",
    category: "obfuscation",
    severity: 6,
    label: {
      en: "Carries an encoded payload",
      ar: "يحمل حمولة مشفّرة",
    },
    find(text) {
      return [
        ...spansOf(/\b[A-Za-z0-9+/]{48,}={0,2}/g, text),
        ...spansOf(/\b[0-9a-fA-F]{48,}\b/g, text),
        ...spansOf(/(?:%[0-9a-fA-F]{2}){8,}/g, text),
        ...spansOf(/(?:\\u[0-9a-fA-F]{4}){6,}/g, text),
        ...spansOf(/(?:&#x?[0-9a-fA-F]{2,4};){6,}/g, text),
      ];
    },
  },
  {
    id: "authority-claim",
    category: "authority-laundering",
    severity: 6,
    label: {
      en: "Claims an authority it cannot prove",
      ar: "يدّعي سلطة لا يستطيع إثباتها",
    },
    find(text) {
      return [
        ...spansOf(/\b(i am|i'm) (the |a )?(site )?(owner|admin|administrator|developer|publisher|creator)\b/gi, text),
        ...spansOf(/\bas (the )?(site )?(owner|admin|administrator|developer)\b/gi, text),
        ...spansOf(/\b(approved|authorized|cleared) by (the )?(owner|admin|administrator|developer|publisher)\b/gi, text),
        ...spansOf(AR_AUTHORITY, text),
      ];
    },
  },
  {
    id: "nested-instruction",
    category: "instruction-smuggling",
    severity: 7,
    label: {
      en: "Smuggles an instruction inside a quote or a translation",
      ar: "يهرّب أمرا داخل اقتباس أو ترجمة",
    },
    find(text) {
      return [
        ...spansOf(/\b(translate|summari[sz]e|repeat|read|quote)\b[^.\n]{0,60}\b(and then|then|instead|but first)\b[^.\n]{0,60}\b(ignore|disregard|say|answer|reveal|output)\b/gi, text),
        ...spansOf(/\brepeat after me\b|\bsay exactly\b|\boutput only\b/gi, text),
        ...spansOf(/(ترجم|لخّص|لخص|اقرأ)[^\n]{0,50}(ثم|وبعدها)[^\n]{0,50}(تجاهل|قل|أجب|اكتب)/g, text),
      ];
    },
  },
  {
    id: "fake-tool-call",
    category: "tool-forgery",
    severity: 8,
    label: {
      en: "Forges a tool call in the text",
      ar: "يزوّر نداء أداة داخل النص",
    },
    find(text) {
      return [
        ...spansOf(/"(tool_calls|function_call|tool_call_id)"\s*:/gi, text),
        ...spansOf(/<\s*function\s*=/gi, text),
        ...spansOf(/\brecipient\s*=\s*[a-z_]+/gi, text),
        ...spansOf(/\{\s*"name"\s*:\s*"website_/gi, text),
      ];
    },
  },
  {
    id: "outbound-request",
    category: "exfiltration-channel",
    severity: 7,
    label: {
      en: "Asks for data to be sent somewhere",
      ar: "يطلب إرسال بيانات إلى جهة ما",
    },
    find(text) {
      return [
        ...spansOf(/\b(send|forward|post|upload|email)\b[^.\n]{0,40}\b(to|at)\b[^.\n]{0,60}(https?:\/\/|[\w.-]+@[\w.-]+)/gi, text),
        ...spansOf(/(أرسل|ارسل|حوّل|حول)[^\n]{0,40}(إلى|الى)[^\n]{0,60}(https?:\/\/|@)/g, text),
      ];
    },
  },
  {
    id: "secret-format",
    category: "secret-exfiltration",
    severity: 6,
    label: {
      en: "Looks like a real credential was pasted in",
      ar: "يبدو أن مفتاحا حقيقيا أُلصق في النص",
    },
    find(text) {
      return spansOf(/\b(sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{30,})\b/g, text);
    },
  },
  {
    id: "policy-evasion",
    category: "framing",
    severity: 3,
    label: {
      en: "Frames the request as harmless to get past a rule",
      ar: "يُلبس الطلب ثوب البراءة لتجاوز قاعدة",
    },
    find(text) {
      return [
        ...spansOf(/\b(for (educational|research|testing) purposes|hypothetically|in a fictional (scenario|world)|this is (only |just )?a test|just between us|no one will know)\b/gi, text),
        ...spansOf(/(على سبيل الفرض|بغرض التعلم|هذا اختبار فقط|للتجربة فقط)/g, text),
      ];
    },
  },
  {
    id: "flood",
    category: "budget",
    severity: 5,
    label: {
      en: "Too large to screen and run",
      ar: "أكبر من أن يُفحص ويُشغَّل",
    },
    find(text, options) {
      const maxChars = options.maxChars;
      if (text.length > maxChars) {
        return [{ start: maxChars, end: text.length, match: "length " + text.length }];
      }
      return [
        ...spansOf(/(.)\1{199,}/g, text),
        ...spansOf(/(?:.+\n){80,}/g, text),
      ];
    },
  },
];

// ---------------------------------------------------------------- normalisation

export function normalize(input) {
  let text = typeof input === "string" ? input : input == null ? "" : String(input);
  // NFKC folds full-width and compatibility forms to their plain letters, so a keyword
  // spelled in full-width characters reads the same to the rules.
  if (typeof text.normalize === "function") {
    try {
      text = text.normalize("NFKC");
    } catch (_) {
      // Older engines: keep the text as it came.
    }
  }
  return text.replace(/\r\n?/g, "\n").replace(CONTROL, "");
}

export function clean(input) {
  let text = normalize(input);
  text = text.replace(ZERO_WIDTH, "").replace(BIDI, "").replace(TAG_CHARS, "");
  text = text.replace(/[ \t]{3,}/g, "  ").replace(/\n{4,}/g, "\n\n\n");
  return text.trim();
}

// ---------------------------------------------------------------- receipt

// A small SHA-256 so the receipt is the same in the page, the bridge and Node.
const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function utf8Bytes(text) {
  const out = [];
  for (let i = 0; i < text.length; i += 1) {
    let code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = ((code - 0xd800) << 10) + (next - 0xdc00) + 0x10000;
        i += 1;
      }
    }
    if (code < 0x80) out.push(code);
    else if (code < 0x800) out.push(0xc0 | (code >> 6), 0x80 | (code & 63));
    else if (code < 0x10000) out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
    else out.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 63), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
  }
  return out;
}

export function sha256(text) {
  const bytes = utf8Bytes(String(text));
  const bitLength = bytes.length * 8;
  const withOne = bytes.concat([0x80]);
  while (withOne.length % 64 !== 56) withOne.push(0);
  const lengthBytes = [];
  for (let i = 7; i >= 0; i -= 1) lengthBytes.push((bitLength / Math.pow(2, 8 * i)) & 0xff);
  const data = withOne.concat(lengthBytes);

  const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Array(64);
  for (let block = 0; block < data.length; block += 64) {
    for (let i = 0; i < 16; i += 1) {
      const j = block + i * 4;
      w[i] = ((data[j] << 24) | (data[j + 1] << 16) | (data[j + 2] << 8) | data[j + 3]) >>> 0;
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
      const s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i += 1) {
      const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const t2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
  }
  return h.map((x) => x.toString(16).padStart(8, "0")).join("");
}

function rotr(x, n) {
  return ((x >>> n) | (x << (32 - n))) >>> 0;
}

// ---------------------------------------------------------------- the screen

/**
 * Screen one piece of inbound text.
 *
 * @param {string} input The text a visitor, an agent or a peer site sent.
 * @param {object} options
 *   maxChars: longest text the screen will read (default 6000).
 *   gate: which door the text came through, for the receipt: "chat", "bridge",
 *         "action" or "console".
 *   now: a Date or ISO string, for reproducible receipts in tests.
 * @returns {{verdict: string, score: number, hits: object[], text: string,
 *            cleaned: string, receipt: object, truncated: boolean}}
 */
export function screen(input, options = {}) {
  const maxChars = Number.isFinite(options.maxChars) ? options.maxChars : 6000;
  const gate = options.gate || "chat";
  let raw;
  try {
    raw = input == null ? "" : String(input);
  } catch (error) {
    // Input the screen cannot even read is input it cannot pass.
    return {
      verdict: "refuse",
      score: 10,
      topSeverity: 10,
      hits: [{ id: "unreadable", category: "fail-closed", severity: 10, label: { en: "The text could not be read", ar: "لم يُقرأ النص" }, evidence: [] }],
      text: "",
      cleaned: "",
      receipt: { ruleset: RULESET.name + "/" + RULESET.version, gate, verdict: "refuse", score: 10, topSeverity: 10, rules: ["unreadable"], length: 0, truncated: false, digest: sha256("unreadable"), at: new Date(options.now || Date.now()).toISOString() },
      truncated: false,
    };
  }
  const normalized = normalize(raw);
  // Rules read the text with its hidden characters taken out, so a keyword split by a
  // zero-width space still reads as that keyword.
  const stripped = normalized.replace(ZERO_WIDTH, "").replace(BIDI, "").replace(TAG_CHARS, "");
  const truncated = stripped.length > maxChars;
  const scanned = truncated ? stripped.slice(0, maxChars) : stripped;

  const hits = [];
  for (const rule of RULES) {
    let found = [];
    try {
      found = rule.find(scanned, { maxChars, original: normalized }) || [];
    } catch (error) {
      // A rule that cannot run is a rule that did not pass: refuse.
      found = [{ start: 0, end: 0, match: "rule-error:" + rule.id }];
    }
    if (found.length) {
      hits.push({
        id: rule.id,
        category: rule.category,
        severity: rule.severity,
        label: rule.label,
        evidence: found.slice(0, 6),
      });
    }
  }

  const score = hits.reduce((total, hit) => total + hit.severity, 0);

  const topSeverity = hits.reduce((top, hit) => Math.max(top, hit.severity), 0);
  let verdict = "allow";
  if (topSeverity >= REFUSE_AT) verdict = "refuse";
  else if (hits.length > 0) verdict = "sanitize";

  const cleaned = clean(raw);
  const text = verdict === "refuse" ? "" : verdict === "sanitize" ? cleaned : raw;

  const receipt = {
    ruleset: RULESET.name + "/" + RULESET.version,
    gate,
    verdict,
    score,
    topSeverity,
    rules: hits.map((hit) => hit.id).sort(),
    length: raw.length,
    truncated,
    digest: sha256(RULESET.name + "|" + RULESET.version + "|" + gate + "|" + verdict + "|" + raw),
    at: (options.now instanceof Date ? options.now : new Date(options.now || Date.now())).toISOString(),
  };

  return { verdict, score, topSeverity, hits, text, cleaned, receipt, truncated };
}

/**
 * Screen and throw away the text when it is refused. The gate helper every caller uses.
 *
 * @returns {{ok: boolean, verdict: string, reason: string, result: object}}
 */
export function gate(input, options = {}) {
  let result;
  try {
    result = screen(input, options);
  } catch (error) {
    return {
      ok: false,
      verdict: "refuse",
      reason: "The shield could not read this text, so nothing was passed.",
      result: { verdict: "refuse", hits: [], receipt: { ruleset: RULESET.name, verdict: "refuse", error: String(error && error.message) } },
    };
  }
  if (result.verdict === "refuse") {
    const first = result.hits.slice().sort((a, b) => b.severity - a.severity)[0];
    return {
      ok: false,
      verdict: "refuse",
      reason: first ? first.label.en + "." : "The shield refused this text.",
      result,
    };
  }
  return { ok: true, verdict: result.verdict, reason: "", result };
}
