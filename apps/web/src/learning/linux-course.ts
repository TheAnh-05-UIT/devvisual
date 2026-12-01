import type {
  CourseModule,
  GuidedLesson,
  TheoryLesson,
} from "./course-lessons";

const pathResolution = {
  label: "Linux · Phân giải đường dẫn",
  href: "https://man7.org/linux/man-pages/man7/path_resolution.7.html",
} as const;

const changeDirectory = {
  label: "Linux · Đổi thư mục làm việc",
  href: "https://man7.org/linux/man-pages/man2/chdir.2.html",
} as const;

const removeDirectory = {
  label: "GNU Coreutils · Xóa thư mục rỗng với rmdir",
  href: "https://man7.org/linux/man-pages/man1/rmdir.1.html",
} as const;

const changeMode = {
  label: "GNU Coreutils · Các bit quyền và chmod",
  href: "https://man7.org/linux/man-pages/man1/chmod.1.html",
} as const;

const signalActions = {
  label: "Linux · Tín hiệu và hành động mặc định",
  href: "https://man7.org/linux/man-pages/man7/signal.7.html",
} as const;

const sendSignal = {
  label: "Linux · Điều kiện gửi tín hiệu với kill",
  href: "https://man7.org/linux/man-pages/man2/kill.2.html",
} as const;

const pathBasics = {
  kind: "theory",
  slug: "linux-path-basics",
  title: "Từ gốc đến thư mục hiện tại",
  objective:
    "Xác định điểm bắt đầu của một đường dẫn tuyệt đối hoặc tương đối.",
  prerequisites: "Biết tệp và thư mục có tên trong một cây thư mục.",
  sections: [
    {
      title: "Hai điểm bắt đầu",
      text: "Đường dẫn bắt đầu bằng / được tra từ thư mục gốc của tiến trình. Đường dẫn tương đối như projects bắt đầu từ thư mục làm việc hiện tại. pwd cho biết vị trí hiện tại, còn cd đổi vị trí khi đích là một thư mục có thể vào.",
    },
    {
      title: "Theo từng thành phần của đường dẫn",
      text: "Trong cây mẫu, nếu pwd in /home/learner thì projects và /home/learner/projects cùng chỉ một nơi. Sau khi vào projects, .. chỉ thư mục cha /home/learner. Nếu dùng cd README.txt, tên có tồn tại nhưng trỏ tới tệp thường nên thư mục hiện tại giữ nguyên. Lỗi này khác với việc không tìm thấy tên hoặc không có quyền đi qua thư mục.",
    },
  ],
  check: {
    prompt:
      "Bạn đang ở /home/learner/projects. Vì sao cd /home/learner vẫn chỉ đúng đích?",
    explanation:
      "Dấu / đầu tiên bắt đầu tra từ gốc. Thư mục hiện tại chỉ làm điểm xuất phát khi đường dẫn là tương đối.",
  },
  sources: [pathResolution, changeDirectory],
} satisfies TheoryLesson;

const findYourPath = {
  kind: "guided",
  domain: "linux",
  labId: "linux-paths",
  slug: "find-your-path",
  title: "Tìm đường trong cây thư mục",
  objective:
    "Quan sát lỗi khi chọn một tệp làm thư mục, sau đó vào projects và quay về thư mục cha.",
  prerequisites: "Phân biệt đường dẫn tuyệt đối và tương đối.",
  context:
    "Phiên bắt đầu tại /home/learner với README.txt và thư mục projects. Cây tệp mẫu nằm trong bộ nhớ trình duyệt. Bài này dùng đường dẫn thường, không mô phỏng liên kết tượng trưng hay quyền truy cập thư mục.",
  check: {
    prompt: "Sau khi cd README.txt báo lỗi, vì sao pwd vẫn cho cùng kết quả?",
    explanation:
      "README.txt là tệp thường. cd chỉ đổi thư mục làm việc khi đích hợp lệ, nên lỗi giữ nguyên vị trí.",
  },
  sources: [pathResolution, changeDirectory],
  steps: [
    {
      check: "home-reported",
      title: "Xác định vị trí",
      command: "pwd",
      instruction: "Đối chiếu kết quả với mục Thư mục hiện tại.",
      hint: "Bước này cần kết quả /home/learner. Nếu đã đi nơi khác, dùng cd /home/learner rồi chạy lại pwd.",
    },
    {
      check: "file-is-not-directory",
      title: "Thử vào một tệp thường",
      command: "cd README.txt",
      instruction:
        "Quan sát lỗi và kiểm tra xem thư mục hiện tại có đổi hay không.",
      hint: "Thử tại /home/learner. README.txt phải có trong cây và là một tệp, nên lỗi cần quan sát là đích không phải thư mục.",
    },
    {
      check: "enter-projects",
      title: "Vào thư mục projects",
      command: "cd /home/learner/projects",
      instruction: "Quan sát vị trí mới trong mục Thư mục hiện tại.",
      hint: "Dấu / đầu tiên cho phép tìm projects từ gốc, dù bạn đang ở đâu.",
    },
    {
      check: "parent-returned",
      title: "Quay về thư mục cha",
      command: "cd ..",
      instruction: "Từ projects, đi lên một cấp và kiểm tra vị trí trở về.",
      hint: "Nếu đã rời projects, hãy vào lại /home/learner/projects trước khi dùng cd ..",
    },
  ],
} satisfies GuidedLesson;

