/**
 * Building Facade
 * Where every apartment sits on the side of the building that has the stairwell.
 * Pure geometry only - building-view.js draws it.
 *
 * Measured from the 2025 building permit drawing (garmoshka, 1:100). The plans give
 * widths, window positions, balconies and floor levels. They have no side view, so
 * window heights are the usual ones, not measured.
 *
 * All numbers are metres. x runs from the wing's left wall; y is the level on the
 * drawing (0.00 = ground floor), going up.
 */

const Facade = (function() {
  const FLOOR_HEIGHT = 2.75;
  const LOWEST_LEVEL = -2.75;
  const WING = { width: 17.56, bottom: LOWEST_LEVEL, roof: 11, parapet: 11.25 };
  const STAIRS = { x: 7.32, width: 2.66 };

  // Which side each column of the "building" tab is on, seen from the stairwell side.
  // Swap the two if the even apartments are really on the right.
  const SIDES = ['left', 'right'];
  // A floor with one apartment: the drawing puts it right of the stairs (left is the shelter)
  const SINGLE_SIDE = 'right';

  const SPANS = {
    left: { x: 0, width: 7.32 },
    right: { x: 9.98, width: 7.58 }
  };
  const PLATE = { left: 2.92, right: 14.37, size: 1.15, y: 1.2 };

  // [from, to, kind] along the wall
  const RIGHT_WINDOWS = [[10.7, 11.71, 'window'], [12.67, 13.67, 'window'], [15.08, 17.16, 'window']];
  const LEFT_WINDOWS = [[0.39, 2.22, 'window'], [3.63, 4.64, 'window'], [5.59, 6.61, 'window']];
  // Floors 1-2 on the left were rebuilt with a door to the balcony
  const LEFT_WINDOWS_REBUILT = [[1.22, 1.82, 'small'], [3.69, 4.96, 'door'], [5.81, 6.62, 'window']];
  const OPENINGS = {
    window: { y: 0.95, height: 1.25 },
    small: { y: 1.55, height: 0.65 },
    door: { y: 0.05, height: 2.15 }
  };
  const BALCONY = { x: 2.07, width: 4.78, height: 1.1, floors: [1, 2, 3] };

  // The lowest floor, left of the stairs: half under the slope, with the shelter's window
  const BASEMENT = { x: SPANS.left.x, y: LOWEST_LEVEL, width: SPANS.left.width, height: FLOOR_HEIGHT };
  const SHELTER_WINDOW = { x: 5.85, y: LOWEST_LEVEL + 1.55, width: 0.82, height: 0.65 };

  /**
   * Level of a floor
   * @param {number} floor - Floor number, 0 = lowest
   * @returns {number} Level in metres
   */
  function levelOf(floor) {
    return LOWEST_LEVEL + floor * FLOOR_HEIGHT;
  }

  /**
   * Windows of one apartment
   * @param {string} side - left | right
   * @param {number} floor - Floor number
   * @returns {Array} [{ x, y, width, height, kind }]
   */
  function windowsOf(side, floor) {
    let openings = RIGHT_WINDOWS;
    if (side === 'left') openings = floor <= 2 ? LEFT_WINDOWS_REBUILT : LEFT_WINDOWS;

    return openings.map(([from, to, kind]) => ({
      kind,
      x: from,
      width: to - from,
      y: levelOf(floor) + OPENINGS[kind].y,
      height: OPENINGS[kind].height
    }));
  }

  /**
   * Place every apartment on the facade
   * @param {Array} floors - From SheetsAPI: [{ number, apartments: [numbers] }]
   * @returns {Array} [{ number, floor, side, x, y, width, height, windows, plate, balcony }]
   */
  function layout(floors) {
    return floors.flatMap(floor => floor.apartments.map((number, i) => {
      const side = floor.apartments.length === 1 ? SINGLE_SIDE : SIDES[i];
      const y = levelOf(floor.number);
      const hasBalcony = side === 'left' && BALCONY.floors.includes(floor.number);
      return {
        number,
        floor: floor.number,
        side,
        y,
        height: FLOOR_HEIGHT,
        ...SPANS[side],
        windows: windowsOf(side, floor.number),
        plate: { x: PLATE[side] - PLATE.size / 2, y: y + PLATE.y, width: PLATE.size, height: PLATE.size },
        balcony: hasBalcony ? { x: BALCONY.x, y, width: BALCONY.width, height: BALCONY.height } : null
      };
    }));
  }

  // The two wings next door step up and down the slope by exactly one floor.
  // Their windows are assumed to match this wing's.
  const NEIGHBOURS = [
    { x: -17.79, width: 17.79, step: FLOOR_HEIGHT },
    { x: 17.56, width: 17.83, step: -FLOOR_HEIGHT }
  ].map(wing => ({
    ...wing,
    windows: [0, 1, 2, 3, 4]
      .flatMap(floor => [...(floor > 0 ? windowsOf('left', floor) : []), ...windowsOf('right', floor)])
      .map(opening => ({ ...opening, x: opening.x + wing.x, y: opening.y + wing.step }))
  }));

  return {
    FLOOR_HEIGHT,
    WING,
    STAIRS,
    BASEMENT,
    SHELTER_WINDOW,
    NEIGHBOURS,
    layout
  };
})();

if (typeof module !== 'undefined') {
  module.exports = Facade;
}
