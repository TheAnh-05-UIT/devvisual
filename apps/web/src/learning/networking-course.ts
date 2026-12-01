import type {
  CourseModule,
  GuidedLesson,
  TheoryLesson,
} from "./course-lessons";

const dnsARecord = {
  label: "RFC 1035 §3.4.1 · Bản ghi A và địa chỉ IPv4",
  href: "https://www.rfc-editor.org/rfc/rfc1035.html#section-3.4.1",
} as const;
const dnsReplyCodes = {
  label: "RFC 1035 §4.1.1 · Mã phản hồi DNS",
  href: "https://www.rfc-editor.org/rfc/rfc1035.html#section-4.1.1",
} as const;
const tcpHandshake = {
  label: "RFC 9293 §3.5 · Thiết lập kết nối TCP",
  href: "https://www.rfc-editor.org/rfc/rfc9293.html#section-3.5",
} as const;
const httpOk = {
  label: "RFC 9110 §15.3.1 · HTTP 200 OK",
  href: "https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.1",
} as const;
const httpNotFound = {
  label: "RFC 9110 §15.5.5 · HTTP 404 Not Found",
  href: "https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.5",
} as const;

const networkEndpoints = {
  kind: "theory",
  slug: "network-endpoints",
  title: "Tên máy, địa chỉ IP, cổng và đường dẫn",
  objective:
    "Chỉ ra phần nào của URL dùng để tra tên, mở kết nối và chọn tài nguyên.",
  prerequisites: "Biết URL là địa chỉ bạn nhập để mở một trang web.",
  sections: [
    {
      title: "Từ tên máy đến địa chỉ IP",
      text: "Trong http://learn.test/, tên máy là learn.test. Máy khách dùng tên này để tra DNS. Bản ghi A trả về địa chỉ IPv4 192.0.2.10 trong bài. TCP dùng địa chỉ đó làm đích kết nối.",
    },
    {
      title: "Từ cổng TCP đến tài nguyên HTTP",
      text: "Cổng đích xác định nơi dịch vụ lắng nghe tại địa chỉ IP đó. URL dùng http:// và bỏ trống số cổng nên máy khách dùng cổng TCP 80 mặc định. Đường dẫn / chỉ tài nguyên máy khách yêu cầu bằng phương thức GET.",
    },
    {
      title: "Một lượt yêu cầu trong mô phỏng",
      text: "Sau khi nhận địa chỉ, máy khách gửi SYN, máy chủ trả SYN-ACK, rồi máy khách gửi ACK. Ba bước này thiết lập kết nối TCP. Máy khách gửi GET / qua kết nối đó và nhận 200 OK.",
      code: "DNS  learn.test → 192.0.2.10\nTCP  SYN → SYN-ACK → ACK (80)\nHTTP GET / → 200 OK",
    },
    {
      title: "Khi đã có kết quả tra tên hoặc kết nối",
      text: "Mô phỏng bắt đầu lại từ DNS ở mỗi lượt. Khi dùng mạng thật, DNS có thể dùng bản ghi còn hiệu lực trong bộ nhớ đệm. HTTP/1.1 cũng có thể gửi nhiều yêu cầu qua cùng một kết nối TCP.",
    },
  ],
  check: {
    prompt: "Nếu đổi đường dẫn từ / thành /missing, phần nào của yêu cầu đổi?",
    explanation:
      "GET yêu cầu /missing. Tên máy vẫn là learn.test nên trong bài địa chỉ IP vẫn là 192.0.2.10 và cổng đích vẫn là 80.",
  },
  sources: [
    dnsARecord,
    {
      label: "RFC 6335 §6 · Các dải số cổng",
      href: "https://www.rfc-editor.org/rfc/rfc6335.html#section-6",
    },
    {
      label: "RFC 9110 §4.2.1 · URL HTTP và cổng mặc định",
      href: "https://www.rfc-editor.org/rfc/rfc9110.html#section-4.2.1",
    },
    tcpHandshake,
    {
      label: "RFC 9110 §9.3.1 · Yêu cầu GET",
      href: "https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.1",
    },
    {
      label: "RFC 1035 §4.1.3 · Thời gian lưu bản ghi DNS",
      href: "https://www.rfc-editor.org/rfc/rfc1035.html#section-4.1.3",
    },
    {
      label: "RFC 9112 §9.3 · Dùng lại kết nối HTTP/1.1",
      href: "https://www.rfc-editor.org/rfc/rfc9112.html#section-9.3",
    },
  ],
} satisfies TheoryLesson;