const fileBasics = {
  kind: "theory",
  slug: "linux-file-basics",
  title: "Tệp và thư mục trong Linux",
  objective:
    "Chọn lệnh phù hợp để sao chép một tệp và xóa thư mục sau khi dọn nội dung.",
  prerequisites: "Biết cách đọc đường dẫn tương đối từ thư mục hiện tại.",
  sections: [
    {
      title: "Tệp chứa dữ liệu, thư mục chứa mục có tên",
      text: "Tệp thường có thể chứa văn bản như README.txt. Thư mục là một loại mục trong cây, chứa các tên dẫn tới tệp hoặc thư mục khác. Trong cây mẫu, mkdir -p work/day tạo cả thư mục cha work nếu thiếu. Sau đó cp README.txt work/day/note.txt tạo bản sao với tên note.txt, còn bản gốc vẫn ở chỗ cũ.",
    },
    {
      title: "Dọn từ bên trong ra ngoài",
      text: "rmdir work/day chỉ xóa day nếu thư mục rỗng. Khi còn note.txt, lệnh báo lỗi và giữ lại cả hai mục. Có thể xóa đúng bản sao bằng rm work/day/note.txt, rồi dùng lại rmdir work/day. Bài mô phỏng giới hạn thao tác ở từng tệp hoặc thư mục, không có xóa đệ quy.",
    },
  ],
  check: {
    prompt: "Vì sao rmdir work/day thất bại ngay sau khi sao chép note.txt?",
    explanation:
      "Thư mục còn một mục con. Sau khi xóa bản sao, day mới rỗng và có thể xóa bằng rmdir. work vẫn tồn tại.",
  },
  sources: [
    {
      label: "GNU Coreutils · Tạo thư mục với mkdir",
      href: "https://man7.org/linux/man-pages/man1/mkdir.1.html",
    },
    {
      label: "GNU Coreutils · Sao chép với cp",
      href: "https://man7.org/linux/man-pages/man1/cp.1.html",
    },
    removeDirectory,
  ],
} satisfies TheoryLesson;

