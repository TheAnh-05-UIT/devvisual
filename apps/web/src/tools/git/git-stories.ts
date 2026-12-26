import type { Story } from "../../visualization/story";
import { BranchesPicture } from "./branches-picture";
import type { GitRepository } from "./git-repository";
import { StagingPicture } from "./staging-picture";

/** The picture has room for a short history with short messages. */
const fitsBranches = ({ commits }: GitRepository) =>
  commits.length <= 6 &&
  commits.every(({ message }) => [...message].length <= 40);

const write = (text: string) => `edit README.md "${text}"`;
const ADD = "git add README.md";
const save = (text: string) => `git commit -m "${text}"`;
const page = (hour: string) => write(`Mở cửa ${hour}`);
const short = (hour: string) => write(`Mở ${hour}`);

export const stagingStory: Story<GitRepository> = {
  question: "Sao commit thiếu phần vừa sửa?",
  teaser: "Commit lấy bản ở bàn chờ, không lấy tờ bạn đang sửa.",
  hue: "lime",
  size: { wide: [1092, 332], tall: [390, 432] },
  Picture: StagingPicture,
  cover: { scene: 1, frame: -1, crop: [400, 10, 520, 325] },
  real: Object.fromEntries(
    ["8h", "9h", "10h", "11h"].map((hour) => [page(hour), ""]),
  ),
  scenes: [
    {
      name: "Lưu một lần",
      setup: [page("8h"), ADD, save("Mở cửa 8h")],
      say: "Đây là tờ thông báo của quán. Giờ mở cửa sắp đổi.",
      beats: [
        {
          button: "Sửa thành 9h",
          run: [page("9h")],
          steps: [{ say: "Chỉ tờ trên bàn bạn đổi. Hai chỗ kia vẫn ghi 8h." }],
        },
        {
          button: "Đưa sang bàn chờ",
          run: [ADD],
          steps: [{ say: "Một bản sao được đặt lên bàn chờ." }],
        },
        {
          button: "Cất vào tủ",
          run: [save("Đổi sang 9h")],
          steps: [
            { say: "Bản ở bàn chờ vào tủ. Mỗi lần cất gọi là một commit." },
          ],
        },
      ],
      next: "Tiếp: sửa thêm lần nữa",
    },
    {
      name: "Thiếu bản mới",
      say: "Lần này bạn đổi ý giữa chừng.",
      beats: [
        {
          button: "Sửa 10h, đưa sang",
          run: [page("10h"), ADD],
          steps: [{ say: "Bàn chờ đã có bản 10h." }],
        },
        {
          button: "Đổi ý: 11h",
          run: [page("11h")],
          steps: [{ say: "Tờ của bạn là 11h. Bàn chờ vẫn giữ 10h." }],
        },
        {
          ask: "Cất ngay bây giờ thì tủ nhận giờ nào?",
          options: ["9h", "10h", "11h"],
          correct: 1,
          run: [save("Đổi giờ mở cửa")],
          steps: [
            {
              say: "Tủ nhận 10h, vì commit chỉ lấy đồ ở bàn chờ. Tờ 11h còn nằm trên bàn bạn.",
            },
          ],
        },
      ],
      next: "Tiếp: sửa thế nào?",
    },
    {
      name: "Cách sửa",
      say: "Bản 11h chưa mất. Nó chỉ chưa được đưa sang.",
      beats: [
        {
          button: "Đưa sang lần nữa",
          run: [ADD],
          steps: [{ say: "Bàn chờ đổi sang bản 11h." }],
        },
        {
          button: "Cất vào tủ",
          run: [save("Đổi sang 11h")],
          steps: [
            {
              say: "Ba chỗ giống nhau. Thêm một bước, đổi lại bạn chọn được thứ đem cất.",
            },
          ],
        },
      ],
    },
  ],
};

export const branchesStory: Story<GitRepository> = {
  question: "Hai người sửa cùng một dòng thì sao?",
  teaser: "Git không chọn thay. Nó đặt cả hai dòng lên bàn bạn.",
  hue: "lime",
  size: { wide: [1092, 332], tall: [390, 456] },
  Picture: BranchesPicture,
  fits: fitsBranches,
  cover: { scene: 1, frame: -1, crop: [440, 0, 530, 332] },
  real: Object.fromEntries(
    ["7h", "8h", "9h"]
      .map(short)
      .concat('edit notes.txt "Nghỉ T2"')
      .map((command) => [command, ""]),
  ),
  scenes: [
    {
      name: "Tách nhánh",
      setup: [],
      say: "Bạn và Lan cùng sửa một tờ giấy. Mỗi người cần một chỗ riêng.",
      beats: [
        {
          button: "Tách nhánh cho Lan",
          run: ["git branch topic", "git switch topic"],
          steps: [
            {
              say: "Nhánh topic chỉ là một nhãn gắn vào bản đang có. Không có gì bị chép.",
            },
          ],
        },
        {
          button: "Lan ghi 7h",
          run: [short("7h"), ADD, save("Mở cửa 7h")],
          steps: [
            { say: "Lan cất bản 7h. Nhãn topic đi theo, main đứng yên." },
          ],
        },
        {
          button: "Bạn ghi 9h trên main",
          run: ["git switch main", short("9h"), ADD, save("Mở cửa 9h")],
          steps: [
            {
              to: "git.branch.switched",
              say: "Về main, tờ trên bàn trở lại bản đầu.",
            },
            { say: "Bạn cất bản 9h. Hai nhánh rẽ ra từ cùng một bản." },
          ],
        },
      ],
      next: "Tiếp: gộp lại",
    },
    {
      name: "Đụng nhau",
      say: "Đến lúc gộp phần của Lan vào main.",
      beats: [
        {
          ask: "Lan ghi 7h, bạn ghi 9h. Git chọn dòng nào?",
          options: ["Dòng mới hơn", "Dòng của main", "Không chọn"],
          correct: 2,
          run: ["git merge topic"],
          steps: [
            {
              say: "Git dừng lại và đặt cả hai dòng lên bàn bạn. Đó là xung đột.",
            },
          ],
        },
      ],
      next: "Tiếp: gỡ thế nào?",
    },
    {
      name: "Tự chọn",
      say: "Chỉ con người mới biết quán mở cửa lúc mấy giờ.",
      beats: [
        {
          button: "Thống nhất 8h",
          run: [short("8h")],
          steps: [{ say: "Bạn thay hai dòng bằng một dòng." }],
        },
        {
          button: "Cất bản gộp",
          run: [ADD, save("Gộp topic")],
          steps: [
            { say: "Bản mới nối vào cả hai nhánh. Bản 7h và 9h đều còn đó." },
          ],
        },
      ],
      next: "Tiếp: nếu sửa khác chỗ?",
    },
    {
      name: "Khác chỗ",
      setup: [
        "git branch topic",
        "git switch topic",
        'edit notes.txt "Nghỉ T2"',
        "git add notes.txt",
        save("Thêm ngày nghỉ"),
        "git switch main",
        short("9h"),
        ADD,
        save("Mở cửa 9h"),
      ],
      say: "Lần này Lan viết vào file khác, còn bạn sửa giờ mở cửa.",
      beats: [
        {
          button: "Gộp",
          run: ["git merge topic"],
          steps: [
            {
              say: "Git tự gộp cả hai. Để nhánh càng lâu càng dễ đụng, nên gộp sớm.",
            },
          ],
        },
      ],
    },
  ],
};
