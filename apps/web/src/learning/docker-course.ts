import type {
  AssessmentLesson,
  CourseModule,
  TheoryLesson,
} from "./course-lessons";
import {
  lifecycleLesson,
  networkingLesson,
  volumeLesson,
} from "./docker-practice-lessons";

const containerGuide = {
  label: "Docker Learn · Container là gì?",
  href: "https://docs.docker.com/learn/content/what-is-a-container/",
} as const;
const bridgeGuide = {
  label: "Docker · Mạng bridge",
  href: "https://docs.docker.com/engine/network/drivers/bridge/",
} as const;
const volumeGuide = {
  label: "Docker · Volume",
  href: "https://docs.docker.com/engine/storage/volumes/",
} as const;

const whyDocker = {
  kind: "theory",
  slug: "why-docker",
  prerequisites:
    "Biết rằng ứng dụng có thể phụ thuộc vào thư viện và tệp cấu hình.",
  title: "Vì sao cần Docker?",
  objective:
    "Xác định hai dạng khác biệt môi trường mà việc đóng gói ứng dụng có thể giảm bớt.",
  sections: [
    {
      title: "Cùng mã nguồn, khác kết quả",
      text: "Một dịch vụ chạy trên máy bạn nhưng báo thiếu thư viện trên máy đồng đội. Ngay cả khi thư viện có sẵn, phiên bản khác hoặc lệnh khởi động khác cũng có thể làm dịch vụ lỗi. Trước khi dùng một image chung, nhóm phải tái tạo các điều kiện đó bằng tài liệu, script cài đặt hoặc máy ảo.",
    },
    {
      title: "Từ mã nguồn đến một gói chạy được",
      text: "Docker được giới thiệu công khai tại PyCon năm 2013. Docker tận dụng cơ chế cách ly tiến trình đã có trên Linux và giúp nhóm đóng gói rồi phân phối ứng dụng. Image có thể chứa tệp ứng dụng, phiên bản thư viện và cấu hình khởi động mặc định. Container là một phiên bản chạy hoặc đã được tạo từ image.",
    },
    {
      title: "Điều gì vẫn phụ thuộc môi trường?",
      text: "Cùng một image giúp nhóm dùng cùng tệp và thư viện trên máy tương thích. Kiến trúc CPU, nhân hệ điều hành, dữ liệu gắn qua volume, cấu hình triển khai và bí mật vẫn cần xử lý riêng. Chẳng hạn, địa chỉ cơ sở dữ liệu của môi trường thử nghiệm có thể khác môi trường thật.",
    },
  ],
  check: {
    prompt:
      "Hai máy dùng hai phiên bản thư viện khác nhau. Khi cả hai dùng cùng image tương thích, điều gì được chuẩn hóa?",
    explanation:
      "Cả hai có cùng thư viện đã đóng gói trong image. Bạn vẫn cần cấp cấu hình và dữ liệu thích hợp cho từng môi trường.",
  },
  sources: [
    {
      label: "Docker · Lịch sử giới thiệu tại PyCon 2013",
      href: "https://www.docker.com/blog/docker-11-year-anniversary/",
    },
    containerGuide,
  ],
} satisfies TheoryLesson;