const copyAndCleanUp = {
  kind: "guided",
  domain: "linux",
  labId: "linux-files",
  slug: "copy-and-clean-up",
  title: "Sao chép tệp và dọn thư mục",
  objective:
    "Xóa một thư mục rỗng sau khi quan sát lỗi và dọn bản sao bên trong.",
  prerequisites: "Đọc được đường dẫn tương đối và phân biệt tệp với thư mục.",
  context:
    "Phiên này mở một cây mẫu mới tại /home/learner. README.txt có sẵn, còn work và day chưa tồn tại. Lệnh chỉ sửa cây tệp mô phỏng trong phiên này.",
  check: {
    prompt: "Khi hoàn thành, README.txt và work có còn trong cây không?",
    explanation:
      "Có. rm xóa work/day/note.txt, còn rmdir chỉ xóa day. Hai lệnh đều dùng đích cụ thể và không đụng tới bản gốc.",
  },
  sources: [
    removeDirectory,
    {
      label: "GNU Coreutils · Xóa mục có tên với rm",
      href: "https://man7.org/linux/man-pages/man1/rm.1.html",
    },
  ],
  steps: [
    {
      check: "directory-created",
      title: "Tạo đường dẫn cho bản sao",
      command: "mkdir -p work/day",
      instruction: "Quan sát work và day xuất hiện trong cây.",
      hint: "Chạy tại /home/learner. -p tạo thư mục cha nếu thiếu. Nếu đã tạo trước và bỏ qua bước quan sát, dùng Đặt lại phiên để bắt đầu lại.",
    },
    {
      check: "file-copied",
      title: "Sao chép README.txt",
      command: "cp README.txt work/day/note.txt",
      instruction:
        "Tìm note.txt dưới day và kiểm tra bản gốc vẫn có trong cây.",
      hint: "Đối số đầu chỉ tệp nguồn. Đối số thứ hai là đường dẫn và tên của bản sao.",
    },
    {
      check: "nonempty-directory-refused",
      title: "Thử xóa thư mục còn tệp",
      command: "rmdir work/day",
      instruction: "Đọc lỗi từ chối và xác nhận note.txt vẫn nằm trong day.",
      hint: "Nếu đã xóa day, tạo lại bằng mkdir -p work/day. Sao chép README.txt vào đúng đường dẫn và thử rmdir khi day còn tệp.",
    },
    {
      check: "copied-file-removed",
      title: "Dọn bản sao",
      command: "rm work/day/note.txt",
      instruction: "Kiểm tra note.txt biến mất, còn day vẫn xuất hiện.",
      hint: "Dùng đúng đường dẫn của bản sao để giữ lại README.txt.",
    },
    {
      check: "empty-directory-removed",
      title: "Xóa thư mục đã rỗng",
      command: "rmdir work/day",
      instruction: "Kiểm tra day đã biến mất và work vẫn còn.",
      hint: "Nếu day vẫn chứa tệp, xem cây và dọn đúng mục đã tạo. Dùng Đặt lại phiên nếu đã xóa mất README.txt gốc.",
    },
  ],
} satisfies GuidedLesson;

const permissionBasics = {
  kind: "theory",
  slug: "linux-permission-basics",
  title: "Linux chọn quyền đọc như thế nào?",
  objective:
    "Chọn đúng lớp quyền rồi xác định một tài khoản có đọc được tệp hay không.",
  prerequisites: "Biết một tệp có tên và được tìm qua đường dẫn.",
  sections: [
    {
      title: "Chọn một lớp quyền",
      text: "Với quyền mode thông thường, Linux kiểm tra lớp chủ sở hữu nếu danh tính truy cập trùng với chủ tệp. Nếu không trùng, Linux kiểm tra lớp nhóm khi tài khoản thuộc nhóm của tệp, hoặc lớp người khác nếu không thuộc nhóm. Sau khi chọn lớp, thiếu quyền đọc trong lớp đó sẽ không chuyển sang thử lớp tiếp theo.",
    },
    {
      title: "Đọc một mode bằng ba chữ số",
      text: "Ba chữ số bát phân cuối lần lượt dành cho chủ sở hữu, nhóm và người khác. Mỗi chữ số cộng 4 cho quyền đọc, 2 cho quyền ghi và 1 cho quyền thực thi tệp thường. Chẳng hạn, learner sở hữu private.txt. Ở mode 044, lớp chủ sở hữu là 0 nên learner không đọc được dù hai lớp còn lại có quyền đọc. Ở mode 600, lớp chủ sở hữu có quyền đọc và ghi.",
    },
  ],
  check: {
    prompt: "Ở mode 044, learner có đọc được private.txt do mình sở hữu không?",
    explanation:
      "Không. Chữ số đầu dành cho chủ sở hữu và bằng 0. Quyền 4 ở hai chữ số còn lại không áp dụng trong lần kiểm tra này.",
  },
  sources: [pathResolution, changeMode],
} satisfies TheoryLesson;

