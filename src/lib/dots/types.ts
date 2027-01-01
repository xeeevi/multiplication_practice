/** Positions are in squares: the middle of the top-left square is (0.5, 0.5). */
export interface Dot {
  x: number
  y: number
  color: number
}

export interface Puzzle {
  /** The board is n × n squares. */
  n: number
  /** Two per colour: dots 2k and 2k + 1 have colour k. */
  dots: Dot[]
  /** For each colour, the square centres its line goes through, dot to dot. */
  solution: [number, number][][]
}

export type Difficulty = 'easy' | 'medium' | 'hard'