const isolation = {
  kind: "theory",
  slug: "isolation",
  prerequisites:
    "Đọc bài Vì sao cần Docker? và phân biệt image với một ứng dụng đang chạy.",
  title: "Máy ảo, tiến trình và cách ly",
  objective:
    "Phân biệt nhân của máy ảo với nhân được chia sẻ bởi các container Linux.",
  sections: [
    {
      title: "Tiến trình và nhân",
      text: "Tiến trình là một chương trình đang chạy. Nhân (kernel) quản lý CPU, bộ nhớ, tệp và các giao diện mạng cho tiến trình. Máy ảo có hệ điều hành khách với nhân riêng. Trên Docker Engine 29 chạy Linux, tiến trình trong container dùng nhân Linux của máy chạy Engine.",
    },
    {
      title: "Cùng nhân, khác góc nhìn",
      text: "Namespace tách các góc nhìn như cây tiến trình, điểm gắn hệ thống tệp và giao diện mạng. Cgroup hỗ trợ đo và giới hạn tài nguyên như CPU hoặc bộ nhớ khi được cấu hình. Ví dụ, hai container có thể thấy các cây tệp khác nhau dù tiến trình trong cả hai cùng gọi một nhân Linux.",
    },
    {
      title: "Chọn ranh giới theo tình huống",
      text: "Một container thường khởi động nhanh vì không cần khởi động thêm hệ điều hành khách. Chia sẻ nhân cũng có nghĩa là cấu hình quyền, điểm gắn tệp và cổng công bố ảnh hưởng đến mức cách ly. Docker Desktop chạy container Linux trong một máy ảo Linux trên macOS hoặc Windows.",
    },
  ],
  comparison: [
    {
      title: "Máy ảo",
      layers: [
        {
          label: "Ứng dụng",
          note: "Tiến trình chạy trong hệ điều hành khách.",
        },
        {
          label: "Hệ thống tệp",
          note: "Hệ điều hành khách thường dùng đĩa ảo riêng.",
        },
        {
          label: "Nhân",
          note: "Máy ảo khởi động nhân của hệ điều hành khách.",
        },
        {
          label: "Máy chủ",
          note: "Trình ảo hóa cấp phần cứng ảo trên máy chủ.",
        },
      ],
    },
    {
      title: "Container Linux",
      layers: [
        {
          label: "Ứng dụng",
          note: "Tiến trình chạy với góc nhìn tài nguyên riêng.",
        },
        {
          label: "Hệ thống tệp",
          note: "Image, lớp ghi và các điểm gắn xác định tệp nhìn thấy.",
        },
        {
          label: "Nhân",
          note: "Tiến trình dùng chung nhân Linux với máy chạy Engine.",
        },
        {
          label: "Máy chủ",
          note: "Docker Engine quản lý container trên máy chạy Linux, có thể là một máy ảo.",
        },
      ],
    },
  ],
  check: {
    prompt:
      "Hai container có thể nhìn thấy tệp và tiến trình khác nhau. Chúng còn chia sẻ phần nào?",
    explanation:
      "Chúng chia sẻ nhân Linux của máy chạy Engine. Namespace giới hạn góc nhìn mà không cần một nhân mới cho từng container.",
  },
  sources: [
    containerGuide,
    {
      label: "Docker Engine · Cách ly và quyền",
      href: "https://docs.docker.com/engine/security/",
    },
  ],
} satisfies TheoryLesson;

const architecture = {
  kind: "theory",
  slug: "docker-architecture",
  prerequisites:
    "Biết container Linux là môi trường cho tiến trình và image cung cấp nội dung ban đầu.",
  title: "Docker hoạt động như thế nào?",
  objective:
    "Lần theo một yêu cầu từ Docker CLI đến daemon, registry và kho image cục bộ.",
  sections: [
    {
      title: "Client, daemon và registry",
      text: "Docker CLI là client. Nó gửi yêu cầu qua Docker Engine API đến daemon, chương trình nền quản lý image và container. Registry là dịch vụ lưu và phân phối image. Khi được yêu cầu pull, daemon lấy các nội dung còn thiếu từ registry về kho cục bộ.",
    },
    {
      title: "Từ image đến tiến trình",
      text: "Chạy container từ một image tạo một lớp ghi riêng. Khi image chưa có, docker run thường lấy image trước theo chính sách pull mặc định. Khi image đã có, lần chạy tiếp theo có thể dùng image cục bộ. Một image có thể làm nền cho nhiều container độc lập.",
    },
    {
      title: "Ví dụ sẽ thấy trong mô phỏng",
      text: "Lệnh docker pull busybox:1.37.0 thêm image mẫu vào kho trạng thái. Chưa có container mới ở bước đó. Khi chạy container, dòng sự kiện hiển thị bước tạo rồi khởi động. Trình duyệt dùng dữ liệu có sẵn và không gọi registry hay daemon.",
    },
  ],
  flow: {
    title: "Đường đi của yêu cầu pull",
    steps: [
      {
        title: "Client gửi yêu cầu",
        text: "CLI yêu cầu daemon lấy image qua Engine API.",
      },
      {
        title: "Daemon lấy nội dung",
        text: "Daemon kiểm tra kho cục bộ và lấy phần còn thiếu từ registry.",
      },
      {
        title: "Kho cục bộ sẵn sàng",
        text: "Daemon lưu image để dùng khi tạo container.",
      },
    ],
  },
  check: {
    prompt:
      "Thành phần nào cung cấp dữ liệu image cho một lần pull thật? Thành phần nào tạo container?",
    explanation:
      "Registry cung cấp dữ liệu image. Sau khi có image, daemon quản lý thao tác tạo rồi chạy container theo yêu cầu từ client.",
  },
  sources: [
    {
      label: "Tài liệu Docker Engine",
      href: "https://docs.docker.com/engine/",
    },
    {
      label: "Docker · Chạy một container",
      href: "https://docs.docker.com/reference/cli/docker/container/run/",
    },
    containerGuide,
  ],
} satisfies TheoryLesson;

