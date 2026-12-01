import {
  Activity,
  ArrowLeft,
  BookOpen,
  ChevronRight,
  CircleHelp,
  Layers2,
  RotateCcw,
} from "lucide-react";
import type { SimulationEvent } from "@devvisual/simulation-core";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { Link, useParams } from "react-router-dom";
import { courseLabel } from "../learning/course-catalog";
import { CommandTerminal, type CommandRun } from "./CommandTerminal";
import { PlaybackTimeline, type PlaybackFrame } from "./PlaybackTimeline";
import { readCounterStep, runCounterCommand } from "./counter-demo";
import { FilesystemStateView } from "./FilesystemStateView";
import { DockerLifecycleStateView } from "./DockerLifecycleStateView";
import { DockerResourcesStateView } from "./DockerResourcesStateView";
import {
  applyDockerEvent,
  DOCKER_LESSON_IMAGE,
  initialDockerState,
  runDockerCommand,
  type DockerLesson,
  type DockerState,
} from "./docker-lifecycle/docker-lifecycle";
import {
  GitBranchStateView,
  GitRepositoryStateView,
} from "./GitRepositoryStateView";
import { PermissionStateView, ProcessStateView } from "./LinuxSystemStateView";
import {
  applyGitEvent,
  headCommit,
  initialGitRepository,
  runGitCommand,
  type GitLesson,
  type GitRepository,
} from "./git-repository/git-repository";
import {
  initialFilesystem,
  type FilesystemState,
} from "./linux-filesystem/filesystem";
import {
  applyFilesystemEvent,
  runFilesystemCommand,
} from "./linux-filesystem/linux-commands";
import {
  applySystemEvent,
  initialLinuxSystem,
  permissionRows,
  runSystemCommand,
  type LinuxSystem,
} from "./linux-system/linux-system";
import {
  applyNetworkEvent,
  initialNetworkState,
  NETWORK_REQUEST_EXAMPLES,
  runNetworkCommand,
  type NetworkState,
} from "./network-request/network-request";
import { summarizeNetworkState } from "./network-request/network-request-display";
import { NetworkRequestStateView } from "./network-request/NetworkRequestStateView";
import "./workspace.css";

