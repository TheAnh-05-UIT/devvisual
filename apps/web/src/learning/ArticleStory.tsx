import { StoryPlayer } from "../story/StoryPlayer";
import { registeredLabs } from "../visualization/tool-registry";
import type { ArticleScene } from "./article-text";

/** Scenes of a lab, played inside an article. */
export default function ArticleStory({ scene }: { scene: ArticleScene }) {
  return (
    <figure className="article-story">
      <StoryPlayer
        lab={registeredLabs.get(scene.lab)!}
        only={scene.scenes}
        label={scene.caption}
      />
      <figcaption>{scene.caption}</figcaption>
    </figure>
  );
}
