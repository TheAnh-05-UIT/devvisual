import type { CommandExecutionResult } from "@devvisual/simulation-core";
import { Maximize2, Minimize2 } from "lucide-react";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";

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
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState("");
  const [feedback, setFeedback] = useState("");
  const [failure, setFailure] = useState<"input" | "execution" | null>(null);
  const invalid = failure === "input";
  const input = useRef<HTMLInputElement>(null);
  const transcript = useRef<HTMLOListElement>(null);
  /** False while the learner has scrolled up to read an older result. */
  const following = useRef(true);

  /** Scroll position that puts the newest command at the top, if it can. */
  function newest(list: HTMLOListElement) {
    const item = list.lastElementChild as HTMLElement | null;
    const top = item
      ? item.getBoundingClientRect().top -
        list.getBoundingClientRect().top +
        list.scrollTop
      : 0;
    return Math.min(top, list.scrollHeight - list.clientHeight);
  }

  useLayoutEffect(() => {
    const list = transcript.current;
    if (list && following.current) list.scrollTop = newest(list);
  }, [runs, expanded]);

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
        // Tools prefix their codes. Their messages are written for learners.
        return error.code.includes(".")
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
    <section className="lab-terminal console" aria-labelledby="terminal-title">
      <h2 className="visually-hidden" id="terminal-title">
        Phiên lệnh
      </h2>
      <div
        className="lab-output-area console"
        data-expanded={expanded || undefined}
      >
        {runs.length > 0 && (
          <button
            type="button"
            className="lab-output-expand"
            aria-label={expanded ? "Thu gọn kết quả" : "Mở rộng kết quả"}
            title={expanded ? "Thu gọn kết quả" : "Mở rộng kết quả"}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? (
              <Minimize2 size={16} aria-hidden="true" />
            ) : (
              <Maximize2 size={16} aria-hidden="true" />
            )}
          </button>
        )}
        {runs.length ? (
          <ol
            ref={transcript}
            className="lab-transcript"
            role="list"
            aria-label="Kết quả lệnh"
            tabIndex={0}
            onScroll={({ currentTarget: list }) => {
              following.current = list.scrollTop >= newest(list) - 4;
            }}
          >
            {runs.map(({ number, command, result }) => (
              <li key={number} value={number}>
                <p className="lab-command-line">
                  <span aria-hidden="true">›</span>{" "}
                  <code>{command || "(lệnh trống)"}</code>
                </p>
                {result.stdout && <p className="lab-output">{result.stdout}</p>}
                {result.stderr && (
                  <p className="lab-output lab-error">{result.stderr}</p>
                )}
                {result.status === "succeeded" &&
                  !result.stdout &&
                  !result.stderr && (
                    <p className="lab-silent">
                      Không in gì, tức là đã chạy xong.
                    </p>
                  )}
                {result.status === "failed" && (
                  <p className="lab-error">Lỗi: {errorMessage(result.error)}</p>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="lab-terminal-empty">
            Nhập một lệnh mô phỏng, hoặc chọn lệnh mẫu bên dưới. Kết quả hiện ở
            đây.
          </p>
        )}
      </div>
      <form className="lab-command-form console" onSubmit={submit}>
        <label className="visually-hidden" htmlFor="lab-command">
          Lệnh mô phỏng
        </label>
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
            placeholder={`${examples[0]}…`}
          />
          <button type="submit" className="console-primary">
            Chạy
          </button>
        </div>
        <p id="lab-command-status" role="status" className="visually-hidden">
          {feedback}
        </p>
      </form>
      <div className="lab-examples console">
        <span>Lệnh mẫu</span>
        {examples.map((example, index) => (
          <button
            key={index}
            type="button"
            onClick={({ currentTarget: button }) => {
              edit(example);
              // Keep the commands that come next within reach.
              const row = button.parentElement!;
              row.scrollLeft =
                button.offsetLeft + button.offsetWidth - row.clientWidth / 3;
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