const LESSONS = [
  {
    id: "command-state",
    domain: "counter",
    title: "Lệnh và trạng thái",
    description: "Quan sát cách một lệnh làm thay đổi giá trị của bộ đếm.",
    initialValue: 0,
    examples: ["add 2 3", "show"],
    steps: [
      "Chạy add 2 3 để cập nhật bộ đếm qua hai bước.",
      "Chọn một bước trong dòng sự kiện để xem giá trị tại thời điểm đó.",
      "Chạy show để đọc giá trị mới nhất.",
    ],
    takeaway:
      "Lệnh add tạo sự kiện cho mỗi lần cộng. Lệnh show đọc trạng thái và không tạo sự kiện thay đổi.",
  },
  {
    id: "event-playback",
    domain: "counter",
    title: "Sự kiện và phát lại",
    description:
      "Lùi về một bước trước để hiểu trạng thái hiện tại hình thành như thế nào.",
    initialValue: 10,
    examples: ["add 1 2 3", "show"],
    steps: [
      "Chạy add 1 2 3 để tạo ba sự kiện có thứ tự.",
      "Chọn Về đầu rồi chọn Phát, hoặc tiến từng bước.",
      "Quay lại một bước cũ, rồi chạy show để so sánh với giá trị đang xem.",
    ],
    takeaway:
      "Phát lại chỉ thay đổi bước đang xem. Lệnh mới vẫn dùng giá trị mới nhất của phiên.",
  },
  {
    id: "linux-paths",
    domain: "linux",
    title: "Đường dẫn và vị trí",
    description:
      "Đọc cây thư mục ảo và định vị bằng đường dẫn tuyệt đối hoặc tương đối.",
    examples: ["pwd", "ls -A", "cd projects"],
    steps: [
      "Chạy pwd để biết thư mục hiện tại. Đường dẫn bắt đầu bằng / được tính từ thư mục gốc.",
      "Dùng ls để xem nội dung, rồi thử ls -A để thấy cả tên bắt đầu bằng dấu chấm.",
      "Chạy cd projects, rồi cd .. để quay về thư mục cha. Xem sự kiện đổi vị trí trong dòng thời gian.",
    ],
    takeaway:
      "Một đường dẫn tương đối bắt đầu từ thư mục hiện tại. Cây mô phỏng chỉ chứa tệp thường và thư mục ảo.",
  },
  {
    id: "linux-files",
    domain: "linux",
    title: "Tệp và thư mục",
    description:
      "Tạo thư mục, sao chép tệp và quan sát từng thay đổi trong cây.",
    examples: [
      "mkdir -p work/day",
      "cp README.txt work/day/note.txt",
      "cat work/day/note.txt",
    ],
    steps: [
      "Chạy mkdir -p work/day, rồi phát lại để quan sát thứ tự tạo các thư mục cha.",
      "Dùng cp README.txt work/day/note.txt để sao chép tệp mẫu. Dùng cat work/day/note.txt để đọc nó.",
      "Thử rmdir work/day khi thư mục còn tệp. Dùng rm work/day/note.txt rồi chạy lại rmdir work/day.",
      "Thử touch work/draft.txt để tạo tệp trống và mv work/draft.txt work/archive.txt để đổi tên.",
    ],
    takeaway:
      "rm xử lý tệp thường và rmdir chỉ xóa thư mục rỗng. Bài học giới hạn số mục và không mô phỏng quyền truy cập, liên kết hay thao tác đệ quy.",
  },
  {
    id: "linux-permissions",
    domain: "linux-system",
    title: "Quyền tệp",
    description: "Thử đọc tệp và đổi quyền với tư cách người dùng learner.",
    examples: ["cat private.txt", "chmod 044 private.txt", "cat shared.txt"],
    steps: [
      "Đọc private.txt, rồi dùng chmod 044 private.txt. Thử đọc lại để thấy quyền đọc của nhóm và người khác không áp dụng cho chủ sở hữu.",
      "Đọc shared.txt để thử quyền của nhóm learners. Đọc public.txt để thử quyền của người khác.",
      "Dùng cat với group-denied.txt và other-denied.txt. Đối chiếu quyền của nhóm và người khác trong bảng.",
      "Thử chmod 600 shared.txt. learner thuộc nhóm learners nhưng không sở hữu tệp này.",
    ],
    takeaway:
      "Ba chữ số bát phân lần lượt là quyền của chủ sở hữu, nhóm và người khác. Trong mỗi chữ số, đọc có giá trị 4, ghi là 2 và thực thi là 1. Hệ thống chỉ kiểm tra một nhóm quyền phù hợp.",
  },
  {
    id: "linux-processes",
    domain: "linux-system",
    title: "Tiến trình và tín hiệu",
    description:
      "Theo dõi một tiến trình khi nhận tín hiệu dừng, tiếp tục hoặc kết thúc.",
    examples: ["ps -e", "kill -STOP 101", "kill -TERM 101", "kill -CONT 101"],
    steps: [
      "Chạy ps -e để xem mọi tiến trình trong bài. Kết quả mô phỏng rút gọn còn mã tiến trình (PID), trạng thái và tên lệnh.",
      "Gửi STOP rồi TERM tới PID 101. Quan sát trạng thái dừng và tín hiệu TERM đang chờ.",
      "Gửi CONT tới PID 101. Lùi một bước để xem sự kiện tiếp tục trước sự kiện kết thúc. Thử gửi STOP tới PID 1: bài mô phỏng từ chối vì tiến trình thuộc root.",
    ],
    takeaway:
      "STOP tạm dừng tiến trình, CONT tiếp tục, còn TERM yêu cầu kết thúc. Bài này bỏ qua bộ xử lý tín hiệu và quy tắc riêng của PID 1 trên Linux. Tiến trình kết thúc sẽ biến mất khỏi bảng.",
  },
  {
    id: "git-staging",
    domain: "git",
    title: "Từ thay đổi đến commit",
    description:
      "So sánh nội dung tệp đang sửa, bản đã đưa vào index, và bản trong commit hiện tại (HEAD).",
    examples: [
      'edit README.md "Bản đã chọn"',
      "git add README.md",
      "git status --short",
      'git commit -m "Lưu bản đã chọn"',
      "git log --oneline",
    ],
    steps: [
      'Dùng edit README.md "Bản đã chọn" để sửa tệp trong mô phỏng. Chạy git status --short rồi quan sát chữ M ở cột thứ hai. edit là thao tác mô phỏng của DevVisual.',
      'Chạy git add README.md, rồi edit README.md "Bản mới hơn". Chạy lại git status --short. Hai chữ M cho thấy index khác HEAD và thư mục làm việc khác index.',
      'Dùng git commit -m "Lưu bản đã chọn". So sánh ba bản của tệp, rồi lùi một bước để xem HEAD trước commit.',
      "Chạy git log --oneline để xem lịch sử. Ký hiệu c01, c02 là số thứ tự trong bài. Git thật hiển thị một phần mã băm của commit.",
    ],
    takeaway:
      "git add đưa nội dung tại thời điểm chạy vào index. Commit chụp lại index. Dùng git add lại để cập nhật index sau khi sửa. Nội dung tệp đang sửa vẫn giữ nguyên.",
  },
  {
    id: "git-branches",
    domain: "git",
    title: "Nhánh và hợp nhất",
    description:
      "Theo dõi mỗi nhánh trỏ đến commit nào và xử lý hai thay đổi đụng nhau.",
    examples: [
      "git branch topic",
      "git switch topic",
      "git merge topic",
      "git status --short",
    ],
    steps: [
      "Chạy git branch topic. Hai nhánh cùng trỏ đến c01. Bản làm việc chưa đổi vì HEAD vẫn chọn main.",
      'Chạy git switch topic, edit README.md "Bản topic", git add README.md và git commit -m "Sửa trên topic".',
      'Chạy git switch main, edit README.md "Bản main", git add README.md và git commit -m "Sửa trên main". Bài này yêu cầu thư mục làm việc và index sạch trước khi chuyển sang nhánh khác hoặc hợp nhất.',
      "Chạy git merge topic. HEAD giữ nguyên và bảng đánh dấu tệp chưa hợp nhất. git status --short hiển thị UU khi hai nhánh cùng sửa tệp theo cách khác nhau.",
      'Dùng edit README.md "Bản kết hợp" để thay đoạn có dấu xung đột. Chạy git add README.md và git commit -m "Hợp nhất topic". So sánh hai cha của commit và lùi một bước để xem HEAD cũ.',
    ],
    takeaway:
      "Khi fast-forward, main tiến đến commit của topic, còn index và thư mục làm việc nhận bản chụp từ commit đó. Không có commit hợp nhất mới. Khi hai nhánh đã rẽ, Git so sánh thay đổi với tổ tiên chung. Bài này chỉ mô phỏng tệp một dòng.",
  },
  {
    id: "docker-lifecycle",
    domain: "docker",
    title: "Từ image đến container",
    description:
      "Quan sát image cục bộ và các trạng thái của container trong phiên mô phỏng.",
    examples: [
      `docker pull ${DOCKER_LESSON_IMAGE}`,
      `docker run -d --name demo ${DOCKER_LESSON_IMAGE} sleep 600`,
      "docker ps -a",
      "docker stop demo",
    ],
    steps: [
      `Chạy docker pull ${DOCKER_LESSON_IMAGE} rồi docker image ls. Image có trong kho cục bộ mô phỏng. Chưa có container nào.`,
      `Chạy docker run -d --name demo ${DOCKER_LESSON_IMAGE} sleep 600. Lùi một bước để xem trạng thái Đã tạo trước khi container chạy. Nếu chưa có image, run thực hiện bước lấy image trước.`,
      "Chạy docker stop demo rồi so sánh docker ps và docker ps -a. Dùng docker start demo và quan sát mã container vẫn giữ nguyên.",
      `Dừng và xóa demo bằng docker stop demo rồi docker rm demo. Image vẫn còn. Sau khi xóa mọi container dùng image, thử docker image rm ${DOCKER_LESSON_IMAGE}.`,
    ],
    takeaway:
      "Một image có thể làm mẫu cho nhiều container. Dừng giữ lại container để bạn khởi động lại. Bài này mô phỏng một image, không tải dữ liệu và không tính thời gian chạy sleep.",
  },
  {
    id: "docker-resources",
    domain: "docker",
    title: "Mạng, cổng và volume",
    description:
      "Thử kết nối hai container, quan sát ánh xạ cổng và đọc dữ liệu sau khi thay container.",
    examples: [
      "docker network create lab",
      `docker run -d --name web --network lab -p 127.0.0.1:8080:80 ${DOCKER_LESSON_IMAGE} httpd -f -p 80`,
      "docker network connect lab client",
      "docker volume create notes",
    ],
    steps: [
      `Tạo mạng lab và chạy lệnh mẫu tạo web. Tạo client trên bridge mặc định bằng docker run -d --name client ${DOCKER_LESSON_IMAGE} httpd -f -p 80.`,
      "Thử probe container client web trước và sau docker network connect lab client. Khi cả hai container cùng ở mạng lab, client tìm được web theo tên.",
      "Thử probe host 8080, rồi docker stop web và thử lại. Cấu hình cổng vẫn còn trong bảng, nhưng ánh xạ chỉ hoạt động khi container đang chạy. Xóa web và dừng rồi xóa client để dọn chỗ cho phần volume.",
      `Tạo notes bằng docker volume create notes. Bài này yêu cầu tạo trước, còn Docker có thể tự tạo named volume khi chạy container. Chạy docker run -d --name writer --mount type=volume,src=notes,dst=/data ${DOCKER_LESSON_IMAGE} httpd -f -p 80.`,
      'Dùng note write writer "Chào Docker". Chạy docker stop writer và docker rm writer. Chạy lại lệnh tạo container với tên reader, vẫn gắn notes, rồi dùng note read reader.',
    ],
    takeaway:
      "Cổng công bố và tra tên trên mạng lab là hai đường riêng. Dữ liệu notes thuộc volume và giữ lại trong phiên dù container bị xóa. probe và note là thao tác mô phỏng dành cho bài học.",
  },
  {
    id: "network-request",
    domain: "network",
    title: "Từ DNS đến HTTP",
    description:
      "Theo dõi một yêu cầu GET qua ba bước: tra tên DNS, mở kết nối TCP và nhận phản hồi HTTP.",
    examples: NETWORK_REQUEST_EXAMPLES,
    steps: [
      "Chạy request http://learn.test/. Chọn bước DNS trả địa chỉ IPv4 để xem bản ghi A của learn.test chứa địa chỉ 192.0.2.10.",
      "Tiến qua SYN từ máy khách, SYN-ACK từ máy chủ và ACK từ máy khách. Quan sát yêu cầu HTTP chỉ bắt đầu sau khi kết nối TCP được thiết lập trong bài này.",
      "Thử request http://learn.test/missing. Mã HTTP 404 xuất hiện sau khi kết nối đến máy chủ, vì máy chủ không tìm thấy tài nguyên /missing.",
      "Thử request http://missing.test/. Phản hồi DNS NXDOMAIN có nghĩa tên miền không tồn tại trong mô hình. Phiên này dừng trước TCP và HTTP.",
    ],
    takeaway:
      "request là thao tác mô phỏng với ba địa chỉ mẫu. Khi tra tên thành công, bài luôn mở kết nối mới. Mô hình bỏ qua bộ nhớ đệm DNS, TLS, truyền lại và đóng kết nối.",
  },
] as const;

