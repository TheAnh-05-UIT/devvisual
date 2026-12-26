import { useState } from "react";
import type { Scene } from "./scene";
import { SceneDiagram } from "./SceneDiagram";
import { describeScene } from "./scene-text";
import "./visualization.css";

export function SceneStage({
  scene,
  stepKey,
  caption,
  detail,
  duration,
  onRun,
}: {
  scene: Scene;
  stepKey: string;
  caption: string;
  detail: string;
  duration: number;
  onRun: (command: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const node = scene.nodes.find(({ id }) => id === selected);

  return (
    <section className="scene-stage" aria-labelledby="scene-title">
      <h2 className="visually-hidden" id="scene-title">
        Sơ đồ hệ thống
      </h2>
      <SceneDiagram
        scene={scene}
        stepKey={stepKey}
        duration={duration}
        selected={node ? selected : null}
        onSelect={setSelected}
      />
      <div className="scene-notes console">
        {node ? (
          <div className="scene-detail">
            <h3>
              {node.title} <span data-tone={node.tone}>{node.status}</span>
            </h3>
            <p>{node.explanation}</p>
            {node.actions && node.actions.length > 0 && (
              <div className="scene-actions">
                {node.actions.map(({ label, command }) => (
                  <button
                    type="button"
                    key={command}
                    title={command}
                    onClick={() => onRun(command)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            {node.facts && node.facts.length > 0 && (
              <dl>
                {node.facts.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        ) : (
          <div className="scene-detail">
            <h3>
              {caption} <small>{detail}</small>
            </h3>
            <p>{scene.narration}</p>
          </div>
        )}
      </div>
      <details className="scene-text">
        <summary>Mô tả sơ đồ bằng chữ</summary>
        <p>{scene.narration}</p>
        <ul>
          {describeScene(scene).map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}
