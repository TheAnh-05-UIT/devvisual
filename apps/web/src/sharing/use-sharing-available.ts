import { useEffect, useState } from "react";
import { sharingAvailable } from "./share-client";

/** False until the API answers, so a site without it never offers sharing. */
export function useSharingAvailable() {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let current = true;
    void sharingAvailable().then((answer) => {
      if (current) setAvailable(answer);
    });
    return () => {
      current = false;
    };
  }, []);
  return available;
}
