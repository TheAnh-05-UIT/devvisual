import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LearningShell } from "../ui/LearningShell";
import type { RegisteredLab } from "../visualization/tool-module";
import { registeredLabs } from "../visualization/tool-registry";
import { openSession, type Session } from "../workspace/lab-session";
import { LabLessonPanel } from "../workspace/LabLessonPanel";
import { LabSession } from "../workspace/LabSession";
import { formatDate, readShare, type ShareFailure } from "./share-client";

type View =
  | Readonly<{ kind: "loading" }>
  | Readonly<{ kind: "failed"; failure: ShareFailure | "unsupported" }>
  | Readonly<{
      kind: "ready";
      lab: RegisteredLab;
      session: Session;
      expiresAt: Date;
    }>;

const MESSAGES: Record<
  ShareFailure | "unsupported",
  readonly [string, string]
> = {
  not_found: [
    "Link này không còn dùng được",
    "Link đã hết hạn hoặc bị sai. Hãy xin người gửi một link mới.",
  ],
  unavailable: [
    "Chưa mở được link",
    "Không kết nối được máy chủ chia sẻ. Hãy thử lại sau ít phút.",
  ],
  rate_limited: [
    "Bạn mở link quá nhanh",
    "Hãy chờ một phút rồi tải lại trang.",
  ],
  rejected: ["Chưa mở được link", "Máy chủ từ chối yêu cầu này."],
  unsupported: [
    "Không đọc được kịch bản này",
    "Nội dung được tạo bằng phiên bản khác của DevVisual.",
  ],
};

export function SharedWorkspace() {
  const { shareId = "" } = useParams();
  const [view, setView] = useState<View>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setView({ kind: "loading" });
    void readShare(shareId).then((result) => {
      if (!current) return;
      if (!result.ok) {
        setView({ kind: "failed", failure: result.failure });
        return;
      }
      const { lab: labId, source, commands, expiresAt } = result.value;
      const lab = registeredLabs.get(labId);
      const session = lab && openSession(lab, source, commands);
      setView(
        lab && session
          ? { kind: "ready", lab, session, expiresAt }
          : { kind: "failed", failure: "unsupported" },
      );
    });
    return () => {
      current = false;
    };
  }, [shareId, attempt]);

  useEffect(() => {
    const previous = document.title;
    document.title = "Kịch bản được chia sẻ | DevVisual";
    return () => {
      document.title = previous;
    };
  }, []);

  if (view.kind !== "ready") {
    const [title, text] =
      view.kind === "failed"
        ? MESSAGES[view.failure]
        : ["Đang mở kịch bản…", "Trình duyệt đang tải nội dung được chia sẻ."];
    return (
      <LearningShell page="workspace">
        <section className="shared-message" aria-live="polite">
          <h1>{title}</h1>
          <p>{text}</p>
          {view.kind === "failed" && (
            <p>
              {(view.failure === "unavailable" ||
                view.failure === "rate_limited") && (
                <button type="button" onClick={() => setAttempt(attempt + 1)}>
                  Thử lại
                </button>
              )}
              <Link to="/workspace">Vào phòng thực hành</Link>
            </p>
          )}
        </section>
      </LearningShell>
    );
  }
  const { lab, session, expiresAt } = view;
  return (
    <LearningShell page="workspace">
      <header className="lab-intro">
        <div>
          <p className="lab-topic">
            Kịch bản được chia sẻ · hết hạn {formatDate(expiresAt)}
          </p>
          <h1>{lab.title}</h1>
          <p>
            Bạn đang xem bản sao. Mọi thay đổi chỉ nằm trong trình duyệt của
            bạn.
          </p>
        </div>
      </header>
      <LabSession
        lab={lab}
        session={session}
        lesson={<LabLessonPanel lesson={lab.lesson} />}
        onChange={(next) => setView({ ...view, session: next })}
      />
    </LearningShell>
  );
}
