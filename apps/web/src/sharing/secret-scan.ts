export type SecretFinding = Readonly<{
  line: number;
  /** What it looks like. Never contains the value itself. */
  reason: string;
}>;

const KNOWN_TOKENS: readonly (readonly [RegExp, string])[] = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "khóa riêng tư"],
  [/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/, "khóa truy cập AWS"],
  [/\b(?:gh[pousr]_|github_pat_)\w{20,}/, "token GitHub"],
  [/\bglpat-[\w-]{20,}/, "token GitLab"],
  [/\bxox[abeoprs]-[\w-]{10,}/, "token Slack"],
  [/\bAIza[\w-]{35}/, "khóa Google API"],
  [/\bsk[-_][\w-]{20,}/, "khóa API"],
  [/\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]*/, "token JWT"],
  [
    /\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@]*:(?!\$\{?\w+\}?@)[^\s/@]+@/i,
    "mật khẩu trong địa chỉ kết nối",
  ],
];

const SENSITIVE_KEY =
  /(?:^|[\s"'\-{,])["']?([\w.-]*(?:passw(?:or)?d|passphrase|secret|token|api[_-]?key|access[_-]?key|private[_-]?key|credentials?|\bpwd\b|_pass\b)[\w.-]*)["']?\s*[:=]\s*(.+)$/i;

/** True when the value is a literal, not a reference to something else. */
function isLiteral(raw: string) {
  const text = raw
    .replace(/\s+#.*$/, "")
    .trim()
    .replace(/^["']|["',\]]+$/g, "");
  // Drop the end of a flow map, but keep the brace of `${NAME}`.
  const value = text.includes("${") ? text : text.replace(/\s*\}+$/, "");
  if (!value || /^[&*|>[{]/.test(value)) return false;
  if (/^(?:true|false|null|~|yes|no)$/i.test(value)) return false;
  // `${NAME}` is safe, `${NAME:-value}` carries a value.
  if (/^\$(?:\w+|\{\w+(?::?\?[^}]*)?\})$/.test(value)) return false;
  return !/^\$\{\w+:?-\}?$/.test(value);
}

/** Mixed letters and digits without words, as in generated keys. */
function looksGenerated(word: string) {
  if (word.length < 32 || !/\d/.test(word) || !/[a-z]/i.test(word))
    return false;
  const counts = new Map<string, number>();
  for (const char of word) counts.set(char, (counts.get(char) ?? 0) + 1);
  let bits = 0;
  for (const count of counts.values())
    bits -= (count / word.length) * Math.log2(count / word.length);
  return bits > 3.5;
}

/** A hint for the learner, not a guarantee. It reports at most one per line. */
export function findSecrets(text: string): readonly SecretFinding[] {
  return text.split("\n").flatMap((content, index) => {
    const line = index + 1;
    const known = KNOWN_TOKENS.find(([pattern]) => pattern.test(content));
    if (known) return [{ line, reason: known[1] }];
    const match = SENSITIVE_KEY.exec(content);
    if (match && !/_FILE$/i.test(match[1]!) && isLiteral(match[2]!))
      return [{ line, reason: `giá trị của ${match[1]!.slice(0, 60)}` }];
    const plain = content.replace(/sha256:[a-f0-9]{64}/g, "");
    const words = plain.match(/[A-Za-z0-9+/_=-]{32,}/g) ?? [];
    return words.some(looksGenerated)
      ? [{ line, reason: "chuỗi ngẫu nhiên giống khóa" }]
      : [];
  });
}
