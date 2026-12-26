import { StoryCover } from "../visualization/PictureStage";
import { playStory } from "../visualization/story-frames";
import { registeredLabs } from "../visualization/tool-registry";
import type { LabState, Moment } from "../visualization/tool-module";

const moments = new Map<string, Moment<LabState>>();

function coverMoment(id: string) {
  const known = moments.get(id);
  if (known) return known;
  const lab = registeredLabs.get(id)!;
  const { scene, frame } = lab.story!.cover;
  const { moment } = playStory(lab)[scene]!.frames.at(frame)!;
  moments.set(id, moment);
  return moment;
}

/** The telling moment of a lab, drawn by its simulator. */
export default function LabCover({ lab }: { lab: string }) {
  return (
    <StoryCover
      story={registeredLabs.get(lab)!.story!}
      moment={coverMoment(lab)}
    />
  );
}
