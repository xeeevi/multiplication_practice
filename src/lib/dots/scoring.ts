/** Points for a solved level: more for later stages, and half as much again if no line was removed. */
export function levelPoints(stage: number, clean: boolean): number {
  return (stage + 1) * (clean ? 15 : 10)
}