const imageBuild = {
  kind: "theory",
  slug: "image-build",
  prerequisites:
    "Phân biệt image cục bộ với registry. Biết tên và nội dung của một tệp văn bản.",
  title: "Image, lớp lưu trữ và Dockerfile",
  objective:
    "Giải thích vai trò của Dockerfile, ngữ cảnh build, các lớp image và lớp ghi của container.",
  sections: [
    {
      title: "Ví dụ Dockerfile để đọc",
      text: "FROM chọn image nền. COPY đưa index.html từ ngữ cảnh build vào image. Ngữ cảnh là tập tệp mà bộ build được phép dùng. CMD lưu lệnh mặc định khi chạy container. Ví dụ giải thích quá trình build và không chạy trong phòng mô phỏng.",
      code: 'FROM busybox:1.37.0\nCOPY index.html /www/index.html\nCMD ["httpd", "-f", "-p", "80", "-h", "/www"]',
    },
    {
      title: "Thay tệp, build lại",
      text: "Nếu index.html đổi nội dung, kết quả COPY cũ không còn phù hợp. Bộ build chạy lại bước đó và các bước phụ thuộc. Lớp nền chưa đổi có thể được dùng lại từ cache. CMD mô tả cấu hình khởi động, khác với thao tác chép tệp làm thay đổi hệ thống tệp của image.",
    },
    {
      title: "Chia sẻ lớp chỉ đọc",
      text: "Các container có thể dùng chung các lớp image chỉ đọc. Mỗi container có lớp ghi riêng, nên sửa một tệp trong container không sửa image gốc. Tag là tên có thể trỏ đến image mới. Digest xác định nội dung cụ thể để có thể lặp lại một lần triển khai.",
    },
  ],
  comparison: [
    {
      title: "Một container nhìn thấy các lớp nào?",
      layers: [
        {
          label: "Trên cùng · Lớp ghi của container",
          note: "Nhận thay đổi trên hệ thống tệp của container ở ngoài các điểm gắn riêng.",
        },
        {
          label: "Lớp chỉ đọc từ COPY",
          note: "Cung cấp index.html được thêm vào image. Nhiều container có thể dùng chung lớp này.",
        },
        {
          label: "Dưới cùng · Các lớp của image nền",
          note: "Cung cấp BusyBox. Container đọc các lớp này nhưng ghi thay đổi vào lớp ghi riêng.",
        },
      ],
    },
  ],
  check: {
    prompt:
      "Bạn chỉ sửa index.html. Phần nào có thể dùng lại và phần nào cần tạo mới?",
    explanation:
      "Image nền có thể dùng lại nếu nội dung của nó giữ nguyên. COPY cần xử lý tệp mới và kết quả phụ thuộc vào lớp đó cần được dựng lại.",
  },
  sources: [
    {
      label: "Tham chiếu Dockerfile",
      href: "https://docs.docker.com/reference/dockerfile/",
    },
    {
      label: "Docker · Bộ nhớ đệm khi build",
      href: "https://docs.docker.com/build/cache/",
    },
    {
      label: "Docker · Các lớp lưu trữ",
      href: "https://docs.docker.com/engine/storage/drivers/",
    },
    containerGuide,
  ],
} satisfies TheoryLesson;

