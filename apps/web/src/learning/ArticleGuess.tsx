import { Check } from "lucide-react";
import { useId, useState } from "react";
import type { ArticleGuess as Guess } from "./article-text";

/** A question before the answer. A wrong guess is only the way there. */
export function ArticleGuess({ guess }: { guess: Guess }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const question = useId();
  return (
    <section className="article-guess" aria-labelledby={question}>
      <p id={question}>{guess.question}</p>
      <div>
        {guess.options.map((option, index) => (
          <button
            type="button"
            key={option}
            aria-pressed={chosen === index}
            data-correct={
              (chosen !== null && index === guess.correct) || undefined
            }
            onClick={() => setChosen(index)}
          >
            {option}
            {chosen !== null && index === guess.correct && (
              <Check size={18} aria-label="đáp án" />
            )}
          </button>
        ))}
      </div>
      <p role="status">
        {chosen !== null && (
          <>
            <strong>
              {chosen === guess.correct ? "Đúng rồi." : "Chưa phải."}
            </strong>{" "}
            {guess.answer}
          </>
        )}
      </p>
    </section>
  );
}
