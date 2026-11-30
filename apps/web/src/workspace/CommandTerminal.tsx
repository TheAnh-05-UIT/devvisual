import { CornerDownLeft, Terminal } from "lucide-react";
import type { CommandExecutionResult } from "@devvisual/simulation-core";
import { useRef, useState, type FormEvent } from "react";

export type CommandRun<State = unknown> = Readonly<{
  number: number;
  command: string;
  result: CommandExecutionResult<State>;
}>;

const INVALID_INPUT_CODES = new Set([
  "unknown_command",
  "empty_input",
  "input_too_long",
  "too_many_tokens",
  "invalid_character",
  "invalid_command_name",
  "unmatched_quote",
  "trailing_escape",
  "invalid_arguments",
  "invalid_path",
  "text_limit",
  "unsupported_argument",
  "unsupported_command",
  "unsupported_option",
  "unsupported_image",
  "unsupported_destination",
]);

export function CommandTerminal({
  runs,
  examples,
  execute,
}: {
  runs: readonly CommandRun[];
  examples: readonly string[];
  execute: (command: string) => CommandRun["result"];
}) {
  const [draft, setDraft] = useState("");
  const [feedback, setFeedback] = useState("");
  const [failure, setFailure] = useState<"input" | "execution" | null>(null);
  const invalid = failure === "input";
  const input = useRef<HTMLInputElement>(null);

  function errorMessage(error: { code: string; message: string }) {
    switch (error.code) {
      case "unknown_command":
        return `Lệnh này không có trong bài. Hãy thử ${examples[0]}.`;
      case "empty_input":
        return `Hãy nhập một lệnh, ví dụ: ${examples[0]}.`;
      case "unmatched_quote":
      case "trailing_escape":
      case "invalid_command_name":
      case "invalid_character":
        return "Cú pháp lệnh chưa hợp lệ. Hãy kiểm tra lại hoặc thử một lệnh mẫu.";
      case "input_too_long":
      case "too_many_tokens":
        return "Lệnh quá dài. Hãy thử một lệnh ngắn hơn.";
      default:
        return error.code.startsWith("counter.") ||
          error.code.startsWith("filesystem.") ||
          error.code.startsWith("linux.") ||
          error.code.startsWith("git.") ||
          error.code.startsWith("docker.") ||
          error.code.startsWith("network.")
          ? error.message
          : "Không thể chạy lệnh này. Hãy thử lại với một lệnh mẫu.";
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = execute(draft);
    if (result.status === "failed") {
      const code = result.error.code.split(".").at(-1) ?? result.error.code;
      setFailure(INVALID_INPUT_CODES.has(code) ? "input" : "execution");
      setFeedback(errorMessage(result.error));
    } else {
      setFailure(null);
      setDraft("");
      setFeedback(result.stdout || "Đã chạy lệnh.");
    }
    input.current?.focus();
  }

  function edit(value: string) {
    setDraft(value);
    setFailure(null);
    setFeedback("");
  }

  return (
    <section
      className="lab-panel lab-terminal"
      aria-labelledby="terminal-title"
    >
      <header className="lab-panel-header">
        <h2 id="terminal-title">
          <Terminal size={18} aria-hidden="true" /> Phiên lệnh
        </h2>
        <span className="lab-terminal-mode">
          <i aria-hidden="true" /> Mô phỏng
        </span>
      </header>
      {runs.length ? (
        <ol
          className="lab-transcript"
          role="list"
          aria-label="Kết quả lệnh"
          tabIndex={0}
          reversed
        >
          {[...runs].reverse().map(({ number, command, result }) => (
            <li key={number} value={number}>
              <p className="lab-command-line">
                <span aria-hidden="true">›</span>{" "}
                <code>{command || "(lệnh trống)"}</code>
              </p>
              {result.stdout && <p className="lab-output">{result.stdout}</p>}
              {result.stderr && (
                <p className="lab-output lab-error">{result.stderr}</p>
              )}
              {result.status === "failed" && (
                <p className="lab-error">Lỗi · {errorMessage(result.error)}</p>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="lab-terminal-empty">
          Nhập một lệnh hoặc chọn lệnh mẫu bên dưới.
        </p>
      )}
      <form className="lab-command-form" onSubmit={submit}>
        <label htmlFor="lab-command">Lệnh mô phỏng</label>
        <div className="lab-command-field">
          <span aria-hidden="true">›</span>
          <input
            ref={input}
            id="lab-command"
            name="command"
            value={draft}
            onChange={(event) => edit(event.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? "lab-command-status" : undefined}
            maxLength={8192}
            placeholder={`Ví dụ: ${examples[0]}…`}
          />
          <button type="submit" className="lab-run">
            <CornerDownLeft size={16} aria-hidden="true" /> Chạy
          </button>
        </div>
        <p
          id="lab-command-status"
          role="status"
          className={failure ? "lab-error" : "lab-screen-reader"}
        >
          {feedback}
        </p>
      </form>
      <div className="lab-examples">
        <span>Lệnh mẫu</span>
        {examples.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => {
              edit(example);
              input.current?.focus();
            }}
          >
            <code>{example}</code>
          </button>
        ))}
      </div>
    </section>
  );
}
