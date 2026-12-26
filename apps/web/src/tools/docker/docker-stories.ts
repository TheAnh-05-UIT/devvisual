import type { Story } from "../../visualization/story";
import { DOCKER_LESSON_IMAGE as IMAGE, type DockerState } from "./docker-state";
import { LifecyclePicture } from "./lifecycle-picture";
import { ResourcesPicture } from "./resources-picture";

const PULL = `docker pull ${IMAGE}`;
const stamp = (name: string) =>
  `docker run -d --name ${name} ${IMAGE} sleep 600`;

export const dockerLifecycleStory: Story<DockerState> = {
  question: "Xóa container có mất image không?",
  teaser: "Một cái khuôn đúc ra nhiều hộp. Xóa hộp thì khuôn ra sao?",
  hue: "aqua",
  size: { wide: [1092, 312], tall: [390, 440] },
  Picture: LifecyclePicture,
  cover: { scene: 2, frame: 1, crop: [262, -10, 520, 325] },
  scenes: [
    {
      name: "Đúc hộp",
      setup: [],
      say: "Muốn chạy một chương trình, trước hết lấy khuôn của nó về máy.",
      beats: [
        {
          button: "Lấy khuôn về",
          run: [PULL],
          steps: [
            { say: "Cái khuôn này gọi là image. Nó nằm yên, chưa chạy gì cả." },
          ],
        },
        {
          button: "Đúc hộp demo",
          run: [stamp("demo")],
          steps: [
            {
              to: "docker.container.created",
              say: "Khuôn đúc ra một cái hộp. Hộp đó gọi là container.",
            },
            { say: "Đèn sáng: chương trình trong hộp đang chạy." },
          ],
        },
      ],
      next: "Tiếp: đúc thêm hộp nữa",
    },
    {
      name: "Nhiều hộp",
      say: "Khuôn vẫn còn nguyên sau khi đúc.",
      beats: [
        {
          button: "Đúc hộp web",
          run: [stamp("web")],
          steps: [{ say: "Một khuôn đúc được nhiều hộp. Mỗi hộp chạy riêng." }],
        },
        {
          button: "Dừng hộp demo",
          run: ["docker stop demo"],
          steps: [
            { say: "demo tắt đèn, nhưng chưa mất. Nó vẫn giữ chỗ và giữ tên." },
          ],
        },
      ],
      next: "Tiếp: xóa hẳn hộp demo",
    },
    {
      name: "Xóa hộp",
      say: "Hộp demo không cần nữa.",
      beats: [
        {
          ask: "Xóa hộp demo thì cái khuôn ra sao?",
          options: ["Mất theo", "Vẫn còn nguyên", "web cũng tắt"],
          correct: 1,
          run: ["docker rm demo"],
          steps: [
            { say: "Chỉ chỗ của demo trống đi. Khuôn và hộp web không đổi." },
          ],
        },
        {
          button: "Đúc lại demo",
          run: [stamp("demo")],
          steps: [
            {
              say: "Có demo ngay, nhưng là hộp mới c03. Nó không nhớ gì về hộp cũ.",
            },
          ],
        },
      ],
      next: "Tiếp: còn xóa khuôn?",
    },
    {
      name: "Xóa khuôn",
      say: "Giờ thử xóa cái khuôn trong lúc hai hộp còn đó.",
      beats: [
        {
          button: "Xóa khuôn",
          run: [`docker image rm ${IMAGE}`],
          steps: [{ say: "Docker không cho. Hộp vẫn dựa vào khuôn để chạy." }],
        },
        {
          button: "Dọn hộp rồi xóa khuôn",
          run: [
            "docker stop web",
            "docker rm web",
            "docker stop demo",
            "docker rm demo",
            `docker image rm ${IMAGE}`,
          ],
          steps: [
            {
              to: "docker.container.removed#2",
              say: "Dọn hết hộp trước. Khuôn vẫn còn.",
            },
            {
              say: "Giờ khuôn mới xóa được. Cái giá là lần sau phải tải lại từ kho.",
            },
          ],
        },
      ],
    },
  ],
};