const LESSON_TOPICS = {
  counter: "Thực hành bộ đếm",
  linux: "Linux · Hệ thống tệp",
  "linux-system": "Linux · Quyền và tiến trình",
  git: "Git · Working tree, index và HEAD",
  docker: "Docker · Image và container",
  network: "Mạng máy tính · DNS, TCP và HTTP",
};

type Lesson = (typeof LESSONS)[number];
export type RecordedRun<State> = CommandRun<State> &
  Readonly<{ before: State }>;
type StateFrame<State> = PlaybackFrame & Readonly<{ state: State }>;
type SessionModel<State> = Readonly<{
  execute: (
    state: State,
    command: string,
    number: number,
  ) => CommandRun<State>["result"];
  project: (
    state: State,
    event: SimulationEvent,
  ) => { state: State; caption: string };
  summarize: (state: State) => string;
  View: ComponentType<{ state: State }>;
}>;
const EMPTY_RUNS: readonly never[] = [];
const HISTORY_LIMIT = 20;
const STEP_DURATION_MS = 550;

function CounterStateView({ state }: { state: number }) {
  return (
    <div className="lab-state-view">
      <p>Giá trị bộ đếm</p>
      <strong>{state}</strong>
      <meter
        min={0}
        max={99}
        value={state}
        aria-label="Giá trị trên thang 0 đến 99"
      />
      <div className="lab-state-scale" aria-hidden="true">
        <span>0 · Tối thiểu</span>
        <span>99 · Tối đa</span>
      </div>
    </div>
  );
}

