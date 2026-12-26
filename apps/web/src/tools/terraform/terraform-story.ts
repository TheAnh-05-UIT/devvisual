import { inFile, type Story } from "../../visualization/story";
import { TerraformPicture } from "./terraform-picture";
import type { TerraformState } from "./terraform-state";

const PLAN = "terraform plan";
const APPLY = "terraform apply -auto-approve";
const RESIZE = "edit server.instance_type=t3.small";
const IMAGE = "edit server.ami=ami-v2";
const MOVE = "edit network.cidr_block=10.1.0.0/16";
const BACK = "edit network.cidr_block=10.0.0.0/16";

export const terraformStory: Story<TerraformState> = {
  question: "Sửa một dòng, sao cả máy chủ bị thay?",
  teaser: "Có dòng sửa tại chỗ được, có dòng buộc phải dỡ máy cũ.",
  hue: "peach",
  size: { wide: [1092, 332], tall: [390, 472] },
  Picture: TerraformPicture,
  cover: { scene: 2, frame: 2, crop: [572, -8, 524, 328] },
  real: {
    [RESIZE]: inFile('instance_type = "t3.small"'),
    [IMAGE]: inFile('ami = "ami-v2"'),
    [MOVE]: inFile('cidr_block = "10.1.0.0/16"'),
    [BACK]: inFile('cidr_block = "10.0.0.0/16"'),
  },
  scenes: [
    {
      name: "Dựng máy",
      setup: [],
      say: "Bên trái là bản vẽ. Bên phải là đất trống trên cloud.",
      beats: [
        {
          button: "Xem trước",
          run: [PLAN],
          steps: [
            { say: "Terraform so bản vẽ với đất trống. Chưa dựng gì cả." },
          ],
        },
        {
          button: "Dựng thật",
          run: [APPLY],
          steps: [
            {
              to: "terraform.resource.created#2",
              say: "Dựng từ ngoài vào trong: mạng trước, rồi tới subnet.",
            },
            { say: "Máy i-3 chạy, và cuốn sổ ghi lại từng thứ." },
          ],
        },
      ],
      next: "Tiếp: sửa một dòng",
    },
    {
      name: "Sửa nhẹ",
      say: "Máy hơi yếu. Bạn đổi cỡ máy trên bản vẽ.",
      beats: [
        {
          button: "Đổi sang t3.small",
          run: [RESIZE, PLAN],
          steps: [{ say: "Dòng này sửa tại chỗ được." }],
        },
        {
          button: "Áp dụng",
          run: [APPLY],
          steps: [{ say: "Máy vẫn là i-3, chỉ to hơn." }],
        },
      ],
      next: "Tiếp: sửa dòng khác",
    },
    {
      name: "Thay máy",
      say: "Lần này bạn đổi dòng ami, tức bộ cài của máy.",
      beats: [
        {
          button: "Đổi sang ami-v2",
          run: [IMAGE],
          steps: [{ say: "Cũng chỉ một dòng trên bản vẽ." }],
        },
        {
          ask: "Máy i-3 sẽ ra sao?",
          options: ["Sửa tại chỗ", "Bị dỡ, dựng máy khác", "Có thêm máy nữa"],
          correct: 1,
          run: [PLAN],
          steps: [
            { say: "Bản xem trước báo đỏ: dỡ máy cũ rồi mới dựng máy mới." },
          ],
        },
        {
          button: "Cứ áp dụng",
          run: [APPLY],
          steps: [
            {
              to: "terraform.resource.destroyed",
              say: "Máy i-3 biến mất. Lúc này không còn máy nào phục vụ khách.",
              pace: 1500,
            },
            {
              say: "Máy i-4 thế chỗ. Đồ để riêng trong i-3 không tự theo sang.",
            },
          ],
        },
      ],
      next: "Tiếp: dừng kịp",
    },
    {
      name: "Dừng kịp",
      setup: [APPLY],
      say: "Có dòng còn kéo theo nhiều hơn một máy.",
      beats: [
        {
          button: "Đổi dải mạng",
          run: [MOVE, PLAN],
          steps: [{ say: "Mạng đổi, nên mọi thứ nằm trong nó đều phải dỡ." }],
        },
        {
          button: "Trả dòng cũ về",
          run: [BACK, PLAN],
          steps: [
            {
              say: "Không còn gì để đổi. Đọc bản xem trước mất công, nhưng đó là lúc còn dừng được.",
            },
          ],
        },
      ],
    },
  ],
};
