import { Words } from "../../visualization/picture-kit";
import { fitText } from "../../visualization/picture-stage-context";
import { GIT_LESSON_PATHS, type GitRepository } from "./git-repository";

type Files = GitRepository["workingTree"];

/** The two sides that a conflict leaves in a file. */
function sides(text: string) {
  const lines = text.split("\n");
  return lines.length > 4 ? ([lines[1]!, lines[3]!] as const) : null;
}

/** A sheet of paper with one yellow line for each file. The origin is its
 * middle. A conflict puts two red lines on top of each other. */
export function GitSheet({
  files,
  w,
  h,
  named,
  size = 18,
}: {
  files: Files;
  w: number;
  h: number;
  /** Shows the names of the files. */
  named?: boolean;
  size?: number;
}) {
  const present = GIT_LESSON_PATHS.filter((path) => files[path] !== undefined);
  const fold = Math.min(22, w / 6);
  const room = (h - 10) / Math.max(present.length, 1);
  const label = named ? 19 : 0;
  const bar = Math.min(room - label - 3, size + 26);
  const drop = present.length === 1 ? (room - label - bar) / 2 : 0;
  return (
    <g>
      <path
        className="pic-shade"
        transform="translate(4 5)"
        d={`M${-w / 2} ${-h / 2}H${w / 2 - fold}L${w / 2} ${-h / 2 + fold}V${h / 2}H${-w / 2}Z`}
      />
      <path
        d={`M${-w / 2} ${-h / 2}H${w / 2 - fold}L${w / 2} ${-h / 2 + fold}V${h / 2}H${-w / 2}Z`}
        fill="var(--box)"
      />
      <path
        d={`M${w / 2 - fold} ${-h / 2}V${-h / 2 + fold}H${w / 2}Z`}
        fill="var(--off)"
      />
      {present.map((path, index) => {
        const text = files[path]!;
        const clash = sides(text);
        const top = -h / 2 + 5 + index * room + drop;
        const left = -w / 2 + 9;
        const width = w - 18;
        const middle = top + label + bar / 2;
        return (
          <g key={path}>
            {named && (
              <Words
                x={left + 2}
                y={top - drop + 14}
                size={14}
                weight={600}
                tone={clash ? "bad" : "soft"}
              >
                {path}
              </Words>
            )}
            {(clash ?? [text]).map((line, side) => (
              <g
                key={side}
                transform={
                  clash
                    ? `translate(${side * 10} ${(side - 0.5) * bar * 0.72 + 3}) rotate(${side ? 3 : -3} ${left + width / 2} ${middle})`
                    : undefined
                }
              >
                <rect
                  x={left}
                  y={middle - bar / 2}
                  width={clash ? width - 10 : width}
                  height={bar}
                  rx={5}
                  fill="var(--slip)"
                  stroke={clash ? "var(--error)" : "var(--slip-line)"}
                  strokeWidth={clash ? 3 : 1.5}
                />
                <Words
                  x={left + 9}
                  y={middle + size * 0.36}
                  size={size}
                  weight={700}
                  tone="slip"
                >
                  {fitText(line, size, width - (clash ? 28 : 18))}
                </Words>
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}
