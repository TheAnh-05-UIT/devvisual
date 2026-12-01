import type {
  CourseModule,
  GuidedLesson,
  TheoryLesson,
} from "./course-lessons";

const recordingChanges = {
  label: "Pro Git · Ghi lại thay đổi",
  href: "https://git-scm.com/book/en/v2/Git-Basics-Recording-Changes-to-the-Repository",
} as const;

const shortStatus = {
  label: "Git 2.53.0 · Hai cột của git status --short",
  href: "https://git-scm.com/docs/git-status/2.53.0",
} as const;

const gitGlossary = {
  label: "Git 2.53.0 · Index, HEAD và mã đối tượng",
  href: "https://git-scm.com/docs/gitglossary/2.53.0",
} as const;

const branchPointers = {
  label: "Pro Git · Nhánh và HEAD",
  href: "https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell",
} as const;

const branchingAndMerging = {
  label: "Pro Git · Tạo nhánh và hợp nhất",
  href: "https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging",
} as const;

const switchBranches = {
  label: "Git · Điều kiện chuyển nhánh với git switch",
  href: "https://git-scm.com/docs/git-switch",
} as const;

const mergeConflicts = {
  label: "Git 2.53.0 · Fast-forward và xử lý xung đột khi merge",
  href: "https://git-scm.com/docs/git-merge/2.53.0",
} as const;

const threeStates = {
  kind: "theory",
  slug: "git-three-states",
  title: "Cây làm việc, index và commit",
  objective: "Dự đoán phiên bản của một tệp mà Git sẽ ghi vào commit.",
  prerequisites: "Biết mở, chỉnh sửa và lưu một tệp văn bản.",
  sections: [
    {
      title: "Ba phiên bản của cùng một tệp",
      text: "Cây làm việc chứa tệp bạn đang sửa. Index lưu ảnh chụp dự kiến cho commit tiếp theo, gồm đường dẫn, thông tin tệp và tham chiếu đến nội dung đã lưu trong kho đối tượng của Git. HEAD xác định commit hiện tại, nơi bạn có thể xem ảnh chụp đã ghi. Commit ghi cả ảnh chụp từ index, bao gồm các tệp được theo dõi mà bạn giữ nguyên.",
    },
    {
      title: "Sửa tệp sau khi đã đưa vào index",
      text: "Giả sử README.md trong HEAD ghi Bản đầu. Bạn sửa thành Bản đã chọn rồi chạy git add README.md. Nếu sau đó sửa thành Bản mới hơn, index vẫn giữ Bản đã chọn. Lệnh git commit -m dùng ảnh chụp trong index, nên Bản mới hơn tiếp tục nằm ở cây làm việc. Muốn ghi phiên bản mới hơn, hãy đưa nó vào index bằng git add trước khi commit.",
    },
    {
      title: "Đọc hai cột trạng thái",
      text: "Với tệp đã được theo dõi và không có xung đột, cột trái so index với HEAD, cột phải so cây làm việc với index. M là đã sửa, còn dấu cách là hai bản trùng nhau. Trong ví dụ trên, MM cho biết cả hai phép so sánh đều thấy khác biệt. Sau commit, cột trái trở về dấu cách và cột phải vẫn là M. Mã ?? dành cho tệp chưa được theo dõi.",
      code: "MM README.md",
    },
  ],
  check: {
    prompt:
      "Bạn đưa Bản đã chọn vào index rồi sửa README.md thành Bản mới hơn. Nếu commit ngay với một thông điệp, mỗi bản sẽ nằm ở đâu?",
    explanation:
      "Commit mới ghi Bản đã chọn từ index. Bản mới hơn vẫn ở cây làm việc vì lần sửa sau cùng chưa được đưa vào index.",
  },
  sources: [recordingChanges, shortStatus, gitGlossary],
} satisfies TheoryLesson;

