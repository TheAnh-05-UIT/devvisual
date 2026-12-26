/** Each container keeps its place on the belt while others come and go. */
export function placesOf(containers: readonly { id: string }[]) {
  const taken: string[] = [];
  for (const { id } of containers) {
    let index = (Number(id.slice(1)) - 1) % 4;
    while (taken[index]) index = (index + 1) % 4;
    taken[index] = id;
  }
  return taken;
}
