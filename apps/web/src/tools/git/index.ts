import type { GitGuide } from "../../learning/git-guide";
import {
  defineLab,
  defineTool,
  type Lab,
} from "../../visualization/tool-module";
import {
  applyGitEvent,
  headCommit,
  initialGitRepository,
  runGitCommand,
  type GitLesson,
  type GitRepository,
} from "./git-repository";
import { canCompleteGitStep } from "./git-guide-progress";
import {
  GitBranchStateView,
  GitRepositoryStateView,
} from "./GitRepositoryStateView";
import { gitScene } from "./git-scene";
import { branchesStory, stagingStory } from "./git-stories";

type Project = Lab<GitRepository>["project"];

const project: Project = (state, event) => {
  const { id, path, branch } = event.payload;
  const captions: Readonly<Partial<Record<string, string>>> = {
    "git.worktree.edited": `Sửa ${String(path)}`,
    "git.index.updated": `Đưa ${String(path)} vào index`,
    "git.commit.created": `Tạo commit ${String(id)}`,
    "git.branch.created": `Tạo nhánh ${String(branch)}`,
    "git.branch.switched": `Chuyển sang ${String(branch)}`,
    "git.merge.fastforwarded": `Fast-forward tới ${String(id)}`,
    "git.merge.committed": `Tạo commit hợp nhất ${String(id)}`,
    "git.merge.conflicted": `Xung đột khi hợp nhất ${String(branch)}`,
  };
  return {
    state: applyGitEvent(state, event),
    caption: captions[event.type] ?? event.type,
  };
};

const execute =
  (lesson: GitLesson): Lab<GitRepository>["execute"] =>
  (state, command, number) =>
    runGitCommand(
      state,
      command,
      { executionId: `git-${number}`, occurredAt: "2000-01-01T00:00:00.000Z" },
      lesson,
    );

const base = {
  topic: "Git · Working tree, index và HEAD",
  initialState: initialGitRepository,
  project,
  scene: gitScene,
  advanceGuide: ((guide, completed, command, result, before) =>
    canCompleteGitStep(
      (guide as GitGuide).steps[completed]?.check,
      command,
      result,
      before,
    )
      ? completed + 1
      : completed) satisfies Lab<GitRepository>["advanceGuide"],
};

const limits = [
  "Kho mẫu có hai tệp một dòng, hai nhánh main và topic, tối đa 12 commit.",
  "c01, c02 là số thứ tự trong bài. Git thật dùng mã băm của nội dung commit.",
  "edit là thao tác của bài học, thay cho trình soạn thảo của bạn.",
];