const recoverFileAccess = {
  kind: "guided",
  domain: "linux",
  labId: "linux-permissions",
  slug: "recover-file-access",
  title: "Khôi phục quyền đọc tệp",
  objective:
    "Quan sát một lần bị từ chối rồi khôi phục khả năng đọc tệp của chủ sở hữu.",
  prerequisites: "Biết thứ tự chọn lớp quyền và ý nghĩa của các mode 044, 600.",
  context:
    "Phiên có năm tệp mẫu và một tài khoản cố định là learner. Tệp private.txt thuộc learner và bắt đầu ở mode 600. Mô hình cho phép đổi mode ba chữ số của tệp thuộc learner, với đường dẫn cha truy cập được. Danh sách kiểm soát truy cập (ACL) và đặc quyền quản trị nằm ngoài bài này.",
  check: {
    prompt:
      "Vì sao learner có thể khôi phục quyền trên tệp đang không đọc được?",
    explanation:
      "Trong mô hình, quyền đổi mode dựa vào việc learner sở hữu tệp. Quyền đọc nội dung được kiểm tra riêng.",
  },
  sources: [pathResolution, changeMode],
  steps: [
    {
      check: "owner-read-cleared",
      title: "Bỏ quyền đọc của chủ tệp",
      command: "chmod 044 private.txt",
      instruction: "Tìm mode 044 trên hàng private.txt.",
      hint: "Chữ số đầu bằng 0. Nếu đã đổi mode trước khi tới bước này, trả về 600 hoặc dùng Đặt lại phiên rồi thử lại.",
    },
    {
      check: "owner-read-denied",
      title: "Kiểm tra quyền đọc ở mode 044",
      command: "cat private.txt",
      instruction: "Quan sát thông báo từ chối của chính tệp private.txt.",
      hint: "Nếu cat đọc được nội dung, kiểm tra mode của private.txt và đưa nó về 044 trước khi thử lại.",
    },
    {
      check: "owner-read-restored",
      title: "Trả lại quyền cho chủ sở hữu",
      command: "chmod 600 private.txt",
      instruction: "Xác nhận mode 600 xuất hiện trên cùng hàng.",
      hint: "Chữ số 6 là 4 + 2, tức quyền đọc và ghi cho lớp chủ sở hữu.",
    },
    {
      check: "owner-read-confirmed",
      title: "Kiểm chứng quyền đọc",
      command: "cat private.txt",
      instruction: "Xác nhận phiên lệnh hiển thị nội dung “Tệp của người học.”",
      hint: "So sánh kết quả này với lần bị từ chối ở mode 044. Chỉ mode thay đổi, chủ sở hữu vẫn là learner.",
    },
  ],
} satisfies GuidedLesson;

const processBasics = {
  kind: "theory",
  slug: "linux-process-basics",
  title: "Tiến trình và tín hiệu Linux",
  objective:
    "Phân biệt việc tạm dừng, tiếp tục và kết thúc một tiến trình theo PID.",
  prerequisites: "Biết chương trình có thể chạy dưới quyền một tài khoản.",
  sections: [
    {
      title: "PID xác định đích, quyền quyết định có gửi được",
      text: "Tiến trình là một chương trình đang thực thi. PID là mã định danh của tiến trình. ps -e lập danh sách các tiến trình nhìn thấy được. kill gửi một tín hiệu tới PID được chỉ định trong ví dụ của bài. Trên Linux, quyền gửi tùy thuộc vào thông tin định danh, đặc quyền và một số quy tắc riêng của từng tín hiệu.",
    },
    {
      title: "Theo dõi một tín hiệu đang chờ",
      text: "SIGSTOP tạm dừng tiến trình và SIGCONT cho phép tiến trình đã dừng tiếp tục. Hành động mặc định của SIGTERM là kết thúc, nhưng chương trình thực có thể cài bộ xử lý tín hiệu. Trong bài mẫu, lesson-worker dừng ở trạng thái T. TERM gửi khi worker đang dừng được đánh dấu chờ. Khi CONT tới, mô hình ghi hai sự kiện theo thứ tự tiếp tục rồi kết thúc.",
    },
  ],
  check: {
    prompt: "Vì sao PID 101 còn trong bảng sau STOP nhưng biến mất sau CONT?",
    explanation:
      "STOP chỉ tạm dừng worker. Trong ví dụ, TERM đã chờ trước CONT. Khi mô hình cho worker tiếp tục, TERM đang chờ khiến worker kết thúc.",
  },
  sources: [
    {
      label: "procps-ng · Liệt kê tiến trình với ps",
      href: "https://man7.org/linux/man-pages/man1/ps.1.html",
    },
    sendSignal,
    signalActions,
  ],
} satisfies TheoryLesson;

