import type { Story } from "../../visualization/story";
import { fitsCabinet } from "./cabinet-layout";
import { FilesPicture } from "./files-picture";
import type { FilesystemState } from "./linux-filesystem/filesystem";
import type { LinuxSystem } from "./linux-system/linux-system";
import { PathsPicture } from "./paths-picture";
import { PermissionsPicture } from "./permissions-picture";
import { ProcessesPicture } from "./processes-picture";
import { fitsTree } from "./tree-size";

const READ = "cat README.txt";
const FROM_ROOT = "cat /home/learner/README.txt";

export const pathsStory: Story<FilesystemState> = {
  question: "Cùng một lệnh, sao máy tôi báo không thấy file?",
  teaser: "Cùng một cái tên, mỗi chỗ đứng chỉ tới một nơi khác.",
  hue: "lilac",
  size: { wide: [1092, 332], tall: [390, 452] },
  Picture: PathsPicture,
  fits: fitsTree,
  cover: { scene: 1, frame: -1, crop: [440, 0, 530, 332] },
  scenes: [
    {
      name: "Thấy file",
      setup: [],
      say: "Bạn đang đứng trong thư mục learner. README.txt ở ngay bên cạnh.",
      beats: [
        {
          button: "Đọc README.txt",
          run: [READ],
          steps: [{ say: "Máy tìm ngay tại chỗ bạn đứng, và thấy." }],
        },
      ],
      next: "Tiếp: đi chỗ khác",
    },
    {
      name: "Không thấy",
      say: "Giờ bạn bước vào thư mục projects.",
      beats: [
        {
          button: "Vào projects",
          run: ["cd projects"],
          steps: [{ say: "Chỗ đứng đổi. File vẫn nằm yên chỗ cũ." }],
        },
        {
          ask: "Vẫn lệnh cat README.txt. Chuyện gì xảy ra?",
          options: ["Đọc được", "Không thấy", "File chạy theo"],
          correct: 1,
          run: [READ],
          steps: [
            {
              say: "Máy tìm README.txt trong projects, mà ở đó không có. Tên này tính từ chỗ bạn đứng.",
            },
          ],
        },
      ],
      next: "Tiếp: chỉ cho đúng",
    },
    {
      name: "Chỉ đường",
      say: "Có hai cách chỉ đúng file mà không cần đổi chỗ.",
      beats: [
        {
          button: "Lùi ra một bước",
          run: ["cat ../README.txt"],
          steps: [{ say: "Hai dấu chấm nghĩa là thư mục bên ngoài." }],
        },
        {
          button: "Đi từ gốc",
          run: [FROM_ROOT],
          steps: [
            {
              say: "Bắt đầu bằng dấu / là đi từ gốc. Đứng ở đâu cũng tới đúng file.",
            },
          ],
        },
      ],
      next: "Tiếp: sang máy của Lan",
    },
    {
      name: "Máy khác",
      say: "Trên máy của Lan, thư mục learner lại tên là lan.",
      beats: [
        {
          button: "Đổi tên thành lan",
          run: ["mv /home/learner /home/lan"],
          steps: [{ say: "Mọi thứ bên trong giữ nguyên, chỉ khác cái tên." }],
        },
        {
          ask: "Đường đi từ gốc lúc nãy còn dùng được không?",
          options: ["Còn", "Không"],
          correct: 1,
          run: [FROM_ROOT],
          steps: [{ say: "Đường gãy giữa chừng, vì không còn tên learner." }],
        },
        {
          button: "Thử đường lùi một bước",
          run: ["cat ../README.txt"],
          steps: [
            {
              say: "Vẫn tới. Đi từ gốc thì chắc chỗ đứng, đi từ chỗ đứng thì dễ mang sang máy khác.",
            },
          ],
        },
      ],
    },
  ],
};

const MAKE = "mkdir -p work/day";
const COPY = "cp README.txt work/day/note.txt";
const REMOVE = "rmdir work/day";

