import { Link } from "react-router-dom";
import { registeredLabs } from "../visualization/tool-registry";
import LabCover from "./LabCover";
import "./cards.css";

export type LabCard = Readonly<{
  id: string;
  /** Name of the tool or the topic. It comes second to the question. */
  note: string;
}>;

/** Labs to pick from: a picture, the question it answers, then the topic. */
export default function LabCards({ labs }: { labs: readonly LabCard[] }) {
  return (
    <ul className="cards" role="list">
      {labs.map(({ id, note }) => (
        <li key={id}>
          <LabCover lab={id} />
          <Link to={`/workspace/${id}`}>
            {registeredLabs.get(id)!.story!.question} <small>{note}</small>
          </Link>
        </li>
      ))}
    </ul>
  );
}