const traceARequest = {
  kind: "guided",
  domain: "networking",
  labId: "network-request",
  slug: "trace-a-request",
  title: "Theo dấu một yêu cầu HTTP",
  objective: "Theo dõi một lượt từ bản ghi A đến kết nối TCP và HTTP 200.",
  prerequisites: "Phân biệt tên máy, địa chỉ IP, cổng và đường dẫn.",
  context:
    "Hậu tố .test dành cho thử nghiệm. Địa chỉ 192.0.2.10 thuộc dải dành cho tài liệu. Lệnh request chỉ tạo sự kiện trong trình duyệt. Bài giới hạn ở ba URL mẫu dùng IPv4 và HTTP qua TCP, với trình tự cố định từ tra tên đến phản hồi. TLS, IPv6 và chi tiết gói tin nằm ngoài mô hình.",
  completion:
    "Trong Dòng sự kiện, chọn DNS trả địa chỉ IPv4 để xem bản ghi A. Dùng Bước sau để đi qua SYN, SYN-ACK và ACK ở cổng TCP 80. Dừng ở ACK để thấy HTTP vẫn chưa bắt đầu, rồi tiến thêm một bước để thấy GET /.",
  check: {
    prompt: "Ngay sau khi DNS trả 192.0.2.10, máy khách đã gửi GET chưa?",
    explanation:
      "Ở mốc đó, TCP và HTTP đều hiện Chưa bắt đầu. Trong lượt này, máy khách gửi GET sau khi hoàn tất ba bước thiết lập TCP.",
  },
  sources: [
    tcpHandshake,
    httpOk,
    {
      label: "RFC 2606 §2 · Tên miền thử nghiệm .test",
      href: "https://www.rfc-editor.org/rfc/rfc2606.html#section-2",
    },
    {
      label: "RFC 5737 §3 · Dải IPv4 dành cho tài liệu",
      href: "https://www.rfc-editor.org/rfc/rfc5737.html#section-3",
    },
  ],
  steps: [
    {
      check: "response-received",
      title: "Nhận phản hồi HTTP 200",
      command: "request http://learn.test/",
      instruction:
        "Chạy lệnh mẫu và tìm 200 OK cho GET /. Sau đó dùng các sự kiện để kiểm tra thứ tự DNS, TCP và HTTP.",
      hint: "Dùng đúng URL mẫu, giữ dấu / cuối và bỏ số cổng khỏi lệnh.",
    },
  ],
} satisfies GuidedLesson;

const networkFailureSignals = {
  kind: "theory",
  slug: "network-failure-signals",
  title: "Đọc lỗi DNS và HTTP",
  objective:
    "Dựa vào dấu hiệu trong từng giai đoạn để chọn kiểm tra tên máy hay đường dẫn.",
  prerequisites: "Biết thứ tự DNS, TCP và HTTP trong một lượt mô phỏng.",
  sections: [
    {
      title: "NXDOMAIN dừng ở bước tra tên",
      text: "DNS dùng NXDOMAIN để báo tên được hỏi không tồn tại. Khi hỏi missing.test trong bài, máy khách không nhận được IP nên TCP và HTTP đều chưa bắt đầu. Hãy kiểm tra phần tên máy trong URL.",
      code: "DNS  missing.test → NXDOMAIN\nTCP  Chưa bắt đầu\nHTTP Chưa bắt đầu",
    },
    {
      title: "HTTP 404 xuất hiện sau khi kết nối",
      text: "Với learn.test/missing, DNS vẫn trả 192.0.2.10 và TCP kết nối cổng 80. Máy chủ trả 404 cho GET /missing, nên hãy kiểm tra đường dẫn. Trên web thật, máy chủ cũng có thể trả 404 khi không muốn tiết lộ tài nguyên có tồn tại hay không.",
      code: "DNS  learn.test → 192.0.2.10\nTCP  Đã kết nối cổng 80\nHTTP GET /missing → 404 Not Found",
    },
    {
      title: "Lỗi nhập ngoài danh sách mẫu",
      text: "Mô phỏng chỉ nhận ba URL mẫu. Một đường dẫn tự đặt như /other bị từ chối ngay khi nhập lệnh, trước khi có sự kiện DNS. Để quan sát phản hồi HTTP 404, hãy dùng đúng đường dẫn /missing trên learn.test.",
    },
  ],
  check: {
    prompt:
      "Nếu bảng hiện DNS đã trả địa chỉ, TCP đã kết nối và HTTP báo 404, bạn nên kiểm tra phần nào của URL trước?",
    explanation:
      "Kiểm tra đường dẫn. Trong bài, tên máy đã phân giải và kết nối TCP đã thiết lập. Phản hồi 404 đến sau khi máy chủ nhận GET /missing.",
  },
  sources: [dnsReplyCodes, tcpHandshake, httpNotFound],
} satisfies TheoryLesson;