const TEXT = "Mua sữa";
const PLAIN = `docker run -d --name app ${IMAGE} httpd -f -p 80`;
const MOUNTED = `docker run -d --name app --mount type=volume,src=notes,dst=/data ${IMAGE} httpd -f -p 80`;
const WRITE = `note write app "${TEXT}"`;

export const dockerResourcesStory: Story<DockerState> = {
  question: "Xóa container, dữ liệu đi đâu?",
  teaser: "Ghi chú nằm trong hộp thì mất theo hộp. Nằm ngoài thì không.",
  hue: "aqua",
  size: { wide: [1092, 332], tall: [390, 452] },
  Picture: ResourcesPicture,
  cover: { scene: 2, frame: -1, crop: [212, -30, 740, 462] },
  real: {
    [MOUNTED]: "docker run -d --name app --mount src=notes,dst=/data …",
    [WRITE]: `docker exec app sh -c 'echo "${TEXT}" > ghi-chu.txt'`,
    "note read app": "docker exec app cat ghi-chu.txt",
  },
  scenes: [
    {
      name: "Ghi trong hộp",
      setup: [PLAIN],
      say: "Ứng dụng ghi chú của bạn chạy trong một cái hộp.",
      beats: [
        {
          button: "Ghi “Mua sữa”",
          run: [WRITE],
          steps: [{ say: "Dòng chữ nằm ngay trong hộp." }],
        },
        {
          button: "Tắt rồi bật lại hộp",
          run: ["docker stop app", "docker start app"],
          steps: [
            { to: "docker.container.stopped", say: "Hộp tắt đèn." },
            { say: "Bật lại thì ghi chú vẫn còn. Có vẻ an toàn." },
          ],
        },
      ],
      next: "Tiếp: thay hộp mới",
    },
    {
      name: "Thay hộp",
      say: "Có bản mới, nên bạn xóa hộp cũ và tạo hộp khác cùng tên.",
      beats: [
        {
          ask: "Ghi chú còn trong hộp mới không?",
          options: ["Còn, vì cùng tên", "Mất", "Nằm lại trong image"],
          correct: 1,
          run: ["docker stop app", "docker rm app", PLAIN],
          steps: [
            {
              to: "docker.container.removed",
              say: "Hộp biến mất, kéo theo mọi thứ nằm trong nó.",
            },
            { say: "Hộp mới cùng tên, nhưng trống trơn." },
          ],
        },
      ],
      next: "Tiếp: cất ở chỗ khác",
    },
    {
      name: "Ổ riêng",
      setup: ["docker volume create notes", MOUNTED],
      shown: "docker volume create notes",
      say: "Lần này hộp nối với một ổ nằm bên ngoài. Ổ đó gọi là volume.",
      beats: [
        {
          button: "Ghi “Mua sữa”",
          run: [WRITE],
          steps: [
            {
              say: "Dòng chữ đi qua hộp, xuống nằm trong ổ.",
              pace: 1500,
            },
          ],
        },
        {
          button: "Xóa hộp",
          run: ["docker stop app", "docker rm app"],
          steps: [{ say: "Hộp mất. Ghi chú vẫn nằm yên trong ổ." }],
        },
      ],
      next: "Tiếp: hộp mới có đọc được?",
    },
    {
      name: "Hộp mới",
      say: "Tạo hộp mới và nối vào đúng ổ cũ.",
      beats: [
        {
          button: "Tạo hộp mới",
          run: [MOUNTED, "note read app"],
          steps: [
            {
              to: "docker.container.started",
              say: "Hộp mới nối vào ổ notes.",
            },
            { say: "Nó đọc được ngay “Mua sữa” của hộp trước." },
          ],
        },
        {
          button: "Thử xóa ổ",
          run: ["docker volume rm notes"],
          steps: [
            {
              say: "Docker không cho, vì hộp đang dùng. Cái giá là ổ cũ không tự mất, bạn phải tự dọn.",
            },
          ],
        },
      ],
    },
  ],
};
