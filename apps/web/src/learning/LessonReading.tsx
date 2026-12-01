import { Link } from "react-router-dom";
import type {
  AssessmentScenario,
  ConceptCheck,
  CourseSource,
  TheoryLesson,
} from "./course-lessons";

export function LessonSources({
  sources,
}: {
  sources: readonly CourseSource[];
}) {
  return (
    <section className="reader-section">
      <h2>Đọc thêm</h2>
      <ul>
        {sources.map(({ label, href }) => (
          <li key={href}>
            <a href={href}>{label}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function QuickCheck({ check }: { check: ConceptCheck }) {
  return (
    <section className="reader-section">
      <details className="learning-card lesson-check">
        <summary>Kiểm tra nhanh</summary>
        <p>{check.prompt}</p>
        <details>
          <summary>Xem giải thích</summary>
          <p>{check.explanation}</p>
        </details>
      </details>
    </section>
  );
}

export function TheoryContent({ lesson }: { lesson: TheoryLesson }) {
  return (
    <>
      {lesson.sections.map((section) => (
        <section className="reader-section" key={section.title}>
          <h2>{section.title}</h2>
          <p>{section.text}</p>
          {section.code && (
            <pre className="lesson-code">
              <code>{section.code}</code>
            </pre>
          )}
        </section>
      ))}
      {lesson.comparison && (
        <div className="lesson-diagrams">
          {lesson.comparison.map(({ title, layers }) => (
            <figure
              className="learning-card lesson-layers"
              key={title}
              aria-label={title}
            >
              <figcaption>{title}</figcaption>
              <dl>
                {layers.map(({ label, note }) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{note}</dd>
                  </div>
                ))}
              </dl>
            </figure>
          ))}
        </div>
      )}
      {lesson.flow && (
        <figure
          className="learning-card lesson-flow"
          aria-labelledby="lesson-flow-title"
        >
          <figcaption id="lesson-flow-title">{lesson.flow.title}</figcaption>
          <ol>
            {lesson.flow.steps.map(({ title, text }) => (
              <li key={title}>
                <details>
                  <summary>{title}</summary>
                  <p>{text}</p>
                </details>
              </li>
            ))}
          </ol>
        </figure>
      )}
      <QuickCheck check={lesson.check} />
    </>
  );
}

export type ScenarioAttempt = Readonly<{
  choice?: number;
  reason?: number;
  submitted?: boolean;
}>;

export function ScenarioCheck({
  scenario,
  retryTo,
  attempt = {},
  update,
}: {
  scenario: AssessmentScenario;
  retryTo: string;
  attempt?: ScenarioAttempt;
  update: (attempt: ScenarioAttempt) => void;
}) {
  const headingId = `scenario-${scenario.id}`;
  const correct =
    attempt.choice === scenario.choices.correct &&
    attempt.reason === scenario.reasons.correct;

  return (
    <form
      className="learning-card lesson-scenario"
      aria-labelledby={headingId}
      onSubmit={(event) => {
        event.preventDefault();
        update({ ...attempt, submitted: true });
      }}
      onReset={(event) => {
        event.preventDefault();
        update({});
        event.currentTarget.querySelector("input")?.focus();
      }}
    >
      <h2 id={headingId}>{scenario.title}</h2>
      <p>{scenario.evidence}</p>
      {(
        [
          ["choice", scenario.prompt, scenario.choices.items],
          ["reason", "Vì sao?", scenario.reasons.items],
        ] as const
      ).map(([name, prompt, options]) => (
        <fieldset key={name}>
          <legend>{prompt}</legend>
          {options.map((option, index) => (
            <label key={option}>
              <input
                type="radio"
                name={name}
                value={index}
                required
                checked={attempt[name] === index}
                onChange={() =>
                  update({ ...attempt, [name]: index, submitted: false })
                }
              />
              <span>{option}</span>
            </label>
          ))}
        </fieldset>
      ))}
      <div className="lesson-scenario-actions">
        <button type="submit" className="learning-button">
          Kiểm tra câu trả lời
        </button>
        {attempt.submitted && (
          <button type="reset" className="learning-button lesson-retry">
            Làm lại
          </button>
        )}
      </div>
      <p className="lesson-answer" role="status">
        {attempt.submitted &&
          (correct ? "Chính xác. " : "Cần xem lại. ") + scenario.explanation}
      </p>
      {attempt.submitted && (
        <>
          <p>
            Khi thử lại, so sánh kết quả lệnh với trạng thái trong bảng mô
            phỏng.
          </p>
          <Link className="learning-link" to={retryTo}>
            Thử lại tình huống trong mô phỏng
          </Link>
        </>
      )}
    </form>
  );
}
