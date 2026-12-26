import type { LinuxGuide } from "../../learning/linux-guide";
import {
  defineLab,
  defineTool,
  type Lab,
} from "../../visualization/tool-module";
import { filesystemScene } from "./filesystem-scene";
import { FilesystemStateView } from "./FilesystemStateView";
import {
  initialFilesystem,
  type FilesystemState,
} from "./linux-filesystem/filesystem";
import {
  applyFilesystemEvent,
  runFilesystemCommand,
} from "./linux-filesystem/linux-commands";
import { advanceLinuxGuide } from "./linux-guide-progress";
import {
  applySystemEvent,
  initialLinuxSystem,
  permissionRows,
  runSystemCommand,
  type LinuxSystem,
} from "./linux-system/linux-system";
import { PermissionStateView, ProcessStateView } from "./LinuxSystemStateView";
import {
  filesStory,
  pathsStory,
  permissionsStory,
  processesStory,
} from "./linux-stories";
import { permissionScene, processScene } from "./system-scenes";

const FILESYSTEM_LABELS: Readonly<Partial<Record<string, string>>> = {
  "filesystem.cwd.changed": "Đổi thư mục hiện tại",
  "filesystem.directory.created": "Tạo thư mục",
  "filesystem.file.created": "Tạo tệp",
  "filesystem.entry.touched": "Cập nhật thời gian sửa đổi",
  "filesystem.file.copied": "Sao chép tệp",
  "filesystem.entry.moved": "Di chuyển mục",
  "filesystem.entry.removed": "Xóa mục",
};

const PROCESS_LABELS: Readonly<Partial<Record<string, string>>> = {
  "linux.process.stopped": "Dừng tiến trình",
  "linux.process.continued": "Tiếp tục tiến trình",
  "linux.process.pending": "TERM đang chờ",
  "linux.process.exited": "Kết thúc tiến trình",
};

const context = (name: string, number: number) => ({
  executionId: `${name}-${number}`,
  occurredAt: new Date(Date.UTC(2000, 0, 1) + number * 1000).toISOString(),
});

const filesystem = {
  topic: "Linux · Hệ thống tệp",
  initialState: initialFilesystem,
  execute: (state, command, number) =>
    runFilesystemCommand(state, command, context("filesystem", number)),
  project: (state, event) => ({
    state: applyFilesystemEvent(state, event),
    caption: `${FILESYSTEM_LABELS[event.type] ?? event.type} · ${String(event.payload.path)}`,
  }),
  summarize: ({ cwd, entries }) =>
    `Thư mục ${cwd}. ${Object.keys(entries).length} mục`,
  scene: filesystemScene,
  StateView: FilesystemStateView,
  advanceGuide: (guide, completed, command, result, before) =>
    advanceLinuxGuide(guide as LinuxGuide, completed, command, result, before),
} satisfies Partial<Lab<FilesystemState>>;

const system = {
  topic: "Linux · Quyền và tiến trình",
  initialState: initialLinuxSystem,
  execute: (state, command, number) =>
    runSystemCommand(state, command, context("linux-system", number)),
  project: (state, event) => {
    const next = applySystemEvent(state, event);
    const row = permissionRows(next).find(
      ({ path }) => path === event.payload.path,
    );
    const label = PROCESS_LABELS[event.type];
    return {
      state: next,
      caption:
        event.type === "linux.mode.changed" && row
          ? `Đổi quyền ${row.name} thành ${row.mode}`
          : label
            ? `${label} · PID ${String(event.payload.pid)}`
            : event.type,
    };
  },
  advanceGuide: (guide, completed, command, result, before) =>
    advanceLinuxGuide(guide as LinuxGuide, completed, command, result, before),
} satisfies Partial<Lab<LinuxSystem>>;

const filesystemLimits = [
  "Cây chỉ chứa tệp thường và thư mục ảo, tối đa 96 mục và 12 cấp.",
  "Bài về tệp không xét quyền truy cập, liên kết hay thao tác đệ quy.",
];

