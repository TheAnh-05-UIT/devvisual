import { useNavigate } from "react-router-dom";
import { StoryPlayer } from "../story/StoryPlayer";
import { registeredLabs } from "../visualization/tool-registry";

const ID = "postgres-failover";

/** The best story of the site, ready to run. */
export default function HomeDemo() {
  const navigate = useNavigate();
  return (
    <StoryPlayer
      lab={registeredLabs.get(ID)!}
      start="Thử ngay"
      onPractice={() => void navigate(`/workspace/${ID}?mode=practice`)}
    />
  );
}