export default defineTool({
  id: "git",
  title: "Git",
  order: 2,
  labs: [
    defineLab<GitRepository>({
      ...base,
      id: "git-staging",
      title: "Từ thay đổi đến commit",
      description:
        "So sánh nội dung tệp đang sửa, bản đã đưa vào index, và bản trong commit hiện tại (HEAD).",
      examples: [
        'edit README.md "Bản đã chọn"',
        "git add README.md",
        'edit README.md "Bản mới hơn"',
        "git status --short",
        'git commit -m "Lưu bản đã chọn"',
        "git status --short",
        "git add README.md",
        'git commit -m "Lưu bản mới hơn"',
        "git status --short",
        "git log --oneline",
      ],
      story: stagingStory,
      execute: execute("staging"),
      summarize: (state) => `HEAD ở ${headCommit(state).id}`,
      StateView: GitRepositoryStateView,
      lesson: {
        problem:
          "Bạn sửa tệp, commit, rồi phát hiện commit thiếu thay đổi mới nhất. Nội dung đã nằm ở đâu lúc bạn chạy git commit?",
        observe:
          "Nội dung tệp đi từ Đang sửa sang Index khi bạn add, rồi từ Index thành commit mới. Hai chặng này tách rời nhau.",
        steps: [
          'Dùng edit README.md "Bản đã chọn" để sửa tệp trong mô phỏng. Chạy git status --short rồi quan sát chữ M ở cột thứ hai.',
          'Chạy git add README.md, rồi edit README.md "Bản mới hơn". Chạy lại git status --short. Hai chữ M cho thấy index khác HEAD và thư mục làm việc khác index.',
          'Dùng git commit -m "Lưu bản đã chọn". So sánh ba bản của tệp, rồi lùi một bước để xem HEAD trước commit.',
          "Chạy git log --oneline để xem lịch sử.",
        ],
        explanation:
          "git add đưa nội dung tại thời điểm chạy vào index. Commit chụp lại index. Dùng git add lại để cập nhật index sau khi sửa. Nội dung tệp đang sửa vẫn giữ nguyên.",
        limits,
        sources: [
          {
            label: "Pro Git · Ghi lại thay đổi",
            href: "https://git-scm.com/book/en/v2/Git-Basics-Recording-Changes-to-the-Repository",
          },
          {
            label: "Git 2.53.0 · Hai cột của git status --short",
            href: "https://git-scm.com/docs/git-status/2.53.0",
          },
        ],
        quiz: {
          question:
            "Bạn add README.md, sửa tiếp tệp đó rồi commit ngay. Commit chứa bản nào?",
          options: [
            "Bản lúc chạy git add",
            "Bản mới nhất đang sửa",
            "Cả hai bản",
          ],
          correct: 0,
          explanation:
            "Commit lấy nội dung từ index. Bản sửa sau git add vẫn chỉ nằm trong thư mục làm việc.",
        },
      },
    }),
    defineLab<GitRepository>({
      ...base,
      id: "git-branches",
      title: "Nhánh và hợp nhất",
      description:
        "Theo dõi mỗi nhánh trỏ đến commit nào và xử lý hai thay đổi đụng nhau.",
      examples: [
        "git branch topic",
        "git switch topic",
        'edit README.md "Bản topic"',
        "git add README.md",
        'git commit -m "Sửa trên topic"',
        "git switch main",
        'edit README.md "Bản main"',
        "git add README.md",
        'git commit -m "Sửa trên main"',
        "git merge topic",
        "git status",
        'edit README.md "Bản đã gộp"',
        "git add README.md",
        'git commit -m "Gộp topic"',
        "git log --oneline",
      ],
      story: branchesStory,
      execute: execute("branching"),
      summarize: (state) =>
        `HEAD ở ${state.currentBranch}, commit ${headCommit(state).id}`,
      StateView: GitBranchStateView,
      lesson: {
        problem:
          "Hai người sửa cùng một dòng trên hai nhánh. Khi hợp nhất, Git báo xung đột và bạn không chắc commit nào đã đổi.",
        observe:
          "Cây commit tách thành hai hàng khi hai nhánh cùng có commit riêng, rồi nhập lại ở commit có hai cha.",
        steps: [
          "Chạy git branch topic. Hai nhánh cùng trỏ đến c01. Bản làm việc chưa đổi vì HEAD vẫn chọn main.",
          'Chạy git switch topic, edit README.md "Bản topic", git add README.md và git commit -m "Sửa trên topic".',
          'Chạy git switch main, edit README.md "Bản main", git add README.md và git commit -m "Sửa trên main".',
          "Chạy git merge topic. HEAD giữ nguyên và bảng đánh dấu tệp chưa hợp nhất. git status --short hiển thị UU khi hai nhánh cùng sửa tệp theo cách khác nhau.",
          'Dùng edit README.md "Bản kết hợp" để thay đoạn có dấu xung đột. Chạy git add README.md và git commit -m "Hợp nhất topic". So sánh hai cha của commit và lùi một bước để xem HEAD cũ.',
        ],
        explanation:
          "Khi fast-forward, main tiến đến commit của topic, còn index và thư mục làm việc nhận bản chụp từ commit đó. Không có commit hợp nhất mới. Khi hai nhánh đã rẽ, Git so sánh thay đổi với tổ tiên chung.",
        limits: [
          ...limits,
          "Bài yêu cầu thư mục làm việc và index sạch trước khi chuyển nhánh hoặc hợp nhất. Git thật cho phép một số trường hợp chưa sạch.",
        ],
        sources: [
          {
            label: "Pro Git · Nhánh và HEAD",
            href: "https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell",
          },
          {
            label: "Git 2.53.0 · Fast-forward và xử lý xung đột khi merge",
            href: "https://git-scm.com/docs/git-merge/2.53.0",
          },
        ],
        quiz: {
          question:
            "main chưa có commit mới kể từ khi tạo topic. git merge topic làm gì?",
          options: [
            "Tạo commit có hai cha",
            "Báo xung đột",
            "Chỉ dời main tới commit của topic",
          ],
          correct: 2,
          explanation:
            "Đây là fast-forward. main là tổ tiên của topic nên chỉ cần dời con trỏ.",
        },
      },
    }),
  ],
});
