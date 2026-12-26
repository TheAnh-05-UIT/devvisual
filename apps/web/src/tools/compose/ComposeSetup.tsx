import { CircleAlert, Info, Play, TriangleAlert } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { SharePanel } from "../../sharing/SharePanel";
import { useSharingAvailable } from "../../sharing/use-sharing-available";
import type { SetupProps } from "../../visualization/tool-module";
import type { ComposeDiagnostic } from "./compose-model";
import { COMPOSE_SAMPLES } from "./compose-samples";
import { parseCompose } from "./parse-compose";
import "./compose.css";

const ICONS = { error: CircleAlert, warning: TriangleAlert, ignored: Info };

export function ComposeSetup({
  labId,
  source: running = COMPOSE_SAMPLES[0]!.source,
  commands,
  load,
}: SetupProps) {
  const [source, setSource] = useState(running);
  const { project, diagnostics } = useMemo(
    () => parseCompose(source),
    [source],
  );
  const sharing = useSharingAvailable();
  const editor = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLPreElement>(null);
  const lines = source.split("\n").length;
  const marked = new Map(
    [...diagnostics]
      .reverse()
      .filter(({ severity }) => severity !== "ignored")
      .map(({ line, severity }) => [line, severity]),
  );
  const problems = diagnostics.filter(({ severity }) => severity !== "ignored");
  const ignored = diagnostics.filter(({ severity }) => severity === "ignored");
  const errors = diagnostics.filter(({ severity }) => severity === "error");

  function run() {
    if (!project) return;
    load(source, ["docker compose up -d"]);
  }

  function goTo(line: number) {
    const area = editor.current;
    if (!area) return;
    const rows = source.split("\n");
    const start =
      rows.slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0);
    area.focus();
    area.setSelectionRange(start, start + (rows[line - 1]?.length ?? 0));
    const height = area.scrollHeight / rows.length;
    area.scrollTop = Math.max(0, (line - 4) * height);
  }

  const list = (items: readonly ComposeDiagnostic[]) => (
    <ul>
      {items.map((item) => {
        const Icon = ICONS[item.severity];
        return (
          <li
            key={`${item.line}:${item.message}`}
            data-severity={item.severity}
          >
            <Icon size={16} aria-hidden="true" />
            <div>
              <button type="button" onClick={() => goTo(item.line)}>
                Dòng {item.line}
              </button>{" "}
              {item.message}
              {item.fix && <p>{item.fix}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );

  return (
    <section className="compose-setup" aria-labelledby="compose-setup-title">
      <div className="compose-main">
        <header>
          <h2 id="compose-setup-title">File Compose</h2>
          <label className="compose-sample">
            <span className="visually-hidden">Mẫu</span>
            <select
              value={
                COMPOSE_SAMPLES.find((sample) => sample.source === source)
                  ?.id ?? ""
              }
              onChange={(event) => {
                const sample = COMPOSE_SAMPLES.find(
                  ({ id }) => id === event.target.value,
                );
                if (sample) setSource(sample.source);
              }}
            >
              <option value="" disabled>
                File của bạn
              </option>
              {COMPOSE_SAMPLES.map(({ id, title }) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
          </label>
        </header>
        <div className="compose-editor">
          <pre ref={gutter} aria-hidden="true">
            {Array.from({ length: lines }, (_, index) => (
              <span key={index} data-severity={marked.get(index + 1)}>
                {index + 1}
              </span>
            ))}
          </pre>
          <textarea
            ref={editor}
            aria-label="Nội dung docker-compose.yml"
            aria-invalid={errors.length > 0 || undefined}
            aria-describedby="compose-summary"
            value={source}
            onChange={(event) => setSource(event.target.value)}
            onScroll={(event) => {
              if (gutter.current)
                gutter.current.scrollTop = event.currentTarget.scrollTop;
            }}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            wrap="off"
          />
        </div>
        <div className="compose-actions">
          <button type="button" aria-disabled={!project} onClick={run}>
            <Play size={16} aria-hidden="true" /> Chạy file này
          </button>
          <p id="compose-summary" role="status">
            {errors.length
              ? `${errors.length} lỗi cần sửa, xem chi tiết bên dưới.`
              : `Đọc được ${project?.services.length ?? 0} service. ${source === running ? "" : "Chạy lại để cập nhật sơ đồ."}`}
          </p>
        </div>
      </div>
      {problems.length > 0 && (
        <div className="compose-problems">
          <h3>Lỗi và cảnh báo</h3>
          {list(problems)}
        </div>
      )}
      {ignored.length > 0 && (
        <details className="compose-problems">
          <summary>Phần bài không mô phỏng ({ignored.length})</summary>
          {list(ignored)}
        </details>
      )}
      <p className="compose-privacy">
        {sharing
          ? "File chỉ rời máy khi bạn bấm gửi trong phần Chia sẻ."
          : "File được đọc ngay trong trình duyệt và không rời máy."}
      </p>
      {sharing && (
        <SharePanel
          lab={labId}
          source={source}
          commands={source === running ? commands : []}
          disabledReason={
            project
              ? undefined
              : "Hãy sửa hết lỗi trong file trước khi chia sẻ."
          }
        />
      )}
    </section>
  );
}
