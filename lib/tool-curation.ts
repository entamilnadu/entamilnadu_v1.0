/** Primary discovery hides games and low value or overlapping utilities. */
export const PRIMARY_TOOL_HIDDEN_IDS = new Set([
  // Games have their own /games destination.
  "game-falling-blocks", "game-snake", "game-tic-tac-toe", "game-memory", "game-2048",
  "game-lights-out", "game-simon", "game-reaction", "game-number-guess", "game-rock-paper-scissors",
  // Remove the three requested CSV utilities from discovery.
  "csv-dedupe", "csv-html", "csv-transpose",
  // Common, phone-level utilities and formula-only widgets.
  "upper", "lower", "rectangle-area", "triangle-area", "circle-area", "percentage-change",
  "speed", "science-ohms-voltage", "science-molarity", "science-spring-energy",
  "science-hydrostatic-pressure", "c-f", "f-c", "calculator", "scientific", "stopwatch",
  // Keep the integrated image workflow focused; avoid one-result-per-operation clutter.
  "image-gray", "image-flip", "image-rotate", "image-crop", "image-resize",
  // rainwater-volume is the canonical rainwater calculator.
  "roof-harvest-volume",
]);

export function isPrimaryToolVisible(id: string): boolean {
  return !PRIMARY_TOOL_HIDDEN_IDS.has(id);
}

export const GAME_TOOL_IDS = [
  "game-snake", "game-falling-blocks", "game-tic-tac-toe", "game-memory", "game-2048",
  "game-lights-out", "game-simon", "game-reaction", "game-number-guess", "game-rock-paper-scissors",
] as const;