const diagnoseARequest = {
  kind: "guided",
  domain: "networking",
  labId: "network-request",
  slug: "diagnose-a-request",
  title: "Chẩn đoán một yêu cầu HTTP",
  objective:
    "Quan sát NXDOMAIN, đổi sang tên máy mẫu để thấy HTTP 404, rồi dùng đường dẫn đúng để nhận HTTP 200.",
  prerequisites: "Biết đọc ba hàng DNS, TCP và HTTP trong bảng kết nối.",
  context:
    "Phiên bắt đầu với ba giai đoạn ở trạng thái Chưa bắt đầu. Mỗi URL mẫu mở một lượt mới trong mô phỏng ngay trên trình duyệt. Dòng sự kiện dùng để xem lại. Tiến độ chỉ ghi nhận lệnh mới của bước đang hiển thị.",
  completion:
    "Đối chiếu NXDOMAIN với phản hồi 404 trong Dòng sự kiện. Ở NXDOMAIN, TCP và HTTP chưa bắt đầu. Ở 404, TCP đã kết nối và máy chủ đã trả lời GET /missing. Xem lượt cuối để kiểm tra đường dẫn / nhận 200 OK.",
  check: {
    prompt:
      "Khi đổi /missing thành / ở bước cuối, vì sao mô phỏng vẫn tra lại cùng một tên?",
    explanation:
      "Mỗi lệnh mẫu bắt đầu một lượt từ DNS. Hai đường dẫn cùng dùng tên learn.test, địa chỉ 192.0.2.10 và cổng 80. Chỉ tài nguyên mà GET yêu cầu thay đổi.",
  },
  sources: [dnsReplyCodes, httpNotFound, httpOk],
  steps: [
    {
      check: "name-not-found",
      title: "Tìm bước dừng khi sai tên máy",
      command: "request http://missing.test/",
      instruction:
        "Tìm NXDOMAIN ở hàng DNS. Xác nhận cả TCP và HTTP vẫn hiện Chưa bắt đầu.",
      hint: "Nếu đã chạy lệnh của bước sau, chạy lệnh đang hiện trước. Khi tới bước sau, chạy lại lệnh đó để ghi nhận kết quả mới.",
    },
    {
      check: "resource-not-found",
      title: "Đến đúng máy chủ và nhận 404",
      command: "request http://learn.test/missing",
      instruction:
        "Tìm địa chỉ 192.0.2.10, TCP đã kết nối ở cổng 80 và 404 Not Found cho GET /missing.",
      hint: "Nếu mô phỏng báo URL ngoài danh sách mẫu, nhập lại đúng /missing sau learn.test và bỏ dấu / ở cuối.",
    },
    {
      check: "response-received",
      title: "Dùng đường dẫn đúng và nhận 200",
      command: "request http://learn.test/",
      instruction:
        "Dùng Bước trước để xem GET /missing ngay trước phản hồi 404. Sau đó giữ tên learn.test và thay /missing bằng / để nhận 200 OK.",
      hint: "Dùng Dòng sự kiện để đối chiếu hai phản hồi. Muốn làm lại từ bước đầu, chọn Đặt lại phiên.",
    },
  ],
} satisfies GuidedLesson;

export const networkingCourseModules: readonly CourseModule[] = [
  {
    title: "Từ URL đến phản hồi HTTP",
    lessons: [networkEndpoints, traceARequest],
  },
  {
    title: "Chẩn đoán theo từng giai đoạn",
    lessons: [networkFailureSignals, diagnoseARequest],
  },
];