const counterModel: SessionModel<number> = {
  execute(state, command, number) {
    const result = runCounterCommand(state, command, number);
    return { ...result, nextState: result.nextState.value };
  },
  project(state, event) {
    const step = readCounterStep(event);
    return step
      ? { state: step.value, caption: `Cộng ${step.amount}` }
      : { state, caption: event.type };
  },
  summarize: (state) => `Giá trị ${state}`,
  View: CounterStateView,
};

const FILESYSTEM_EVENT_LABELS: Readonly<Partial<Record<string, string>>> = {
  "filesystem.cwd.changed": "Đổi thư mục hiện tại",
  "filesystem.directory.created": "Tạo thư mục",
  "filesystem.file.created": "Tạo tệp",
  "filesystem.entry.touched": "Cập nhật thời gian sửa đổi",
  "filesystem.file.copied": "Sao chép tệp",
  "filesystem.entry.moved": "Di chuyển mục",
  "filesystem.entry.removed": "Xóa mục",
};

const filesystemModel: SessionModel<FilesystemState> = {
  execute(state, command, number) {
    return runFilesystemCommand(state, command, {
      executionId: `filesystem-${number}`,
      occurredAt: new Date(Date.UTC(2000, 0, 1) + number * 1000).toISOString(),
    });
  },
  project(state, event) {
    return {
      state: applyFilesystemEvent(state, event),
      caption: `${FILESYSTEM_EVENT_LABELS[event.type] ?? event.type} · ${String(event.payload.path)}`,
    };
  },
  summarize: ({ cwd, entries }) =>
    `Thư mục ${cwd}. ${Object.keys(entries).length} mục`,
  View: FilesystemStateView,
};

const PROCESS_EVENT_LABELS: Readonly<Partial<Record<string, string>>> = {
  "linux.process.stopped": "Dừng tiến trình",
  "linux.process.continued": "Tiếp tục tiến trình",
  "linux.process.pending": "TERM đang chờ",
  "linux.process.exited": "Kết thúc tiến trình",
};

const permissionModel: SessionModel<LinuxSystem> = {
  execute(state, command, number) {
    return runSystemCommand(state, command, {
      executionId: `linux-system-${number}`,
      occurredAt: new Date(Date.UTC(2000, 0, 1) + number * 1000).toISOString(),
    });
  },
  project(state, event) {
    const nextState = applySystemEvent(state, event);
    const row = permissionRows(nextState).find(
      ({ path }) => path === event.payload.path,
    );
    const processLabel = PROCESS_EVENT_LABELS[event.type];
    const caption =
      event.type === "linux.mode.changed" && row
        ? `Đổi quyền ${row.name} thành ${row.mode}`
        : processLabel
          ? `${processLabel} · PID ${String(event.payload.pid)}`
          : event.type;
    return { state: nextState, caption };
  },
  summarize: ({ files }) => `${Object.keys(files).length} tệp`,
  View: PermissionStateView,
};