const stageSnapshot = {
  kind: "guided",
  domain: "git",
  labId: "git-staging",
  slug: "stage-a-snapshot",
  title: "Commit đúng bản đã chọn",
  objective:
    "Commit một bản README.md và giữ lần sửa tiếp theo ở cây làm việc.",
  prerequisites:
    "Đọc bài Cây làm việc, index và commit, rồi xác định ý nghĩa hai cột trạng thái.",
  context:
    "README.md bắt đầu với dòng Bản đầu. Phiên mô phỏng dùng hai tệp mẫu và lệnh edit của DevVisual để thay toàn bộ nội dung bằng một dòng. Khi dùng Git trên máy, bạn sửa tệp bằng trình soạn thảo. Các mã như c01 là nhãn trong bài. Git dùng mã băm để định danh đối tượng commit.",
  check: {
    prompt:
      "Sau commit, vì sao README.md vẫn xuất hiện trong git status --short?",
    explanation:
      "HEAD và index cùng giữ Bản đã chọn. Cây làm việc còn Bản mới hơn, nên chữ M xuất hiện ở cột phải.",
  },
  sources: [recordingChanges, shortStatus],
  steps: [
    {
      check: "readme-edited",
      title: "Sửa README.md lần đầu",
      command: 'edit README.md "Bản đã chọn"',
      instruction:
        "Trong bảng Ba bản của tệp, tìm nội dung mới ở cột Đang sửa.",
      hint: "Giữ dấu ngoặc kép để edit nhận cả cụm từ làm một đối số.",
    },
    {
      check: "readme-staged",
      title: "Đưa bản đã chọn vào index",
      command: "git add README.md",
      instruction:
        "So sánh cột Index với cột Đang sửa. Hai cột cùng ghi Bản đã chọn.",
      hint: "Nếu nội dung Đang sửa sai, sửa lại thành Bản đã chọn rồi chạy git add README.md.",
    },
    {
      check: "readme-edited-again",
      title: "Sửa lần nữa sau khi đã dùng git add",
      command: 'edit README.md "Bản mới hơn"',
      instruction:
        "Kiểm tra cột Đang sửa đã đổi và cột Index vẫn ghi Bản đã chọn.",
      hint: "Nếu đã đưa nhầm Bản mới hơn vào index, sửa lại thành Bản đã chọn, chạy git add README.md rồi đặt Bản mới hơn trở lại cột Đang sửa.",
    },
    {
      check: "both-changes-reported",
      title: "Đọc cả hai cột trạng thái",
      command: "git status --short",
      instruction:
        "Tìm dòng MM README.md. Đối chiếu chữ M bên trái với Index và chữ M bên phải với Đang sửa.",
      hint: "Nếu chỉ có một chữ M, kiểm tra ba cột của README.md. Đặt lại phiên và làm theo thứ tự nếu đã commit hoặc thiếu phiên bản cần quan sát.",
    },
    {
      check: "staged-snapshot-committed",
      title: "Ghi ảnh chụp trong index",
      command: 'git commit -m "Lưu bản đã chọn"',
      instruction:
        "Kiểm tra cột HEAD ghi Bản đã chọn, còn cột Đang sửa giữ Bản mới hơn.",
      hint: "Trước khi commit, xem lại Index và Đang sửa. Nếu đã lỡ ghi sai phiên bản vào commit, dùng Đặt lại phiên để làm lại từ Bản đầu.",
    },
  ],
} satisfies GuidedLesson;