export default defineTool({
  id: "linux",
  title: "Linux",
  order: 1,
  labs: [
    defineLab<FilesystemState>({
      ...filesystem,
      id: "linux-paths",
      story: pathsStory,
      title: "Đường dẫn và vị trí",
      description:
        "Đọc cây thư mục ảo và định vị bằng đường dẫn tuyệt đối hoặc tương đối.",
      examples: [
        "pwd",
        "ls -A",
        "cat hint",
        "cat .hint",
        "cd projects",
        "cat README.txt",
        "cat ../README.txt",
      ],
      lesson: {
        problem:
          "Cùng lệnh cat config.txt chạy được ở thư mục này nhưng báo không tìm thấy ở thư mục khác.",
        observe:
          "Thẻ có viền đậm là nơi bạn đang đứng. Khi chạy cd, dấu vết đi theo đúng các nhánh của cây.",
        steps: [
          "Chạy pwd để biết thư mục hiện tại. Đường dẫn bắt đầu bằng / được tính từ thư mục gốc.",
          "Dùng ls để xem nội dung, rồi thử ls -A để thấy cả tên bắt đầu bằng dấu chấm.",
          "Chạy cd projects, rồi cd .. để quay về thư mục cha. Xem sự kiện đổi vị trí trong dòng thời gian.",
        ],
        explanation:
          "Đường dẫn tương đối bắt đầu từ thư mục hiện tại, còn đường dẫn tuyệt đối bắt đầu từ /. Vì vậy cùng một tên có thể chỉ tới hai nơi khác nhau.",
        limits: filesystemLimits,
        sources: [
          {
            label: "Linux · Phân giải đường dẫn",
            href: "https://man7.org/linux/man-pages/man7/path_resolution.7.html",
          },
          {
            label: "Linux · Đổi thư mục làm việc",
            href: "https://man7.org/linux/man-pages/man2/chdir.2.html",
          },
        ],
        quiz: {
          question:
            "Bạn đang ở /home/learner/projects. cd ../.. đưa bạn tới đâu?",
          options: ["/home/learner", "/home", "/"],
          correct: 1,
          explanation:
            "Mỗi .. đi lên một cấp: projects lên learner, rồi learner lên home.",
        },
      },
    }),
    defineLab<FilesystemState>({
      ...filesystem,
      id: "linux-files",
      story: filesStory,
      title: "Tệp và thư mục",
      description:
        "Tạo thư mục, sao chép tệp và quan sát từng thay đổi trong cây.",
      examples: [
        "mkdir -p work/day",
        "cp README.txt work/day/note.txt",
        "cat work/day/note.txt",
        "rmdir work/day",
        "rm work/day/note.txt",
        "rmdir work/day",
      ],
      lesson: {
        problem:
          "Bạn muốn dọn một thư mục nhưng rmdir từ chối. Bạn cần biết bên trong còn gì trước khi xóa.",
        observe:
          "mkdir -p tạo từng cấp thư mục một. cp để lại tệp gốc, còn mv thì không.",
        steps: [
          "Chạy mkdir -p work/day, rồi phát lại để quan sát thứ tự tạo các thư mục cha.",
          "Dùng cp README.txt work/day/note.txt để sao chép tệp mẫu. Dùng cat work/day/note.txt để đọc nó.",
          "Thử rmdir work/day khi thư mục còn tệp. Dùng rm work/day/note.txt rồi chạy lại rmdir work/day.",
          "Thử touch work/draft.txt để tạo tệp trống và mv work/draft.txt work/archive.txt để đổi tên.",
        ],
        explanation:
          "rm xử lý tệp thường và rmdir chỉ xóa thư mục rỗng. Lỗi của rmdir là một lớp bảo vệ: nó báo cho bạn biết bên trong vẫn còn dữ liệu.",
        limits: filesystemLimits,
        sources: [
          {
            label: "GNU Coreutils · Xóa thư mục rỗng với rmdir",
            href: "https://man7.org/linux/man-pages/man1/rmdir.1.html",
          },
          {
            label: "GNU Coreutils · Sao chép với cp",
            href: "https://man7.org/linux/man-pages/man1/cp.1.html",
          },
        ],
        quiz: {
          question: "rmdir work báo thư mục không rỗng. Điều gì đã bị xóa?",
          options: [
            "Các tệp bên trong",
            "Chỉ thư mục work",
            "Không có gì bị xóa",
          ],
          correct: 2,
          explanation:
            "rmdir từ chối và giữ nguyên cây. Bạn phải xóa nội dung bên trong trước.",
        },
      },
    }),
    defineLab<LinuxSystem>({
      ...system,
      id: "linux-permissions",
      story: permissionsStory,
      title: "Quyền tệp",
      description: "Thử đọc tệp và đổi quyền với tư cách người dùng learner.",
      examples: [
        "cat shared.txt",
        "chmod 600 shared.txt",
        "cat private.txt",
        "chmod 044 private.txt",
        "cat private.txt",
        "chmod 600 private.txt",
        "cat private.txt",
      ],
      summarize: ({ files }) => `${Object.keys(files).length} tệp`,
      scene: permissionScene,
      StateView: PermissionStateView,
      lesson: {
        problem:
          "Bạn là chủ của tệp, nhóm và người khác đều đọc được, vậy mà bạn lại bị từ chối.",
        observe:
          "Yêu cầu đọc đi qua đúng một nhóm quyền trước khi tới tệp. Đường đứt nghĩa là bị chặn.",
        steps: [
          "Đọc private.txt, rồi dùng chmod 044 private.txt. Thử đọc lại để thấy quyền đọc của nhóm và người khác không áp dụng cho chủ sở hữu.",
          "Đọc shared.txt để thử quyền của nhóm learners. Đọc public.txt để thử quyền của người khác.",
          "Dùng cat với group-denied.txt và other-denied.txt. Đối chiếu quyền của nhóm và người khác trong bảng.",
          "Thử chmod 600 shared.txt. learner thuộc nhóm learners nhưng không sở hữu tệp này.",
        ],
        explanation:
          "Ba chữ số bát phân lần lượt là quyền của chủ sở hữu, nhóm và người khác. Trong mỗi chữ số, đọc có giá trị 4, ghi là 2 và thực thi là 1. Hệ thống chỉ kiểm tra một nhóm quyền phù hợp.",
        limits: [
          "Bài chỉ xét quyền đọc của learner trên năm tệp mẫu.",
          "Bài bỏ qua ACL, capability và quyền đi qua thư mục cha.",
        ],
        sources: [
          {
            label: "Linux · Cách chọn quyền khi truy cập tệp",
            href: "https://man7.org/linux/man-pages/man7/path_resolution.7.html",
          },
          {
            label: "GNU Coreutils · Các bit quyền và chmod",
            href: "https://man7.org/linux/man-pages/man1/chmod.1.html",
          },
        ],
        quiz: {
          question: "Tệp của learner có quyền 044. learner có đọc được không?",
          options: [
            "Có, vì nhóm đọc được",
            "Có, vì người khác đọc được",
            "Không, vì chủ sở hữu không có quyền đọc",
          ],
          correct: 2,
          explanation:
            "learner là chủ sở hữu nên chỉ chữ số đầu tiên được xét. Chữ số đó là 0.",
        },
      },
    }),
    defineLab<LinuxSystem>({
      ...system,
      id: "linux-processes",
      story: processesStory,
      title: "Tiến trình và tín hiệu",
      description:
        "Theo dõi một tiến trình khi nhận tín hiệu dừng, tiếp tục hoặc kết thúc.",
      examples: [
        "ps -e",
        "kill -TERM 1",
        "kill -STOP 101",
        "kill -TERM 101",
        "ps -e",
        "kill -CONT 101",
        "ps -e",
      ],
      summarize: ({ processes }) => `${processes.length} tiến trình`,
      scene: processScene,
      StateView: ProcessStateView,
      lesson: {
        problem:
          "Bạn đã chạy kill nhưng tiến trình vẫn còn trong danh sách. Tín hiệu có tới nơi không?",
        observe:
          "Tín hiệu là gói đi từ shell tới tiến trình. Khi tiến trình đang dừng, TERM tới nơi nhưng phải đợi.",
        steps: [
          "Chạy ps -e để xem mọi tiến trình trong bài. Kết quả mô phỏng rút gọn còn mã tiến trình (PID), trạng thái và tên lệnh.",
          "Gửi STOP rồi TERM tới PID 101. Quan sát trạng thái dừng và tín hiệu TERM đang chờ.",
          "Gửi CONT tới PID 101. Lùi một bước để xem sự kiện tiếp tục trước sự kiện kết thúc. Thử gửi STOP tới PID 1: bài mô phỏng từ chối vì tiến trình thuộc root.",
        ],
        explanation:
          "STOP tạm dừng tiến trình, CONT tiếp tục, còn TERM yêu cầu kết thúc. Tiến trình đang dừng không xử lý được TERM cho tới khi được tiếp tục. KILL thì có hiệu lực ngay, nhưng tiến trình không kịp dọn dẹp.",
        limits: [
          "Bài bỏ qua bộ xử lý tín hiệu. Chương trình thật có thể bắt TERM để dọn dẹp trước khi thoát.",
          "ps -e thật in thêm cột TTY và TIME, còn trạng thái S, R, T phải xem bằng ps -e -o pid,s,cmd.",
          "Bài bỏ qua quy tắc riêng của PID 1. Tiến trình kết thúc biến mất ngay, không có trạng thái zombie.",
        ],
        sources: [
          {
            label: "Linux · Tín hiệu và hành động mặc định",
            href: "https://man7.org/linux/man-pages/man7/signal.7.html",
          },
          {
            label: "Linux · Điều kiện gửi tín hiệu với kill",
            href: "https://man7.org/linux/man-pages/man2/kill.2.html",
          },
        ],
        quiz: {
          question:
            "PID 101 đang dừng vì STOP. Bạn gửi TERM. Chuyện gì xảy ra?",
          options: [
            "Tiến trình kết thúc ngay",
            "TERM đợi tới khi tiến trình nhận CONT",
            "TERM bị mất",
          ],
          correct: 1,
          explanation:
            "Tín hiệu được giữ lại. Khi có CONT, tiến trình chạy tiếp và xử lý TERM.",
        },
      },
    }),
  ],
});