const processModel: SessionModel<LinuxSystem> = {
  ...permissionModel,
  summarize: ({ processes }) => `${processes.length} tiến trình`,
  View: ProcessStateView,
};

function gitExecution(
  lesson: GitLesson,
): SessionModel<GitRepository>["execute"] {
  return (state, command, number) => {
    return runGitCommand(
      state,
      command,
      {
        executionId: `git-${number}`,
        occurredAt: "2000-01-01T00:00:00.000Z",
      },
      lesson,
    );
  };
}

const gitModel: SessionModel<GitRepository> = {
  execute: gitExecution("staging"),
  project(state, event) {
    let caption = event.type;
    const { id, path, branch } = event.payload;
    if (event.type === "git.worktree.edited") caption = `Sửa ${String(path)}`;
    if (event.type === "git.index.updated")
      caption = `Đưa ${String(path)} vào index`;
    if (event.type === "git.commit.created")
      caption = `Tạo commit ${String(id)}`;
    if (event.type === "git.branch.created")
      caption = `Tạo nhánh ${String(branch)}`;
    if (event.type === "git.branch.switched")
      caption = `Chuyển sang ${String(branch)}`;
    if (event.type === "git.merge.fastforwarded")
      caption = `Fast-forward tới ${String(id)}`;
    if (event.type === "git.merge.committed")
      caption = `Tạo commit hợp nhất ${String(id)}`;
    if (event.type === "git.merge.conflicted")
      caption = `Xung đột khi hợp nhất ${String(branch)}`;
    return { state: applyGitEvent(state, event), caption };
  },
  summarize: (state) => `HEAD ở ${headCommit(state).id}`,
  View: GitRepositoryStateView,
};

const gitBranchModel: SessionModel<GitRepository> = {
  ...gitModel,
  execute: gitExecution("branching"),
  summarize: (state) =>
    `HEAD ở ${state.currentBranch}, commit ${headCommit(state).id}`,
  View: GitBranchStateView,
};

const DOCKER_EVENT_LABELS: Readonly<Partial<Record<string, string>>> = {
  "docker.image.pulled": "Lấy image",
  "docker.image.removed": "Xóa image",
  "docker.container.created": "Tạo container",
  "docker.container.started": "Khởi động container",
  "docker.container.stopped": "Dừng container",
  "docker.container.removed": "Xóa container",
  "docker.network.created": "Tạo mạng",
  "docker.network.connected": "Nối vào mạng lab",
  "docker.volume.created": "Tạo volume",
  "docker.volume.removed": "Xóa volume",
  "docker.volume.written": "Ghi dữ liệu volume",
};

function dockerExecution(
  lesson: DockerLesson,
): SessionModel<DockerState>["execute"] {
  return (state, command, number) =>
    runDockerCommand(
      state,
      command,
      {
        executionId: `docker-${number}`,
        occurredAt: "2000-01-01T00:00:00.000Z",
      },
      lesson,
    );
}

const dockerModel: SessionModel<DockerState> = {
  execute: dockerExecution("lifecycle"),
  project(state, event) {
    const { name, image, network, volume } = event.payload;
    return {
      state: applyDockerEvent(state, event),
      caption: `${DOCKER_EVENT_LABELS[event.type] ?? event.type} · ${String(name ?? image ?? network ?? volume)}`,
    };
  },
  summarize: ({ images, containers }) =>
    `${images.length} image, ${containers.length} container`,
  View: DockerLifecycleStateView,
};

const dockerResourcesModel: SessionModel<DockerState> = {
  ...dockerModel,
  execute: dockerExecution("resources"),
  summarize: ({ containers, labNetwork, notesVolume }) =>
    `${containers.length} container. Mạng lab ${labNetwork ? "đã tạo" : "chưa tạo"}. Volume notes ${notesVolume ? "đã tạo" : "chưa tạo"}`,
  View: DockerResourcesStateView,
};

const NETWORK_EVENT_LABELS: Readonly<Partial<Record<string, string>>> = {
  "network.dns.queried": "Tra bản ghi A",
  "network.dns.resolved": "DNS trả địa chỉ IPv4",
  "network.dns.nxdomain": "DNS trả NXDOMAIN",
  "network.tcp.syn": "Máy khách gửi SYN",
  "network.tcp.synack": "Máy chủ gửi SYN-ACK",
  "network.tcp.ack": "Máy khách gửi ACK",
  "network.http.requested": "Máy khách gửi HTTP GET",
  "network.http.responded": "Máy chủ trả phản hồi HTTP",
};