export const filesStory: Story<FilesystemState> = {
  question: "Vì sao không xóa được thư mục?",
  teaser: "Ngăn tủ còn đồ bên trong, và máy không muốn làm mất.",
  hue: "lilac",
  size: { wide: [1092, 332], tall: [390, 460] },
  Picture: FilesPicture,
  fits: fitsCabinet,
  cover: { scene: 1, frame: -1, crop: [560, 10, 512, 320] },
  scenes: [
    {
      name: "Cất đồ",
      setup: [],
      say: "Đây là tủ của bạn. Bạn cần thêm chỗ để cất một bản ghi chú.",
      beats: [
        {
          button: "Làm ngăn mới",
          run: [MAKE],
          steps: [{ say: "Ngăn work hiện ra, bên trong có ngăn day." }],
        },
        {
          button: "Chép ghi chú vào",
          run: [COPY],
          steps: [
            { say: "Một bản sao nằm trong ngăn day. Bản gốc còn nguyên." },
          ],
        },
      ],
      next: "Tiếp: dọn đi",
    },
    {
      name: "Không xóa được",
      say: "Xong việc, bạn muốn bỏ ngăn day.",
      beats: [
        {
          ask: "Chạy rmdir khi trong ngăn còn đồ. Chuyện gì xảy ra?",
          options: ["Mất cả ngăn", "Bị từ chối", "Đồ rơi ra ngoài"],
          correct: 1,
          run: [REMOVE],
          steps: [
            {
              say: "Bị từ chối, và chưa có gì mất. rmdir chỉ bỏ ngăn trống.",
            },
          ],
        },
      ],
      next: "Tiếp: làm sao bỏ?",
    },
    {
      name: "Cách sửa",
      say: "Lấy đồ ra trước, rồi mới bỏ ngăn.",
      beats: [
        {
          button: "Xóa ghi chú",
          run: ["rm work/day/note.txt"],
          steps: [{ say: "Ngăn day trống." }],
        },
        {
          button: "Bỏ ngăn day",
          run: [REMOVE],
          steps: [{ say: "Lần này được. Ngăn work vẫn ở lại." }],
        },
      ],
      next: "Tiếp: nếu lỡ tay?",
    },
    {
      name: "Lỡ tay",
      setup: [MAKE, COPY],
      say: "Bỏ ngăn thì có rào chắn. Xóa file thì không.",
      beats: [
        {
          button: "Lỡ xóa README.txt",
          run: ["rm README.txt"],
          steps: [{ say: "Mất hẳn. rm không hỏi lại và không có thùng rác." }],
        },
        {
          button: "Lấy lại từ bản sao",
          run: ["cp work/day/note.txt README.txt"],
          steps: [
            {
              say: "May là còn một bản trong ngăn day. Không có nó thì đành chịu.",
            },
          ],
        },
      ],
    },
  ],
};

export const permissionsStory: Story<LinuxSystem> = {
  question: "Chủ file mà không đọc được file của mình?",
  teaser: "Cửa có ba ổ khóa, nhưng máy chỉ thử đúng một ổ.",
  hue: "lilac",
  size: { wide: [1092, 332], tall: [390, 460] },
  Picture: PermissionsPicture,
  cover: { scene: 1, frame: -1, crop: [300, 0, 470, 280] },
  scenes: [
    {
      name: "Đọc được",
      setup: [],
      say: "private.txt là file của bạn. Trước file là cánh cửa có ba ổ khóa.",
      beats: [
        {
          button: "Đọc file",
          run: ["cat private.txt"],
          steps: [
            { say: "Bạn là chủ, nên máy thử ổ Chủ. Ổ mở, bạn đọc được." },
          ],
        },
      ],
      next: "Tiếp: đổi khóa",
    },
    {
      name: "Bị từ chối",
      say: "Giờ khóa ổ Chủ, mở hai ổ còn lại.",
      beats: [
        {
          button: "Đổi khóa",
          run: ["chmod 044 private.txt"],
          steps: [{ say: "Ba chữ số 044 là ba ổ: Chủ, Nhóm, Người khác." }],
        },
        {
          ask: "Bạn là chủ, cũng ở trong nhóm. Đọc được không?",
          options: ["Được, nhờ ổ Nhóm", "Được, vì là chủ", "Không"],
          correct: 2,
          run: ["cat private.txt"],
          steps: [
            {
              say: "Máy thấy bạn là chủ nên chỉ thử ổ Chủ, rồi dừng. Hai ổ kia mở cũng vô ích.",
            },
          ],
        },
      ],
      next: "Tiếp: sửa thế nào?",
    },
    {
      name: "Cách sửa",
      say: "Chủ luôn được đổi khóa, kể cả khi đang không đọc được.",
      beats: [
        {
          button: "Mở ổ Chủ",
          run: ["chmod 600 private.txt"],
          steps: [{ say: "Ổ Chủ mở. Hai ổ kia khóa lại." }],
        },
        {
          button: "Đọc file",
          run: ["cat private.txt"],
          steps: [
            { say: "Đọc được. Cái giá là cả nhóm không ai đọc được nữa." },
          ],
        },
        {
          button: "Cho nhóm đọc",
          run: ["chmod 640 private.txt"],
          steps: [
            { say: "Số 640: chủ và nhóm đọc được, người ngoài thì không." },
          ],
        },
      ],
      next: "Tiếp: file của người khác",
    },
    {
      name: "File người khác",
      say: "shared.txt là của mentor, chung nhóm với bạn.",
      beats: [
        {
          button: "Đọc shared.txt",
          run: ["cat shared.txt"],
          steps: [
            {
              say: "Bạn không phải chủ nhưng cùng nhóm. Lần này máy thử ổ Nhóm.",
            },
          ],
        },
        {
          button: "Thử đổi khóa",
          run: ["chmod 600 shared.txt"],
          steps: [
            { say: "Không được. Chỉ chủ file hoặc root mới đổi được khóa." },
          ],
        },
      ],
    },
  ],
};

