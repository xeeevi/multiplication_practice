// Sizes in squares. Together they make space the puzzle: one line fits between two dots that are
// one empty square apart, and none fits between two dots that touch at a corner.
// The solver counts solutions with these same numbers, so changing one changes both.
export const DOT_R = 0.42
/** Drawn width of a line. */
export const LINE_W = 0.56
/** Closest the middle of a line can get to another colour's dot. */
export const DOT_GAP = 0.71
/** Closest the middles of two lines can get. */
export const LINE_GAP = 0.6
/** Closest the middle of a line can get to the edge of the board. */
export const WALL_GAP = 0.3
