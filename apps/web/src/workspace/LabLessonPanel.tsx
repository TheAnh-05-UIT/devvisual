import { BookOpen } from "lucide-react";
import { useId, useState } from "react";
import type { LabLesson, LabQuiz } from "../visualization/tool-module";

function Quiz({ quiz }: { quiz: LabQuiz }) {
  const id = useId();
  const [choice, setChoice] = useState<number | null>(null);
  return (
    <fieldset className="lab-quiz">
      <legend>{quiz.question}</legend>
      {quiz.options.map((option, index) => (
        <label key={option}>
          <input
            type="radio"
            name={id}
            checked={choice === index}
            onChange={() => setChoice(index)}
          />
          <span>{option}</span>
        </label>
      ))}
      <p aria-live="polite">
        {choice !== null &&
          `${choice === quiz.correct ? "Đúng." : "Chưa đúng."} ${quiz.explanation}`}
      </p>
    </fieldset>
  );
}

/** Every lab follows the same order: problem, observe, try, explain, check. */
export function LabLessonPanel({ lesson }: { lesson: LabLesson }) {
  return (
    <section className="lab-panel lab-lesson" aria-labelledby="guide-title">
      <header className="lab-panel-header">
        <h2 id="guide-title">
          <BookOpen size={18} aria-hidden="true" /> Bài học
        </h2>
      </header>
      <div className="lab-lesson-body">
        <section>
          <h3>Vấn đề</h3>
          <p>{lesson.problem}</p>
          <h3>Quan sát</h3>
          <p>{lesson.observe}</p>
        </section>
        <section>
          <h3>Tự thử</h3>
          <ol className="lab-lesson-steps">
            {lesson.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
        <section>
          <h3>Giải thích</h3>
          <p>{lesson.explanation}</p>
          <h4>Mô phỏng khác thật ở đâu</h4>
          <ul>
            {lesson.limits.map((limit) => (
              <li key={limit}>{limit}</li>
            ))}
          </ul>
          <h4>Nguồn</h4>
          <ul>
            {lesson.sources.map(({ label, href }) => (
              <li key={href}>
                <a href={href}>{label}</a>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3>Câu hỏi kiểm tra</h3>
          <Quiz quiz={lesson.quiz} />
        </section>
      </div>
    </section>
  );
}
