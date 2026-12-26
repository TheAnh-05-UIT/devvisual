import { createElement } from "react";
import { narrateRun } from "../../visualization/moment";
import type {
  Scene,
  SceneEdge,
  SceneFlow,
  SceneNode,
} from "../../visualization/scene";
import { StateTable } from "../../visualization/StateTable";
import {
  defineLab,
  defineTool,
  type Moment,
} from "../../visualization/tool-module";
import {
  applyDnsEvent,
  initialDns,
  runDns,
  SERVERS,
  ZONE,
  type DnsState,
  type ServerId,
} from "./dns-state";
import { dnsStory } from "./dns-story";

const LABELS: Readonly<Record<string, string>> = {
  "dns.query.sent": "Hỏi resolver",
  "dns.authority.queried": "Hỏi thẳng máy chủ của miền",
  "dns.cache.hit": "Có sẵn trong bộ nhớ đệm",
  "dns.cache.missed": "Bộ nhớ đệm không có",
  "dns.server.referred": "Được chỉ sang máy khác",
  "dns.server.answered": "Máy chủ của miền trả lời",
  "dns.server.silent": "Máy chủ của miền im lặng",
  "dns.cache.stored": "Ghi vào bộ nhớ đệm",
  "dns.answer.received": "Máy bạn nhận kết quả",
  "dns.cache.flushed": "Xóa bộ nhớ đệm",
  "dns.record.changed": "Đổi bản ghi",
  "dns.authority.changed": "Bật hoặc tắt ns1",
  "dns.clock.moved": "Thời gian trôi",
};
const TITLES: Readonly<Record<ServerId, string>> = {
  root: "Máy chủ gốc",
  tld: "Máy chủ .com",
  authority: "ns1.example.com",
};
const ROWS: readonly ServerId[] = ["root", "tld", "authority"];

/** Seconds as people say them. */
export function span(seconds: number) {
  if (seconds >= 7200) return `${Math.round(seconds / 3600)} giờ`;
  return seconds >= 120
    ? `${Math.round(seconds / 60)} phút`
    : `${seconds} giây`;
}

function stepOf({
  event,
  state,
}: Moment<DnsState>): { text: string; flow?: SceneFlow } | null {
  if (!event) return null;
  const { name, server, text, ttl, left, from, value, type } = event.payload;
  const go = (
    path: string[],
    label: string,
    sentence: string,
    outcome: SceneFlow["outcome"] = "delivered",
  ) => ({
    text: sentence,
    flow: { path, label, outcome, description: sentence },
  });
  switch (event.type) {
    case "dns.query.sent":
      return go(
        ["client", "resolver"],
        `${name} ?`,
        "Máy bạn chỉ hỏi một nơi: resolver. Nó giao việc chạy đi hỏi khắp nơi cho máy này.",
      );
    case "dns.authority.queried":
      return go(
        ["client", "authority"],
        `${name} ?`,
        "Dấu @ bỏ qua resolver và hỏi thẳng máy chủ giữ bản ghi gốc. Đây là cách biết bản ghi thật đang là gì.",
        state.authorityUp ? "delivered" : "blocked",
      );
    case "dns.cache.hit":
      return {
        text: `Resolver còn nhớ câu trả lời, dùng được thêm ${span(Number(left))}. Nó không hỏi ai, nên cũng không biết bản ghi gốc đã đổi hay chưa.`,
      };
    case "dns.cache.missed":
      return {
        text:
          from === 2
            ? "Resolver không nhớ địa chỉ, nhưng còn nhớ ai giữ example.com, nên bỏ qua hai tầng trên."
            : from === 1
              ? "Resolver không nhớ địa chỉ, nhưng còn nhớ ai giữ .com, nên bỏ qua máy chủ gốc."
              : "Resolver chưa biết gì về tên này. Nó bắt đầu từ gốc của cây tên miền.",
      };
    case "dns.server.referred":
      return server === "root"
        ? go(
            ["root", "resolver"],
            "hỏi .com",
            "Máy chủ gốc không biết địa chỉ của www. Nó chỉ biết ai quản lý .com và trả về tên máy đó.",
          )
        : go(
            ["tld", "resolver"],
            "hỏi ns1",
            "Máy chủ .com cũng không biết địa chỉ. Nó chỉ sang ns1.example.com, nơi chủ tên miền đã khai báo.",
          );
    case "dns.server.answered":
      return go(
        ["authority", "resolver"],
        String(text),
        text === "NXDOMAIN"
          ? "ns1 giữ toàn bộ tên trong example.com, và nó khẳng định tên này không tồn tại."
          : `ns1 giữ bản ghi gốc nên trả lời dứt khoát: ${text}.`,
      );
    case "dns.server.silent":
      return go(
        ["resolver", "authority"],
        "không ai đáp",
        "Resolver chờ rồi hỏi lại nhưng ns1 vẫn im lặng. Không có bản nhớ nào còn hạn để dùng thay.",
        "blocked",
      );
    case "dns.cache.stored":
      return {
        text:
          type === "NS"
            ? `Resolver ghi nhớ ${value} giữ ${name} trong ${span(Number(ttl))}.`
            : type === "NXDOMAIN"
              ? `Resolver nhớ cả câu "không có tên này", trong ${span(Number(ttl))}. Tạo tên ngay bây giờ thì người dùng vẫn chưa thấy.`
              : `Resolver giữ câu trả lời trong ${span(Number(ttl))}, đúng bằng TTL của bản ghi.`,
      };
    case "dns.answer.received":
      return go(
        ["resolver", "client"],
        String(text),
        text === "SERVFAIL"
          ? "SERVFAIL nghĩa là resolver không tìm được câu trả lời. Khác với NXDOMAIN: tên có thể vẫn tồn tại."
          : text === "NXDOMAIN"
            ? "NXDOMAIN: tên này không tồn tại."
            : `Máy bạn nhận ${text} và giờ mới bắt đầu kết nối.`,
      );
    case "dns.cache.flushed":
      return {
        text: "Resolver này đã quên hết. Hàng nghìn resolver khác trên thế giới thì chưa.",
      };
    case "dns.record.changed":
      return {
        text: "Bản ghi gốc đã đổi trên ns1. Không ai đi báo cho các resolver, chúng chỉ hỏi lại khi bản nhớ hết hạn.",
      };
    case "dns.authority.changed":
      return {
        text: state.authorityUp
          ? "ns1 trả lời trở lại."
          : "ns1 đã tắt. Tên nào còn trong bộ nhớ đệm thì vẫn dùng được, nên chưa ai nhận ra ngay.",
      };
    case "dns.clock.moved":
      return {
        text: `Bây giờ là giây ${state.clock}. Bản nhớ nào hết hạn đã bị bỏ.`,
      };
    default:
      return null;
  }
}