const branchesAndMerges = {
  kind: "theory",
  slug: "git-branches-and-merges",
  title: "Nhánh, HEAD và cách Git hợp nhất",
  objective:
    "Đọc vị trí của hai nhánh để dự đoán fast-forward, hợp nhất hoặc xung đột.",
  prerequisites: "Phân biệt nội dung ở cây làm việc, index và commit hiện tại.",
  sections: [
    {
      title: "Tạo nhánh và chọn nhánh",
      text: "Nhánh là tên trỏ tới commit ở đầu nhánh. Khi làm việc trên một nhánh, HEAD trỏ tới tên nhánh đó. Nếu đang ở main, git branch topic tạo thêm tên topic trỏ tới cùng commit và HEAD vẫn chọn main. git switch topic chuyển HEAD sang topic. Commit mới trên topic làm topic tiến lên, còn main vẫn ở commit cũ. Git còn có chế độ HEAD tách nhánh, trỏ thẳng tới một commit.",
    },
    {
      title: "Khi nào có fast-forward?",
      text: "Với cách merge mặc định giữa hai nhánh, nếu lần ngược từ đầu topic tới được đầu main, git merge topic trên main có thể đưa main thẳng tới commit của topic mà không tạo commit mới. Đó là fast-forward. Khi cả hai nhánh đã có commit riêng kể từ điểm chung, Git so thay đổi của hai phía với tổ tiên chung để hợp nhất.",
    },
    {
      title: "Đọc phần xung đột và chọn nội dung",
      text: "Khi cả hai nhánh sửa cùng một đoạn theo hai cách khác nhau và Git không thể tự hợp nhất, HEAD vẫn ở commit hiện tại. Git cập nhật cây làm việc và index với kết quả của các tệp hợp nhất được. Với tệp còn xung đột, Git lưu các bản liên quan ở những stage riêng trong index. Bảng mô phỏng tóm tắt bằng nhãn Chưa hợp nhất. Phần trên dấu ======= là bản của nhánh đang chọn, phần dưới là bản của topic. Đọc cả hai phía, chọn nội dung đúng cho README.md, bỏ các dấu, rồi đưa bản đã sửa vào index. Commit hợp nhất có cha thứ nhất là đầu main trước merge và cha thứ hai là đầu topic.",
      code: "<<<<<<< HEAD\nMain\n=======\nTopic\n>>>>>>> topic",
    },
    {
      title: "Điều kiện chuyển nhánh trong bài",
      text: "Bài mô phỏng giới hạn ở main, topic và hai tệp mẫu. Khi chuyển sang nhánh khác hoặc bắt đầu merge, bài yêu cầu cây làm việc và index sạch, kể cả tệp mẫu chưa được theo dõi. Git có thể giữ các thay đổi cục bộ tương thích khi chuyển nhánh. Bài tiếp theo bắt đầu từ phiên mới để bạn tạo hai nhánh phân kỳ và tự chọn cách giải quyết.",
    },
  ],
  check: {
    prompt:
      "Cả main và topic có commit riêng kể từ điểm chung. Khi merge trên main gặp xung đột, chỉ sửa README.md đã đủ để commit chưa?",
    explanation:
      "Sau khi chọn nội dung cho README.md, chạy git add README.md để cập nhật index và đánh dấu tệp đã giải quyết. Khi tất cả xung đột đã được xử lý, commit mới trên main ghi nhận đầu main trước merge làm cha thứ nhất và đầu topic làm cha thứ hai.",
  },
  sources: [
    branchPointers,
    branchingAndMerging,
    mergeConflicts,
    switchBranches,
  ],
} satisfies TheoryLesson;