const networkModel: SessionModel<NetworkState> = {
  execute: (state, command, number) =>
    runNetworkCommand(state, command, {
      executionId: `network-${number}`,
      occurredAt: "2000-01-01T00:00:00.000Z",
    }),
  project: (state, event) => ({
    state: applyNetworkEvent(state, event),
    caption: NETWORK_EVENT_LABELS[event.type] ?? event.type,
  }),
  summarize: summarizeNetworkState,
  View: NetworkRequestStateView,
};

function createFrames<State>(
  runs: readonly RecordedRun<State>[],
  initialState: State,
  model: SessionModel<State>,
) {
  const frames: StateFrame<State>[] = [
    {
      id: "initial",
      state: runs[0]?.before ?? initialState,
      caption:
        runs[0] && runs[0].number > 1
          ? "Đầu lịch sử lưu lại"
          : "Trạng thái đầu",
      detail: "Ảnh chụp trước lệnh đầu tiên trong dòng này",
    },
  ];
  for (const { number, result, before } of runs) {
    if (!result.events.length) {
      frames.push({
        id: String(number),
        state: result.nextState,
        caption: result.status === "failed" ? "Lệnh thất bại" : "Lệnh hoàn tất",
        detail: `Lệnh ${number} · Không có sự kiện thay đổi`,
      });
    }
    let state = before;
    for (const event of result.events) {
      const projected = model.project(state, event);
      state = projected.state;
      frames.push({
        id: event.id,
        state,
        caption: projected.caption,
        detail: `Lệnh ${number} · Sự kiện ${event.sequence}`,
      });
    }
  }
  return frames;
}