function dnsScene(moment: Moment<DnsState>): Scene {
  const { state, event } = moment;
  const step = stepOf(moment);
  const direct = event?.type === "dns.authority.queried";
  // A direct query gets its answer straight from the authority.
  const fromAuthority =
    event?.type === "dns.answer.received" &&
    moment.run?.command.includes(`@${SERVERS.authority.name}`);
  const flow =
    step?.flow && fromAuthority
      ? { ...step.flow, path: ["authority", "client"] }
      : step?.flow;
  const www = state.records.www;
  const facts = state.cache.map(
    ({ name, value, expires }) =>
      [name, `${value}, còn ${span(expires - state.clock)}`] as const,
  );
  const stale = state.cache.some(
    ({ name, type, value }) =>
      type !== "NS" &&
      (state.records[name.replace(`.${ZONE}.`, "")]?.ip ?? null) !==
        (type === "A" ? value : null),
  );
  const answers = state.cache.filter(({ type }) => type !== "NS").length;
  const bad = state.answer === "SERVFAIL" || state.answer === "NXDOMAIN";
  const nodes: SceneNode[] = [
    {
      id: "client",
      icon: "browser",
      title: "Máy bạn",
      status: state.answer ?? "Chưa biết địa chỉ",
      tone: bad ? "error" : state.answer ? "ok" : "neutral",
      lane: 0,
      row: 1,
      explanation:
        "Chương trình trên máy bạn không đi tìm tên. Nó gửi một câu hỏi cho resolver và chờ.",
      actions: [
        { label: "Tra www", command: `dig www.${ZONE}` },
        { label: "Tra tên chưa có", command: `dig shop.${ZONE}` },
      ],
    },
    {
      id: "resolver",
      icon: "process",
      title: "Resolver",
      status: !state.cache.length
        ? "Chưa nhớ gì"
        : stale
          ? "Đang nhớ bản cũ"
          : `Nhớ ${answers} câu trả lời`,
      tone: stale ? "warn" : state.cache.length ? "ok" : "neutral",
      lane: 1,
      row: 1,
      tags: [`giây ${state.clock}`],
      facts,
      explanation:
        "Máy này đi hỏi thay bạn và nhớ kết quả. Nó thường nằm trong router, ở nhà mạng, hoặc là dịch vụ công cộng.",
      actions: [
        { label: "Xóa bộ nhớ đệm", command: "rndc flush" },
        { label: "Chờ 5 phút", command: "wait 5m" },
      ],
    },
    ...ROWS.map((id, row): SceneNode => {
      const authority = id === "authority";
      return {
        id,
        icon: "server",
        title: TITLES[id],
        status: authority
          ? state.authorityUp
            ? `www là ${www?.ip ?? "chưa có"}`
            : "Không trả lời"
          : id === "root"
            ? "Biết ai giữ .com"
            : `Biết ai giữ ${ZONE}`,
        tone: authority && !state.authorityUp ? "error" : "neutral",
        lane: 2,
        row,
        explanation: authority
          ? "Máy chủ có thẩm quyền: nơi duy nhất giữ bản ghi gốc của example.com."
          : id === "root"
            ? "Tầng trên cùng của cây tên miền. Nó chỉ dẫn sang tầng dưới, không giữ địa chỉ trang web."
            : "Giữ danh sách tên miền đuôi .com và máy chủ của từng miền.",
        facts: authority
          ? Object.entries(state.records).map(
              ([host, { ip, ttl }]) =>
                [`${host}.${ZONE}`, `${ip}, TTL ${ttl}`] as const,
            )
          : undefined,
        actions: authority
          ? [
              { label: "Đổi IP của www", command: "zone set www 203.0.113.20" },
              state.authorityUp
                ? { label: "Tắt ns1", command: "ns1 stop" }
                : { label: "Bật ns1", command: "ns1 start" },
              {
                label: "Hỏi thẳng máy này",
                command: `dig @ns1.${ZONE} www.${ZONE}`,
              },
            ]
          : [],
      };
    }),
  ];
  const edges: SceneEdge[] = [
    {
      id: "ask",
      from: "client",
      to: "resolver",
      description: "Máy bạn gửi mọi câu hỏi cho resolver.",
    },
    ...ROWS.map(
      (id): SceneEdge => ({
        id: `r-${id}`,
        from: "resolver",
        to: id,
        dashed: id === "authority" && !state.authorityUp,
        tone: id === "authority" && !state.authorityUp ? "error" : undefined,
        description: `Resolver hỏi ${TITLES[id]} khi cần.`,
      }),
    ),
    ...(direct || fromAuthority
      ? [
          {
            id: "direct",
            from: "client",
            to: "authority",
            dashed: true,
            description: "Câu hỏi đi thẳng, không qua resolver.",
          } satisfies SceneEdge,
        ]
      : []),
  ];
  return {
    layout: "lanes",
    cardWidth: 190,
    lanes: ["Người hỏi", "Đi hỏi thay", "Giữ câu trả lời"],
    nodes,
    edges,
    flows: flow ? [flow] : [],
    narration:
      step?.text ??
      narrateRun(
        moment,
        `Chạy dig www.${ZONE} để xem một cái tên được dịch ra địa chỉ qua mấy tầng máy chủ.`,
      ),
  };
}

