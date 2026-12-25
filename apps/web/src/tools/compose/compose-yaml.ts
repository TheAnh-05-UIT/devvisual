import {
  isAlias,
  isMap,
  isScalar,
  isSeq,
  LineCounter,
  parseDocument,
  type Document,
  type Node,
  type YAMLError,
} from "yaml";
import type { ComposeDiagnostic } from "./compose-model";

export type YamlEntry = Readonly<{ key: string; line: number; value: YamlRef }>;

/**
 * A node with its position. It resolves aliases, merge keys and
 * `${VARIABLES}`, so the Compose reader only sees plain values.
 */
export class YamlRef {
  readonly line: number;

  constructor(
    private readonly file: YamlFile,
    readonly node: Node | null,
    fallbackLine: number,
  ) {
    this.line = node?.range ? file.lineAt(node.range[0]) : fallbackLine;
  }

  get kind(): "map" | "list" | "scalar" | "empty" {
    if (isMap(this.node)) return "map";
    if (isSeq(this.node)) return "list";
    if (isScalar(this.node) && this.node.value !== null) return "scalar";
    return "empty";
  }

  /** Text of a scalar after variables are filled in. */
  get text(): string | null {
    if (!isScalar(this.node) || this.node.value === null) return null;
    const { value, source } = this.node;
    if (typeof value === "string")
      return this.file.interpolate(value, this.line);
    return source ?? String(value);
  }

  get flag(): boolean | null {
    const text = this.text;
    return text === "true" ? true : text === "false" ? false : null;
  }

  get items(): readonly YamlRef[] {
    if (!isSeq(this.node)) return [];
    return this.node.items.map((item) =>
      this.file.ref(item as Node | null, this.line),
    );
  }

  get entries(): readonly YamlEntry[] {
    return this.collect(0);
  }

  get(key: string): YamlRef | undefined {
    return this.entries.find((entry) => entry.key === key)?.value;
  }

  private collect(depth: number): readonly YamlEntry[] {
    if (!isMap(this.node) || depth > 8) return [];
    const own: YamlEntry[] = [];
    const merged: YamlEntry[] = [];
    for (const { key, value } of this.node.items) {
      const name = this.file.ref(key as Node | null, this.line);
      const target = this.file.ref(value as Node | null, name.line);
      const scalar = isScalar(name.node) ? name.node : null;
      // The parser turns the value of a merge key into a symbol.
      const text = scalar ? (scalar.source ?? String(scalar.value)) : "";
      if (text === "<<") {
        const sources = target.kind === "list" ? target.items : [target];
        for (const source of sources) merged.push(...source.collect(depth + 1));
      } else {
        own.push({ key: text, line: name.line, value: target });
      }
    }
    const seen = new Set(own.map(({ key }) => key));
    for (const entry of merged) {
      if (seen.has(entry.key)) continue;
      seen.add(entry.key);
      own.push(entry);
    }
    return own;
  }
}

const SYNTAX_MESSAGES: Readonly<
  Partial<Record<string, readonly [string, string]>>
> = {
  DUPLICATE_KEY: [
    "Khóa này bị khai báo hai lần trong cùng một khối.",
    "Gộp hai phần lại hoặc xóa bớt một phần.",
  ],
  TAB_AS_INDENT: [
    "YAML không cho phép dùng tab để thụt lề.",
    "Thay tab bằng dấu cách, thường là 2 dấu cách mỗi cấp.",
  ],
  BAD_INDENT: [
    "Thụt lề không khớp với các dòng cùng cấp.",
    "Căn các khóa cùng cấp thẳng hàng bằng dấu cách.",
  ],
  MISSING_CHAR: [
    "Thiếu một ký tự, thường là dấu nháy, dấu ngoặc hoặc dấu cách.",
    "Đóng dấu nháy hoặc ngoặc còn mở ở dòng này hay dòng ngay trước.",
  ],
  MULTILINE_IMPLICIT_KEY: [
    "Dòng này không phải là một cặp khóa: giá trị hợp lệ.",
    "Thêm dấu hai chấm và dấu cách sau tên khóa.",
  ],
  BLOCK_AS_IMPLICIT_KEY: [
    "Có hai dấu hai chấm trên cùng một dòng.",
    "Chuyển phần sau xuống dòng mới và thụt lề, hoặc đặt giá trị trong dấu nháy.",
  ],
  BAD_ALIAS: [
    "Tên sau dấu * không trỏ tới phần nào đã khai báo.",
    "Khai báo &tên trước khi dùng *tên.",
  ],
};

export class YamlFile {
  readonly diagnostics: ComposeDiagnostic[] = [];
  private readonly lines = new LineCounter();
  private readonly document: Document.Parsed;
  private readonly missing = new Set<string>();

  constructor(source: string) {
    this.document = parseDocument(source, {
      lineCounter: this.lines,
      merge: true,
      prettyErrors: false,
      strict: true,
      stringKeys: false,
    });
    this.document.errors.forEach((error) => this.syntaxError(error));
  }

  get root() {
    return this.ref(this.document.contents as Node | null, 1);
  }

  lineAt(offset: number) {
    return Math.max(1, this.lines.linePos(offset).line);
  }

  ref(node: Node | null, line: number): YamlRef {
    if (!isAlias(node)) return new YamlRef(this, node, line);
    return new YamlRef(this, node.resolve(this.document) ?? null, line);
  }

  private syntaxError({ code, pos }: YAMLError) {
    const [message, fix] = SYNTAX_MESSAGES[code] ?? [
      "Dòng này không đúng cú pháp YAML.",
      "Kiểm tra dấu hai chấm, thụt lề và dấu nháy quanh dòng này.",
    ];
    this.diagnostics.push({
      severity: "error",
      line: this.lineAt(pos[0]),
      message,
      fix,
    });
  }

  /** The browser has no `.env` file, so an unset variable is empty. */
  interpolate(text: string, line: number): string {
    return text.replace(
      /\$(?:\$|([A-Za-z_]\w*)|\{([A-Za-z_]\w*)(?:(:?[-?+])([^}]*))?\})/g,
      (
        match,
        plain: string | undefined,
        braced: string | undefined,
        operator: string | undefined,
        value: string | undefined,
      ) => {
        if (match === "$$") return "$";
        const name = plain ?? braced ?? "";
        if (operator?.endsWith("-")) return value ?? "";
        if (operator?.endsWith("+")) return "";
        const required = operator?.endsWith("?");
        if (!this.missing.has(name)) {
          this.missing.add(name);
          this.diagnostics.push({
            severity: "warning",
            line,
            message: required
              ? `Compose sẽ dừng nếu chưa đặt biến ${name}. Bài mô phỏng coi biến là chuỗi rỗng.`
              : `Chưa biết giá trị của biến ${name}. Bài mô phỏng coi biến là chuỗi rỗng.`,
            fix: `Ghi giá trị mặc định, ví dụ \${${name}:-giá_trị}.`,
          });
        }
        return "";
      },
    );
  }
}