const diagnose = {
  kind: "assessment",
  slug: "diagnose-service",
  prerequisites:
    "Hoàn thành hoặc đọc lại hai bài thực hành về mạng và volume. Biết tìm lỗi trong kết quả lệnh và xác nhận trạng thái trong bảng.",
  title: "Chẩn đoán một dịch vụ nhỏ",
  objective:
    "Dùng kết quả từ hai bài mô phỏng để chọn một cách xử lý và giải thích lý do.",
  scenarios: [
    {
      id: "network",
      title: "Tên không truy cập được",
      evidence:
        "web đang chạy trên mạng lab và cổng 8080 trên máy chạy Engine chuyển đến web:80. client đang chạy trên bridge mặc định. Kiểm tra cổng máy chủ thành công nhưng probe container client web báo không tìm được đích theo tên.",
      prompt: "Hành động đầu tiên phù hợp là gì?",
      choices: {
        items: ["Nối client vào cùng mạng lab với web.", "Xóa image của web."],
        correct: 0,
      },
      reasons: {
        items: [
          "Image quyết định tên của các container.",
          "Tên nội bộ và cổng công bố là hai đường truy cập khác nhau.",
        ],
        correct: 1,
      },
      explanation:
        "Mạng bridge do người dùng tạo hỗ trợ phân giải tên giữa các thành viên. Việc cổng máy chủ hoạt động chỉ xác nhận đường từ máy chạy Engine đến web. Để client tìm web theo tên trong mô hình, hãy nối client vào lab rồi thử lại.",
      retrySlug: "container-networking",
    },
    {
      id: "storage",
      title: "Dữ liệu sau khi thay container",
      evidence:
        "writer lưu ghi chú vào volume notes gắn tại /data. Bạn dừng và xóa writer. Cột dữ liệu vẫn hiển thị ghi chú dù volume tạm thời không còn container gắn vào.",
      prompt: "Làm sao cho reader thấy lại ghi chú đó?",
      choices: {
        items: [
          "Chỉ chạy reader từ cùng image và đợi dữ liệu xuất hiện.",
          "Gắn lại cùng volume notes vào reader.",
        ],
        correct: 1,
      },
      reasons: {
        items: [
          "Vòng đời của volume tách khỏi vòng đời của container.",
          "Lớp ghi của container cũ được sao chép vào image khi dừng.",
        ],
        correct: 0,
      },
      explanation:
        "Dừng container giữ đối tượng container và lớp ghi của nó. Xóa container loại bỏ lớp ghi riêng. Volume notes được quản lý riêng nên có thể gắn vào reader để đọc lại ghi chú.",
      retrySlug: "volume-persistence",
    },
  ],
  takeaway:
    "Image giúp các nhóm tạo môi trường phát triển và công việc CI lặp lại được. Khi vận hành dịch vụ, kiểm tra tài nguyên, cập nhật image, giới hạn quyền và lên kế hoạch lưu hoặc sao lưu dữ liệu. Phân biệt vấn đề kết nối với vấn đề lưu trữ trước khi thay đổi container.",
  sources: [bridgeGuide, volumeGuide],
} satisfies AssessmentLesson;

export const dockerModules: readonly CourseModule[] = [
  { title: "Từ lỗi môi trường đến container", lessons: [whyDocker, isolation] },
  {
    title: "Kiến trúc Docker và cách tạo image",
    lessons: [architecture, imageBuild],
  },
  {
    title: "Thực hành với mô hình",
    lessons: [lifecycleLesson, networkingLesson, volumeLesson],
  },
  { title: "Vận dụng và chẩn đoán", lessons: [diagnose] },
];