export default defineTool({
  id: "dns",
  title: "Mạng máy tính",
  order: 4.05,
  labs: [
    defineLab<DnsState>({
      id: "dns-resolution",
      title: "DNS nhiều tầng và bộ nhớ đệm",
      topic: "Mạng máy tính · Cây tên miền, resolver và TTL",
      description:
        "Tra một tên qua ba tầng máy chủ, đổi địa chỉ rồi xem vì sao người dùng vẫn vào nhầm máy cũ.",
      story: dnsStory,
      examples: [
        "dig www.example.com",
        "zone set www 203.0.113.20",
        "dig www.example.com",
        "dig @ns1.example.com www.example.com",
        "wait 5m",
        "dig www.example.com",
        "dig shop.example.com",
        "zone set shop 203.0.113.30 60",
        "dig shop.example.com",
        "wait 5m",
        "dig shop.example.com",
        "ns1 stop",
        "rndc flush",
        "dig www.example.com",
        "ns1 start",
        "dig www.example.com",
      ],
      initialState: initialDns,
      execute: runDns,
      project: (state, event) => ({
        state: applyDnsEvent(state, event),
        caption: LABELS[event.type] ?? event.type,
      }),
      summarize: (state) =>
        `Giây ${state.clock}, resolver nhớ ${state.cache.length} mục, máy bạn thấy ${state.answer ?? "chưa có gì"}`,
      scene: dnsScene,
      StateView: ({ state }) =>
        createElement(StateTable, {
          caption: "Bộ nhớ đệm của resolver",
          head: ["Tên", "Loại", "Giá trị", "Còn lại"],
          rows: state.cache.length
            ? state.cache.map(({ name, type, value, expires }) => [
                name,
                type,
                value,
                span(expires - state.clock),
              ])
            : [["Trống", "", "", ""]],
        }),
      lesson: {
        problem:
          "Bạn chuyển trang web sang máy mới và đổi bản ghi DNS. Máy bạn vào đúng, khách hàng vẫn vào máy cũ suốt năm phút.",
        observe:
          "Lần tra đầu tiên đi qua ba máy chủ. Lần sau chỉ đi một chặng. Nhìn dòng còn lại trong bộ nhớ đệm để biết khi nào nó hỏi lại.",
        steps: [
          "Chạy dig www.example.com hai lần. Lần thứ hai resolver trả lời ngay, và số TTL trong kết quả giảm dần theo thời gian.",
          "Chạy zone set www 203.0.113.20 rồi dig www.example.com. Kết quả vẫn là địa chỉ cũ.",
          "Chạy dig @ns1.example.com www.example.com để hỏi thẳng máy chủ gốc của miền. Hai kết quả khác nhau nghĩa là lỗi nằm ở bộ nhớ đệm.",
          "Chạy wait 5m rồi tra lại. Bản nhớ hết hạn, địa chỉ mới xuất hiện.",
          "Tra shop.example.com khi chưa tạo, rồi tạo bằng zone set shop 203.0.113.30 60 và tra lại. Resolver nhớ cả câu trả lời không có.",
          "Chạy ns1 stop. Tên còn trong bộ nhớ đệm vẫn dùng được, tên hết hạn thì nhận SERVFAIL. Chạy ns1 start để sửa.",
        ],
        explanation:
          "DNS chia cây tên miền cho nhiều người quản lý, và mỗi câu trả lời kèm một thời hạn dùng gọi là TTL. Bộ nhớ đệm giúp nó nhanh và chịu được sự cố, đổi lại thay đổi không tới mọi người cùng lúc. Trước khi chuyển máy, hãy hạ TTL sớm hơn ít nhất một lần TTL cũ.",
        limits: [
          "Lệnh zone, ns1 và wait chỉ có trong bài. Ngoài đời bạn sửa bản ghi ở nhà cung cấp DNS.",
          "Mỗi tầng vẽ một máy. Thực tế máy chủ gốc có 13 tên với rất nhiều máy, và một miền cần ít nhất hai máy chủ.",
          "Trình duyệt và hệ điều hành cũng có bộ nhớ đệm riêng. Bài chỉ vẽ của resolver, và bỏ qua DNSSEC, IPv6.",
          "Kết quả dig được lược bớt thời gian, mã số và phần phụ. Khi máy chủ không trả lời, resolver thật mất nhiều giây mới báo SERVFAIL, và một số resolver có thể trả tạm bản đã hết hạn.",
          "rndc là lệnh của BIND. Lệnh rndc dumpdb -cache thật ghi ra file thay vì in ra màn hình.",
        ],
        sources: [
          {
            label: "RFC 1034 · Khái niệm về tên miền",
            href: "https://www.rfc-editor.org/rfc/rfc1034.html",
          },
          {
            label: "RFC 2308 · Nhớ câu trả lời không tồn tại",
            href: "https://www.rfc-editor.org/rfc/rfc2308.html",
          },
          {
            label: "BIND 9 · Lệnh dig và rndc",
            href: "https://bind9.readthedocs.io/en/latest/manpages.html",
          },
        ],
        quiz: {
          question:
            "Bản ghi có TTL 86400 giây. Bạn cần chuyển máy tối thứ Sáu và muốn người dùng theo kịp trong một phút. Làm gì?",
          options: [
            "Tối thứ Sáu đổi cả IP lẫn TTL cùng lúc",
            "Hạ TTL xuống 60 từ trước đó hơn một ngày, tối thứ Sáu mới đổi IP",
            "Xóa bộ nhớ đệm trên máy mình",
          ],
          correct: 1,
          explanation:
            "Resolver đã nhớ bản cũ sẽ giữ nó đủ 86400 giây. Phải hạ TTL sớm để bản nhớ một ngày hết hạn trước giờ chuyển.",
        },
      },
    }),
  ],
});
