import { CornerDownLeft, Terminal } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { counterErrorMessage, type runCounterCommand } from "./counter-demo";

export type CommandRun = Readonly<{
  number: number;
  command: string;
  result: ReturnType<typeof runCounterCommand>;
}>;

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
  const [invalid, setInvalid] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = execute(draft);
    setInvalid(result.status === "failed");
    if (result.status === "failed") {
      setFeedback(counterErrorMessage(result.error));
    } else {
      setDraft("");
      setFeedback(result.stdout || "Đã chạy lệnh.");
    }
    input.current?.focus();
  }

  function edit(value: string) {
    setDraft(value);
    setInvalid(false);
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
        <ol className="lab-transcript" aria-label="Kết quả lệnh" reversed>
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
                <p className="lab-error">
                  Lỗi · {counterErrorMessage(result.error)}
                </p>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="lab-terminal-empty">
          Nhập một lệnh để quan sát bộ đếm thay đổi.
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
            placeholder="Ví dụ: add 2 3…"
          />
          <button type="submit" className="lab-run">
            <CornerDownLeft size={16} aria-hidden="true" /> Chạy
          </button>
        </div>
        <p
          id="lab-command-status"
          role="status"
          className={invalid ? "lab-error" : "lab-screen-reader"}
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