export const processesStory: Story<LinuxSystem> = {
  question: "Gửi lệnh tắt mà nó không chịu tắt?",
  teaser: "Thư TERM đã tới hộp thư, nhưng người nhận đang đứng hình.",
  hue: "lilac",
  size: { wide: [1092, 332], tall: [390, 440] },
  Picture: ProcessesPicture,
  cover: { scene: 1, frame: -1, crop: [540, 2, 528, 330] },
  scenes: [
    {
      name: "Tắt được",
      setup: [],
      say: "Máy đang chạy ba chương trình. Mỗi cái có một hộp thư.",
      beats: [
        {
          button: "Bảo lesson-timer tắt",
          run: ["kill -TERM 102"],
          steps: [
            {
              say: "Lệnh kill gửi một lá thư TERM: hãy tự tắt. Chương trình đọc rồi tắt.",
            },
          ],
        },
      ],
      next: "Tiếp: khi nó đứng hình",
    },
    {
      name: "Không chịu tắt",
      setup: [],
      say: "Lần này lesson-worker bị tạm dừng trước.",
      beats: [
        {
          button: "Tạm dừng nó",
          run: ["kill -STOP 101"],
          steps: [{ say: "Nó đứng yên giữa chừng, chưa tắt và không làm gì." }],
        },
        {
          ask: "Giờ gửi thư TERM thì sao?",
          options: ["Tắt ngay", "Thư nằm chờ", "Báo lỗi"],
          correct: 1,
          run: ["kill -TERM 101"],
          steps: [
            {
              say: "Thư tới nơi, nhưng không ai mở. Lệnh kill cũng không báo lỗi gì.",
            },
          ],
        },
      ],
      next: "Tiếp: đánh thức nó",
    },
    {
      name: "Cách sửa",
      say: "Muốn nó đọc thư thì phải cho nó chạy tiếp.",
      beats: [
        {
          button: "Cho chạy tiếp",
          run: ["kill -CONT 101"],
          steps: [
            {
              to: "linux.process.continued",
              say: "CONT cho nó chạy tiếp.",
            },
            { say: "Nó mở lá thư TERM đang chờ, rồi tắt." },
          ],
        },
      ],
      next: "Tiếp: cách mạnh tay",
    },
    {
      name: "Mạnh tay",
      setup: ["kill -STOP 101", "kill -TERM 101"],
      say: "Vẫn cảnh đó, nhưng bạn không muốn chờ.",
      beats: [
        {
          button: "Gửi KILL",
          run: ["kill -KILL 101"],
          steps: [
            {
              say: "Tắt ngay, không cần nó đọc thư. Cái giá: nó không kịp lưu việc dở.",
            },
          ],
        },
      ],
    },
  ],
};
