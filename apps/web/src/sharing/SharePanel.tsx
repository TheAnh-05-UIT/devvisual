import { Copy, Link2, TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { findSecrets } from "./secret-scan";
import { createShare, formatDate, type ShareFailure } from "./share-client";
import "./sharing.css";

const FAILURES: Record<ShareFailure, string> = {
  unavailable:
    "Chưa kết nối được máy chủ chia sẻ. Các phần khác của bài vẫn dùng bình thường.",
  rate_limited: "Bạn đã tạo nhiều link trong giờ này. Hãy thử lại sau.",
  rejected:
    "Máy chủ không nhận nội dung này. Kiểm tra dung lượng file và ký tự lạ.",
  not_found: "Máy chủ chia sẻ chưa sẵn sàng.",
};

/** Nothing leaves the browser until the learner confirms in this panel. */
export function SharePanel({
  lab,
  source,
  commands,
  disabledReason,
}: {
  lab: string;
  source: string;
  /** Null when the session is too long to replay from its start. */
  commands: readonly string[] | null;
  disabledReason?: string;
}) {
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState<1 | 7 | 30>(7);
  const [accepted, setAccepted] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<ShareFailure | null>(null);
  const [link, setLink] = useState<{
    url: string;
    expiresAt: Date;
    content: string;
  } | null>(null);
  const [copied, setCopied] = useState("");
  const content = [source, ...(commands ?? [])].join("\n");
  const findings = useMemo(() => findSecrets(content), [content]);
  const sourceLines = source.split("\n").length;
  // Accepting a warning covers only the text that was on screen.
  const mustAccept = findings.length > 0 && accepted !== content;
  const blocked = Boolean(disabledReason) || mustAccept || sending;

  async function send() {
    if (blocked) return;
    setSending(true);
    setFailure(null);
    const result = await createShare({
      lab,
      source,
      commands: commands ?? [],
      expiresInDays: days,
    });
    setSending(false);
    if (!result.ok) {
      setFailure(result.failure);
      return;
    }
    setCopied("");
    setLink({
      url: `${window.location.origin}/shared/${result.value.id}`,
      expiresAt: result.value.expiresAt,
      content,
    });
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied("Đã chép link.");
    } catch {
      setCopied("Hãy chọn link rồi chép thủ công.");
    }
  }

  return (
    <div className="share-panel">
      <button
        type="button"
        className="share-toggle"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Link2 size={16} aria-hidden="true" /> Chia sẻ
      </button>
      {open && (
        <div className="share-body" role="group" aria-label="Chia sẻ kịch bản">
          <p>
            Link chứa toàn bộ file
            {commands?.length
              ? ` và ${commands.length} lệnh bạn đã chạy`
              : commands
                ? ""
                : ", không kèm lệnh vì phiên đã dài hơn 20 lệnh"}
            . Ai có link đều xem được cho tới khi hết hạn.
          </p>
          {findings.length > 0 && (
            <div className="share-warning">
              <h3>
                <TriangleAlert size={16} aria-hidden="true" /> File có thể chứa
                bí mật
              </h3>
              <ul>
                {findings.slice(0, 8).map(({ line, reason }) => (
                  <li key={line}>
                    {line <= sourceLines
                      ? `Dòng ${line}`
                      : `Lệnh ${line - sourceLines}`}
                    : {reason}
                  </li>
                ))}
              </ul>
              {findings.length > 8 && <p>Và {findings.length - 8} chỗ khác.</p>}
              <p>Nên thay bằng giá trị giả trước khi gửi.</p>
              <label>
                <input
                  type="checkbox"
                  checked={!mustAccept}
                  onChange={(event) =>
                    setAccepted(event.target.checked ? content : null)
                  }
                />
                Tôi đã kiểm tra và vẫn muốn gửi
              </label>
            </div>
          )}
          <div className="share-send">
            <label>
              Hết hạn sau
              <select
                value={days}
                onChange={(event) =>
                  setDays(Number(event.target.value) as 1 | 7 | 30)
                }
              >
                <option value={1}>1 ngày</option>
                <option value={7}>7 ngày</option>
                <option value={30}>30 ngày</option>
              </select>
            </label>
            <button
              type="button"
              aria-disabled={blocked}
              onClick={() => void send()}
            >
              {sending ? "Đang gửi…" : "Gửi và tạo link"}
            </button>
          </div>
          {disabledReason && <p>{disabledReason}</p>}
          {failure && (
            <p className="share-failure" role="alert">
              {FAILURES[failure]}
            </p>
          )}
          {link && (
            <div className="share-link">
              <label>
                Link chia sẻ, hết hạn {formatDate(link.expiresAt)}
                <input
                  readOnly
                  value={link.url}
                  onFocus={(event) => event.target.select()}
                />
              </label>
              <button type="button" onClick={() => void copy(link.url)}>
                <Copy size={16} aria-hidden="true" /> Chép link
              </button>
              <p role="status">
                {copied ||
                  (link.content === content
                    ? ""
                    : "Bạn đã thay đổi nội dung sau khi tạo link này.")}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