const resolveConflict = {
  kind: "guided",
  domain: "git",
  labId: "git-branches",
  slug: "resolve-a-conflict",
  title: "Giải quyết xung đột trên README.md",
  objective:
    "Hợp nhất hai nhánh đã phân kỳ và kiểm tra thứ tự hai cha của commit.",
  prerequisites:
    "Biết dùng git add, git commit -m và phân biệt nhánh đang chọn với commit mà nhánh trỏ tới.",
  context:
    "Phiên mới bắt đầu trên main tại c01. Mỗi tệp mẫu có một dòng, nên hai nội dung khác nhau cùng thay thế Bản đầu sẽ gây xung đột README.md. Dùng edit của DevVisual để thay dòng, rồi git add để đánh dấu đã xử lý. Bài yêu cầu thay nội dung xung đột trước khi đưa vào index. Với Git, bạn cần tự kiểm tra đã bỏ hết dấu xung đột trước khi dùng git add.",
  check: {
    prompt:
      "Với các lệnh mẫu, vì sao bảng Cha của commit ghi c03, c02 cho c04?",
    explanation:
      "Khi merge từ main, HEAD trỏ qua main tới c03. Git mô phỏng ghi c03 làm cha thứ nhất và c02, đầu topic được hợp nhất vào main, làm cha thứ hai.",
  },
  sources: [branchingAndMerging, mergeConflicts, shortStatus],
  steps: [
    {
      check: "topic-created",
      title: "Tạo nhánh topic",
      command: "git branch topic",
      instruction:
        "Trong bảng Nhánh và HEAD, kiểm tra cả hai nhánh cùng trỏ tới c01 và main vẫn được chọn.",
      hint: "Nếu đã tạo topic trước bước này hoặc main đã có commit mới, dùng Đặt lại phiên để quay về điểm xuất phát.",
    },
    {
      check: "topic-selected",
      title: "Chọn topic để sửa tệp",
      command: "git switch topic",
      instruction: "Tìm Đang chọn ở hàng topic.",
      hint: "Nếu lệnh báo cây làm việc hoặc index chưa sạch, dùng git status --short để tìm tệp đã đổi. Dùng Đặt lại phiên nếu bạn đã sửa tệp trước khi chuyển nhánh.",
    },
    {
      check: "topic-committed",
      title: "Ghi thay đổi trên topic",
      command: "git commit -m Topic",
      instruction:
        "Trên topic, chạy edit README.md Topic rồi git add README.md trước khi commit. Kiểm tra topic đã tiến tới c02.",
      hint: "Nếu commit báo index chưa có thay đổi, xem cột Đang sửa đã ghi Topic chưa, rồi chạy git add README.md.",
    },
    {
      check: "main-selected",
      title: "Trở về main",
      command: "git switch main",
      instruction: "Kiểm tra main đang được chọn và README.md trở về Bản đầu.",
      hint: "Dùng git status --short nếu chuyển nhánh thất bại. Nếu có chỉnh sửa ngoài các bước, dùng Đặt lại phiên để làm lại với cây làm việc sạch.",
    },
    {
      check: "main-committed",
      title: "Ghi một thay đổi khác trên main",
      command: "git commit -m Main",
      instruction:
        "Trên main, chạy edit README.md Main rồi git add README.md trước khi commit. Kiểm tra hai nhánh trỏ tới hai commit khác nhau.",
      hint: "Dùng nội dung khác cả bản đầu và dòng Topic để tạo xung đột ở bước tiếp theo. Nếu đã hợp nhất topic trước bước này, đặt lại phiên để tạo lại hai nhánh.",
    },
    {
      check: "readme-conflict",
      title: "Hợp nhất topic vào main",
      command: "git merge topic",
      instruction:
        "Đọc thông báo xung đột và hàng README.md. Index báo Chưa hợp nhất, cột Đang sửa hiện hai bản, còn đầu main và topic giữ nguyên.",
      hint: "Dùng git status --short để thấy UU README.md, nghĩa là cả hai phía đã sửa tệp và xung đột chưa được xử lý. Nếu merge thành fast-forward hoặc tự hợp nhất, đặt lại phiên và tạo hai commit sửa README.md khác nhau.",
    },
    {
      check: "readme-resolved",
      title: "Chọn nội dung cho README.md",
      command: "edit README.md Combined",
      instruction:
        "Đọc bản Main ở trên ======= và bản Topic ở dưới. Quyết định cần giữ ý nào từ mỗi phía, rồi thay toàn bộ khối xung đột bằng một dòng đã duyệt. Combined là dòng minh họa.",
      hint: 'Có thể dùng edit README.md "Kết hợp thay đổi Main và Topic". Xem lại cột Đang sửa trước khi đưa nội dung vào index.',
    },
    {
      check: "resolution-staged",
      title: "Đưa bản đã xử lý vào index",
      command: "git add README.md",
      instruction:
        "Kiểm tra cột Index có nội dung đã chọn. Phiên vẫn báo đang hợp nhất cho tới khi commit.",
      hint: "Nếu git add báo còn dấu xung đột, dùng edit để thay cả khối bằng nội dung bạn muốn giữ rồi thử lại.",
    },
    {
      check: "merge-committed",
      title: "Hoàn tất commit hợp nhất",
      command: "git commit -m Merge",
      instruction:
        "Đọc hàng c04 trong bảng Cha của commit. Với chuỗi lệnh mẫu, thứ tự là c03 rồi c02. Kiểm tra main đã tiến tới c04, còn topic trỏ tới c02.",
      hint: "Nếu còn xung đột, dùng git status --short để xác định tệp cần sửa, kiểm tra nội dung, chạy git add cho tệp đó rồi commit lại.",
    },
  ],
} satisfies GuidedLesson;

export const gitCourseModules: readonly CourseModule[] = [
  {
    title: "Từ tệp đang sửa đến commit",
    lessons: [threeStates, stageSnapshot],
  },
  {
    title: "Từ hai nhánh đến một bản hợp nhất",
    lessons: [branchesAndMerges, resolveConflict],
  },
];