const stopAndResumeWorker = {
  kind: "guided",
  domain: "linux",
  labId: "linux-processes",
  slug: "stop-and-resume-worker",
  title: "Theo dõi tiến trình nhận tín hiệu",
  objective:
    "Quan sát lỗi quyền và lần theo thứ tự dừng, TERM chờ, tiếp tục rồi kết thúc của PID 101.",
  prerequisites: "Biết cách dùng PID để nhận diện tiến trình trong bảng.",
  context:
    "Phiên có ba PID mẫu. PID 1 thuộc root, còn lesson-worker mang PID 101 thuộc learner. PID 1 thật có quy tắc riêng về tín hiệu. Mô hình chỉ kiểm tra quyền của learner, dùng trạng thái và sự kiện cố định, không mô phỏng bộ xử lý tín hiệu, lịch CPU hay zombie. Các lệnh ở đây chỉ tác động lên bảng tiến trình ảo.",
  check: {
    prompt: "Nếu bỏ qua TERM, CONT sẽ làm gì với worker đã dừng?",
    explanation:
      "CONT tiếp tục worker. Mô hình chỉ tiếp tục rồi kết thúc nếu TERM đang chờ, nên cần hai sự kiện trong trường hợp của bài.",
  },
  sources: [sendSignal, signalActions],
  steps: [
    {
      check: "processes-listed",
      title: "Tìm hai PID trong danh sách",
      command: "ps -e",
      instruction: "Tìm session-init và lesson-worker cùng PID của chúng.",
      hint: "Các PID mẫu cần quan sát là 1 và 101. Nếu worker đã kết thúc, dùng Đặt lại phiên để khôi phục bảng ban đầu.",
    },
    {
      check: "privileged-signal-refused",
      title: "Quan sát một lần bị từ chối",
      command: "kill -STOP 1",
      instruction:
        "Thử trên PID 1 của mô hình. Đọc lỗi quyền và kiểm tra mục này vẫn có trong bảng.",
      hint: "Mô hình từ chối vì session-init thuộc root. Đó là lỗi quyền, khác với lỗi không tìm thấy PID.",
    },
    {
      check: "worker-stopped",
      title: "Tạm dừng worker của learner",
      command: "kill -STOP 101",
      instruction:
        "Kiểm tra PID 101 chuyển sang trạng thái T và vẫn có trong bảng.",
      hint: "STOP giữ lại tiến trình. Nếu đã gửi tín hiệu sai thứ tự và không còn quan sát được bước dừng, dùng Đặt lại phiên.",
    },
    {
      check: "termination-pending",
      title: "Quan sát TERM đang chờ",
      command: "kill -TERM 101",
      instruction:
        "Gửi TERM khi worker đang dừng. Tìm dấu hiệu TERM đang chờ trên hàng PID 101.",
      hint: "Kiểm tra worker đã dừng. Trong bài này, kill 101 cũng gửi TERM mặc định. Nếu worker đã kết thúc, dùng Đặt lại phiên.",
    },
    {
      check: "worker-continued-and-exited",
      title: "Tiếp tục rồi quan sát kết thúc",
      command: "kill -CONT 101",
      instruction:
        "Kiểm tra PID 101 biến mất khỏi bảng. Xem lại dòng sự kiện để đối chiếu thứ tự tiếp tục rồi kết thúc.",
      hint: "Bước này cần TERM đang chờ trên worker đã dừng. Điều khiển phát lại chỉ xem các trạng thái cũ và không gửi tín hiệu.",
    },
  ],
} satisfies GuidedLesson;

export const linuxModules: readonly CourseModule[] = [
  { title: "Vị trí trong cây thư mục", lessons: [pathBasics, findYourPath] },
  { title: "Tệp và thư mục", lessons: [fileBasics, copyAndCleanUp] },
  {
    title: "Quyền truy cập tệp",
    lessons: [permissionBasics, recoverFileAccess],
  },
  {
    title: "Trạng thái tiến trình",
    lessons: [processBasics, stopAndResumeWorker],
  },
];
