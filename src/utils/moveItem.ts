// the ids with one moved `step` places (-1 left, 1 right), as a screen reader moves a profile photo
export const moveItem = (ids: string[], id: string, step: number) => {
  const from = ids.indexOf(id);
  const to = from + step;
  if (from === -1 || to < 0 || to >= ids.length) return ids;
  const moved = ids.filter((item) => item !== id);
  moved.splice(to, 0, id);
  return moved;
};