function WorkspaceSession<State>({
  lesson,
  initialState,
  model,
  runs,
  onRunsChange,
  guidance,
  examples = lesson.examples,
}: {
  lesson: Lesson;
  initialState: State;
  model: SessionModel<State>;
  runs: readonly RecordedRun<State>[];
  onRunsChange: (runs: readonly RecordedRun<State>[], command?: string) => void;
  guidance?: ReactNode;
  examples?: readonly string[];
}) {
  const [cursor, setCursor] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const frames = useMemo(
    () => createFrames(runs, initialState, model),
    [runs, initialState, model],
  );
  const lastIndex = frames.length - 1;
  const frameIndex = cursor ?? lastIndex;
  const frame = frames[frameIndex]!;

  useEffect(() => {
    if (!playing || frameIndex >= lastIndex) return;
    const timer = window.setTimeout(() => {
      const next = frameIndex + 1;
      setCursor(next);
      if (next === lastIndex) setPlaying(false);
    }, STEP_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [playing, frameIndex, lastIndex]);

  function execute(command: string): CommandRun<State>["result"] {
    const previous = runs.at(-1);
    const number = (previous?.number ?? 0) + 1;
    const before = previous?.result.nextState ?? initialState;
    const result = model.execute(before, command, number);
    const displayCommand =
      command.length > 160 ? command.slice(0, 160) + "…" : command;
    onRunsChange(
      [
        ...runs.slice(1 - HISTORY_LIMIT),
        { number, command: displayCommand, before, result },
      ],
      command,
    );
    setPlaying(false);
    setCursor(null);
    return result;
  }

  function seek(index: number) {
    setPlaying(false);
    setCursor(index);
  }

  function togglePlayback() {
    if (lastIndex === 0) return;
    if (playing) {
      setPlaying(false);
    } else {
      if (frameIndex === lastIndex) setCursor(0);
      setPlaying(true);
    }
  }

  function resetSession() {
    if (!window.confirm("Đặt lại trạng thái và xóa lịch sử của bài này?"))
      return;
    onRunsChange(EMPTY_RUNS);
    setPlaying(false);
    setCursor(null);
    setResetCount((count) => count + 1);
  }

  const reset = (
    <button
      type="button"
      className="lab-reset"
      aria-disabled={!runs.length}
      onClick={() => runs.length && resetSession()}
    >
      <RotateCcw size={16} aria-hidden="true" /> Đặt lại phiên
    </button>
  );

  return (
    <>
      {guidance && (
        <aside className="lab-guide guided-instructions" aria-label="Hướng dẫn">
          {guidance}
          {reset}
        </aside>
      )}
      <div className="lab-workspace-grid">
        <CommandTerminal
          key={resetCount}
          runs={runs}
          examples={examples}
          execute={execute}
        />
        <section className="lab-panel lab-state" aria-labelledby="state-title">
          <header className="lab-panel-header">
            <h2 id="state-title">
              <Activity size={18} aria-hidden="true" /> Trạng thái
            </h2>
            <span className="lab-state-mode">
              {frameIndex === lastIndex ? "Mới nhất" : "Đang xem lại"}
            </span>
          </header>
          <model.View state={frame.state} />
          <div className="lab-state-caption">
            <span>{frame.caption}</span>
            <small>{frame.detail}</small>
          </div>
        </section>
        <PlaybackTimeline
          frames={frames}
          cursor={frameIndex}
          playing={playing}
          announcement={
            cursor !== null && !playing
              ? `Bước ${frameIndex}. ${model.summarize(frame.state)}. ${frame.caption}.`
              : ""
          }
          onSeek={seek}
          onToggle={togglePlayback}
        />
      </div>
      {!guidance && (
        <aside className="lab-guide" aria-labelledby="guide-title">
          <section className="lab-panel">
            <header className="lab-panel-header">
              <h2 id="guide-title">
                <BookOpen size={18} aria-hidden="true" /> Hướng dẫn
              </h2>
            </header>
            <ol className="lab-lesson-steps">
              {lesson.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <div className="lab-takeaway">
              <h3>
                <CircleHelp size={16} aria-hidden="true" /> Điều cần nhớ
              </h3>
              <p>{lesson.takeaway}</p>
            </div>
          </section>
          {reset}
        </aside>
      )}
    </>
  );
}

export type DockerWorkspaceRun = RecordedRun<DockerState>;

export function DockerWorkspaceSession({
  lessonId,
  runs,
  onRunsChange,
  guidance,
  examples,
}: {
  lessonId: Extract<Lesson, { domain: "docker" }>["id"];
  runs: readonly DockerWorkspaceRun[];
  onRunsChange: (runs: readonly DockerWorkspaceRun[], command?: string) => void;
  guidance?: ReactNode;
  examples?: readonly string[];
}) {
  const lesson = LESSONS.find(
    (entry) => entry.id === lessonId && entry.domain === "docker",
  );
  if (!lesson) {
    return (
      <section className="learning-section" aria-labelledby="missing-practice">
        <h2 id="missing-practice">Không tìm thấy bài mô phỏng</h2>
        <Link className="learning-link" to="/courses/docker">
          Về lộ trình Docker
        </Link>
      </section>
    );
  }
  return (
    <WorkspaceSession
      lesson={lesson}
      model={
        lessonId === "docker-resources" ? dockerResourcesModel : dockerModel
      }
      initialState={initialDockerState}
      runs={runs}
      onRunsChange={onRunsChange}
      guidance={guidance}
      examples={examples}
    />
  );
}

type GuidedSessionState<State> = Readonly<{
  runs: readonly RecordedRun<State>[];
  onRunsChange: (runs: readonly RecordedRun<State>[], command?: string) => void;
  guidance?: ReactNode;
  examples?: readonly string[];
}>;

function MissingCoursePractice({
  course,
}: {
  course: "linux" | "git" | "networking";
}) {
  return (
    <section
      className="learning-section"
      aria-labelledby="missing-course-practice"
    >
      <h2 id="missing-course-practice">Không tìm thấy bài mô phỏng</h2>
      <Link className="learning-link" to={`/courses/${course}`}>
        Về lộ trình {courseLabel[course]}
      </Link>
    </section>
  );
}

export function FilesystemWorkspaceSession({
  lessonId,
  ...attempt
}: GuidedSessionState<FilesystemState> & {
  lessonId: Extract<Lesson, { domain: "linux" }>["id"];
}) {
  const lesson = LESSONS.find((entry) => entry.id === lessonId);
  if (!lesson) return <MissingCoursePractice course="linux" />;
  return (
    <WorkspaceSession
      lesson={lesson}
      model={filesystemModel}
      initialState={initialFilesystem}
      {...attempt}
    />
  );
}

export function LinuxSystemWorkspaceSession({
  lessonId,
  ...attempt
}: GuidedSessionState<LinuxSystem> & {
  lessonId: Extract<Lesson, { domain: "linux-system" }>["id"];
}) {
  const lesson = LESSONS.find((entry) => entry.id === lessonId);
  if (!lesson) return <MissingCoursePractice course="linux" />;
  return (
    <WorkspaceSession
      lesson={lesson}
      model={lessonId === "linux-permissions" ? permissionModel : processModel}
      initialState={initialLinuxSystem}
      {...attempt}
    />
  );
}

export function GitWorkspaceSession({
  lessonId,
  ...attempt
}: GuidedSessionState<GitRepository> & {
  lessonId: Extract<Lesson, { domain: "git" }>["id"];
}) {
  const lesson = LESSONS.find((entry) => entry.id === lessonId);
  if (!lesson) return <MissingCoursePractice course="git" />;
  return (
    <WorkspaceSession
      lesson={lesson}
      model={lessonId === "git-branches" ? gitBranchModel : gitModel}
      initialState={initialGitRepository}
      {...attempt}
    />
  );
}

export function NetworkWorkspaceSession({
  lessonId,
  ...attempt
}: GuidedSessionState<NetworkState> & {
  lessonId: Extract<Lesson, { domain: "network" }>["id"];
}) {
  const lesson = LESSONS.find((entry) => entry.id === lessonId);
  if (!lesson) return <MissingCoursePractice course="networking" />;
  return (
    <WorkspaceSession
      lesson={lesson}
      model={networkModel}
      initialState={initialNetworkState}
      {...attempt}
    />
  );
}

export function LessonWorkspace() {
  const { lessonId } = useParams();
  const [counterRuns, setCounterRuns] = useState<
    Partial<Record<string, readonly RecordedRun<number>[]>>
  >({});
  const [filesystemRuns, setFilesystemRuns] = useState<
    Partial<Record<string, readonly RecordedRun<FilesystemState>[]>>
  >({});
  const [systemRuns, setSystemRuns] = useState<
    Partial<Record<string, readonly RecordedRun<LinuxSystem>[]>>
  >({});
  const [gitRuns, setGitRuns] = useState<
    Partial<Record<string, readonly RecordedRun<GitRepository>[]>>
  >({});
  const [dockerRuns, setDockerRuns] = useState<
    Partial<Record<string, readonly RecordedRun<DockerState>[]>>
  >({});
  const [networkRuns, setNetworkRuns] =
    useState<readonly RecordedRun<NetworkState>[]>(EMPTY_RUNS);
  const lesson =
    LESSONS.find(({ id }) => id === lessonId) ?? (lessonId ? null : LESSONS[0]);
  const heading = useRef<HTMLHeadingElement>(null);
  const priorLesson = useRef(lesson?.id);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${lesson?.title ?? "Không tìm thấy bài học"} | DevVisual`;
    if (priorLesson.current !== lesson?.id) heading.current?.focus();
    priorLesson.current = lesson?.id;
    return () => {
      document.title = previousTitle;
    };
  }, [lesson]);

  return (
    <div className="learning-workspace">
      <a className="skip-link" href="#main-content">
        Chuyển đến nội dung chính
      </a>
      <header className="lab-topbar">
        <Link className="wordmark" to="/" aria-label="DevVisual, trang chủ">
          <span className="wordmark-icon" aria-hidden="true">
            D<span>.</span>
          </span>
          <span>
            dev<span className="wordmark-light">visual</span>
          </span>
        </Link>
        <span className="lab-topbar-title">
          <ChevronRight size={14} aria-hidden="true" /> Phòng thực hành
        </span>
        <a className="lab-back" href="/#lo-trinh">
          <ArrowLeft size={16} aria-hidden="true" /> Về lộ trình
        </a>
      </header>
      <div className="lab-layout">
        <nav className="lab-lessons" aria-label="Danh sách bài học">
          <p>
            <Layers2 size={16} aria-hidden="true" /> Bài học
          </p>
          <ul>
            {LESSONS.map(({ id, title }, index) => (
              <li key={id}>
                <Link
                  to={`/workspace/${id}`}
                  aria-current={lesson?.id === id ? "page" : undefined}
                >
                  <span aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <main id="main-content" className="lab-main" tabIndex={-1}>
          <header className="lab-intro">
            {lesson && (
              <p className="lab-topic">{LESSON_TOPICS[lesson.domain]}</p>
            )}
            <h1 ref={heading} tabIndex={-1}>
              {lesson?.title ?? "Không tìm thấy bài học"}
            </h1>
            <p>
              {lesson?.description ??
                "Chọn một bài trong danh sách để bắt đầu thực hành."}
            </p>
          </header>
          {lesson?.domain === "counter" && (
            <WorkspaceSession
              key={lesson.id}
              lesson={lesson}
              model={counterModel}
              initialState={lesson.initialValue}
              runs={counterRuns[lesson.id] ?? EMPTY_RUNS}
              onRunsChange={(runs) =>
                setCounterRuns((history) => ({ ...history, [lesson.id]: runs }))
              }
            />
          )}
          {lesson?.domain === "linux" && (
            <FilesystemWorkspaceSession
              key={lesson.id}
              lessonId={lesson.id}
              runs={filesystemRuns[lesson.id] ?? EMPTY_RUNS}
              onRunsChange={(runs) =>
                setFilesystemRuns((history) => ({
                  ...history,
                  [lesson.id]: runs,
                }))
              }
            />
          )}
          {lesson?.domain === "linux-system" && (
            <LinuxSystemWorkspaceSession
              key={lesson.id}
              lessonId={lesson.id}
              runs={systemRuns[lesson.id] ?? EMPTY_RUNS}
              onRunsChange={(runs) =>
                setSystemRuns((history) => ({ ...history, [lesson.id]: runs }))
              }
            />
          )}
          {lesson?.domain === "git" && (
            <GitWorkspaceSession
              key={lesson.id}
              lessonId={lesson.id}
              runs={gitRuns[lesson.id] ?? EMPTY_RUNS}
              onRunsChange={(runs) =>
                setGitRuns((history) => ({ ...history, [lesson.id]: runs }))
              }
            />
          )}
          {lesson?.domain === "docker" && (
            <DockerWorkspaceSession
              key={lesson.id}
              lessonId={lesson.id}
              runs={dockerRuns[lesson.id] ?? EMPTY_RUNS}
              onRunsChange={(runs) =>
                setDockerRuns((history) => ({ ...history, [lesson.id]: runs }))
              }
            />
          )}
          {lesson?.domain === "network" && (
            <NetworkWorkspaceSession
              key={lesson.id}
              lessonId={lesson.id}
              runs={networkRuns}
              onRunsChange={setNetworkRuns}
            />
          )}
        </main>
      </div>
    </div>
  );
}
