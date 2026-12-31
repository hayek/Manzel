/**
 * Facade Scene
 * Draws the building and its surroundings as SVG markup (geometry from facade.js).
 * Pure functions that return strings - building-view.js puts them on the page.
 *
 * Colours are CSS variables (--facade-*), so day and night follow the site's theme
 * without drawing again. --facade-night is 0 by day and 1 at night.
 *
 * Real, from the permit drawing: walls, floors, windows, balconies, stairwell, the wings'
 * steps. Decoration: trees, shutters, laundry, water tanks, air conditioners, terrace.
 */

const FacadeScene = (function() {
  const UNIT = 20; // SVG units per metre (tiny units make browsers round text badly)

  // What the picture shows, in metres. Wide enough for all three wings; the page crops
  // the sides on narrow screens, so this wing always stays in the middle.
  const VIEW = { left: Facade.WING.width / 2 - 29, width: 58, top: 15.6, bottom: -5.8 };
  const VIEW_BOX = `0 0 ${VIEW.width * UNIT} ${(VIEW.top - VIEW.bottom) * UNIT}`;

  const { WING, STAIRS, FLOOR_HEIGHT } = Facade;
  const WALL_HEIGHT = WING.parapet - WING.bottom;
  const STAIRS_END = STAIRS.x + STAIRS.width;
  const DOOR = { x: STAIRS.x + 0.63, width: 1.4 };

  // The slope: uphill street on the left, down to the entrance, then on to Allenby
  const SLOPE = [[-21, 1.4], [-17.8, 0.4], [0, -0.15], [6.9, -2.75], [17.6, -2.75], [22.5, -5], [38, -5.6]];

  // ---- SVG in metres (y = level, going up) ----

  const round = number => Number(number.toFixed(2));
  const toX = x => round((x - VIEW.left) * UNIT);
  const toY = y => round((VIEW.top - y) * UNIT);
  const attrs = (values = {}) => Object.keys(values).map(name => ` ${name}="${values[name]}"`).join('');

  /** Rectangle; y is the bottom edge */
  const rect = (x, y, width, height, values) =>
    `<rect x="${toX(x)}" y="${toY(y + height)}" width="${round(width * UNIT)}" height="${round(height * UNIT)}"${attrs(values)}/>`;
  const line = (x1, y1, x2, y2, values) =>
    `<line x1="${toX(x1)}" y1="${toY(y1)}" x2="${toX(x2)}" y2="${toY(y2)}"${attrs(values)}/>`;
  const polygon = (points, values) =>
    `<polygon points="${points.map(([x, y]) => `${toX(x)},${toY(y)}`).join(' ')}"${attrs(values)}/>`;
  const ellipse = (x, y, rx, ry, values) =>
    `<ellipse cx="${toX(x)}" cy="${toY(y)}" rx="${round(rx * UNIT)}" ry="${round(ry * UNIT)}"${attrs(values)}/>`;
  const circle = (x, y, r, values) => ellipse(x, y, r, r, values);
  /** Path with absolute "x y" pairs in metres (M, L, Q and Z only) */
  const path = (d, values) =>
    `<path d="${d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (match, x, y) => `${toX(Number(x))} ${toY(Number(y))}`)}"${attrs(values)}/>`;
  const text = (x, y, content, values) =>
    `<text x="${toX(x)}" y="${toY(y)}"${attrs(values)}>${escape(content)}</text>`;
  const escape = content => String(content).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ---- Colours ----

  const fill = (name, opacity) => ({ style: `fill:var(--facade-${name})${opacity === undefined ? '' : `;opacity:${opacity}`}` });
  const stroke = (name, width, opacity = 1) => ({ style: `fill:none;stroke:var(--facade-${name});stroke-width:${width};opacity:${opacity}` });
  const url = id => ({ fill: `url(#facade-${id})` });
  const strength = amount => `calc(var(--facade-shadow-strength) * ${amount})`;
  const shadow = (amount = 1) => fill('shadow', strength(amount));
  const onlyAtNight = 'opacity:var(--facade-night)';
  const onlyByDay = 'opacity:calc(1 - var(--facade-night))';

  /** Repeatable "random" numbers, so trees and stars look the same on every visit */
  function random(seed) {
    let state = seed;
    return () => (state = (state * 16807) % 2147483647) / 2147483647;
  }

  /**
   * Gradients, blurs and the stone pattern
   * @returns {string} SVG markup
   */
  function definitions() {
    const gradient = (id, stops, direction = 'x2="0" y2="1"') =>
      `<linearGradient id="facade-${id}" x1="0" y1="0" ${direction}>${stops.map((style, i) => `<stop offset="${i / (stops.length - 1)}" style="${style}"/>`).join('')}</linearGradient>`;
    const colour = name => `stop-color:var(--facade-${name})`;
    const fade = amount => [`${colour('shadow')};stop-opacity:${strength(amount)}`, `${colour('shadow')};stop-opacity:0`];
    const blur = (id, size) => `<filter id="facade-${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${size}"/></filter>`;
    const stone = (x, y, width, opacity) => `<rect x="${x}" y="${y}" width="${width}" height="11" rx="2.5" style="fill:var(--facade-stone)" opacity="${opacity}"/>`;

    return '<defs>'
      + gradient('sky', [colour('sky'), colour('sky-middle'), colour('sky-low')])
      + gradient('wall', [colour('wall'), colour('wall-low')])
      + gradient('tower', [colour('tower'), colour('tower-side')], 'x2="1" y2="0"')
      + gradient('neighbour', [colour('neighbour'), colour('neighbour-low')])
      + gradient('glass', [colour('glass'), colour('glass-low')])
      + gradient('grass', [colour('grass'), colour('grass-low')])
      + gradient('lit', ['stop-color:#FFF0BF', 'stop-color:#FFCB5C', 'stop-color:#F5A53A'])
      + gradient('shade-side', fade(1.5), 'x2="1" y2="0"')
      + gradient('shade-down', fade(1.4))
      + blur('glow', 7)
      + blur('soft', 2.4)
      + '<pattern id="facade-stones" width="46" height="26" patternUnits="userSpaceOnUse"><rect width="46" height="26" style="fill:var(--facade-stone-gap)"/>'
      + stone(1, 1, 25, 1) + stone(28, 1, 17, 0.86) + stone(-9, 14, 22, 0.92) + stone(15, 14, 20, 1) + stone(37, 14, 22, 0.92)
      + '</pattern>'
      + '</defs>';
  }

  // ---- Pieces ----

  /**
   * Draw a roller shutter: a panel with slats
   * @returns {string} SVG markup
   */
  function drawShutter(x, y, width, height) {
    let slats = '';
    for (let slat = 0.1; slat < height; slat += 0.12) slats += `M${round(x)} ${round(y + slat)} L${round(x + width)} ${round(y + slat)} `;
    return rect(x, y, width, height, { class: 'facade__shutter', ...fill('shutter') }) + path(slats, stroke('shadow', 0.8, 0.22));
  }

  /**
   * Draw one window
   * @param {Object} opening - { kind, x, y, width, height }
   * @param {Object} [options] - { lit, shutter: how far the shutter is down, 0-1 }
   * @returns {string} SVG markup
   */
  function drawWindow(opening, { lit = false, shutter = 0 } = {}) {
    const { kind, x, y, width, height } = opening;
    const top = y + height;
    let markup = rect(x - 0.1, y - 0.1, width + 0.2, height + 0.2, fill('frame')) + rect(x, y, width, height, url('glass'));

    if (lit) {
      const curtain = (edge, side) => path(
        `M${edge} ${top} L${edge + side * width * 0.3} ${top} Q${edge + side * width * 0.24} ${y + height * 0.4} ${edge + side * width * 0.12} ${y} L${edge} ${y} Z`,
        { fill: '#FFF7DF', opacity: 0.75 }
      );
      markup += '<g class="facade__light">'
        + rect(x - 0.3, y - 0.35, width + 0.6, height + 0.7, { fill: '#FFB74A', filter: 'url(#facade-glow)', style: 'opacity:calc(var(--facade-night) * .5)' })
        + rect(x, y, width, height, url('lit')) + curtain(x, 1) + curtain(x + width, -1)
        + '</g>';
    } else {
      markup += polygon(
        [[x + width * 0.15, y], [x + width * 0.5, y], [x + width * 0.85, top], [x + width * 0.5, top]],
        { fill: '#FFF', style: 'opacity:calc((1 - var(--facade-night)) * .16)' }
      );
      if (shutter && kind !== 'small') markup += drawShutter(x, top - height * shutter, width, height * shutter);
    }

    markup += rect(x, top - 0.12, width, 0.12, fill('shadow', 0.3));
    if (kind !== 'small') markup += rect(x + width / 2 - 0.04, y, 0.08, height, fill('frame'));
    if (kind !== 'door') markup += rect(x - 0.14, y - 0.32, width + 0.28, 0.12, shadow(0.8)) + rect(x - 0.18, y - 0.2, width + 0.36, 0.12, fill('slab'));
    return markup;
  }

  /**
   * Draw a balcony with its railing, plants and sometimes laundry
   * @param {Object} balcony - { x, y, width }
   * @param {number} floor - Floor number, picks what stands on it
   * @returns {string} SVG markup
   */
  function drawBalcony(balcony, floor) {
    const { x, y, width } = balcony;
    const plant = (at, size) => [[-0.2, 0.5, 2], [0, 0.7, 0], [0.2, 0.52, 2], [-0.08, 0.4, 1], [0.12, 0.36, 1]]
      .map(([dx, dy, shade]) => ellipse(at + dx * size, y + 0.25 + dy * size, 0.17 * size, 0.2 * size, fill(`tree-${shade + 1}`))).join('')
      + rect(at - 0.16, y + 0.1, 0.32, 0.28, { fill: '#B4643F' });

    let markup = rect(x + 0.2, y - 0.95, width + 0.1, 0.8, url('shade-down')) + plant(x + 0.4, 1.05);
    if (floor === 2) markup += plant(x + 1, 0.8);
    if (floor === 3) markup += plant(x + 4.35, 1);

    markup += rect(x - 0.06, y - 0.14, width + 0.12, 0.24, fill('slab'));
    for (let bar = x + 0.08; bar < x + width; bar += 0.165) markup += rect(bar, y + 0.1, 0.035, 0.95, fill('rail'));
    markup += rect(x - 0.04, y + 1.02, width + 0.08, 0.08, fill('rail'));
    if (floor === 1) {
      markup += `<g style="opacity:calc(1 - var(--facade-night) * .45)">${['#D7E3EA', '#7FA8C9', '#F0EFEA', '#E3B96B']
        .map((colour, i) => rect(x + 1.9 + i * 0.62, y + 0.53 - (i % 2) * 0.15, 0.5, 0.55 + (i % 2) * 0.15, { fill: colour, rx: 1.5 })).join('')}</g>`;
    }
    return markup;
  }

  /**
   * Draw a pine tree
   * @param {number} x - Trunk position
   * @param {number} y - Ground level
   * @param {number} height - Height in metres
   * @param {number} seed - Shape of the crown
   * @returns {string} SVG markup
   */
  function drawPine(x, y, height, seed) {
    const next = random(seed);
    let markup = path(
      `M${round(x - 0.2)} ${round(y - 0.3)} Q${round(x + 0.1)} ${round(y + height * 0.4)} ${round(x + 0.1)} ${round(y + height * 0.72)} L${round(x + 0.3)} ${round(y + height * 0.72)} Q${round(x + 0.4)} ${round(y + height * 0.35)} ${round(x + 0.25)} ${round(y - 0.3)} Z`,
      fill('trunk')
    );
    for (let i = 0; i < 26; i++) {
      const up = i / 26;
      markup += ellipse(
        x + 0.2 + (next() - 0.5) * height * 0.62 * (1 - Math.abs(up - 0.35) * 0.9),
        y + height * (0.46 + up * 0.5),
        height * (0.085 + next() * 0.06),
        height * (0.045 + next() * 0.035),
        fill(`tree-${up > 0.6 && next() > 0.35 ? 3 : 1 + Math.floor(next() * 2)}`)
      );
    }
    return markup;
  }

  /**
   * Draw a bush
   * @returns {string} SVG markup
   */
  function drawBush(x, y, size, seed) {
    const next = random(seed);
    let markup = ellipse(x, y - 0.05, 1.1 * size, 0.16, shadow());
    for (let i = 0; i < 9; i++) {
      markup += ellipse(x + (next() - 0.5) * 1.7 * size, y + 0.15 + next() * 0.55 * size, 0.36 * size, 0.3 * size, fill(`tree-${1 + Math.floor(next() * 3)}`));
    }
    return markup;
  }

  /**
   * Draw a solar water tank on the roof
   * @returns {string} SVG markup
   */
  function drawTank(x) {
    const roof = 11.3;
    return rect(x - 0.1, 11.2, 0.08, 1, fill('rail')) + rect(x + 1.15, 11.2, 0.08, 0.6, fill('rail'))
      + polygon([[x + 0.1, roof], [x + 1.6, roof], [x + 1.05, 12.25], [x - 0.1, 12.25]], fill('panel'))
      + line(x + 0.55, roof, x + 0.3, 12.25, { stroke: '#7F9DBB', 'stroke-width': 0.8 })
      + line(x + 1.05, roof, x + 0.65, 12.25, { stroke: '#7F9DBB', 'stroke-width': 0.8 })
      + rect(x - 0.35, 12.2, 1.7, 0.55, { rx: 5, ...fill('tank') })
      + rect(x - 0.3, 12.24, 1.6, 0.16, fill('shadow', 0.16));
  }

  /**
   * Draw the outdoor unit of an air conditioner
   * @returns {string} SVG markup
   */
  function drawAirConditioner(x, y) {
    const blade = { style: 'stroke:var(--facade-tank);stroke-width:.8' };
    return rect(x + 0.06, y - 0.1, 0.78, 0.56, shadow()) + rect(x, y, 0.78, 0.56, { rx: 1.5, ...fill('machine') })
      + circle(x + 0.3, y + 0.28, 0.21, fill('rail', 0.55))
      + line(x + 0.16, y + 0.14, x + 0.44, y + 0.42, blade) + line(x + 0.16, y + 0.42, x + 0.44, y + 0.14, blade)
      + [0.14, 0.28, 0.42].map(dy => line(x + 0.57, y + dy, x + 0.72, y + dy, stroke('rail', 0.8, 0.6))).join('');
  }

  /**
   * Draw a wing next door: same windows, always dark
   * @param {Object} wing - Entry from Facade.NEIGHBOURS
   * @returns {string} SVG markup
   */
  function drawNeighbour(wing) {
    const bottom = WING.bottom + wing.step;
    let markup = rect(wing.x, bottom, wing.width, WALL_HEIGHT, url('neighbour'))
      + rect(wing.x + STAIRS.x, bottom, STAIRS.width, WALL_HEIGHT, fill('neighbour'))
      + rect(wing.x + STAIRS_END, bottom, 0.5, WALL_HEIGHT, url('shade-side'));
    for (let level = 1; level < 6; level++) {
      markup += rect(wing.x, bottom + level * FLOOR_HEIGHT - 0.06, wing.width, 0.1, fill('slab', 0.3));
    }
    wing.windows.forEach(({ x, y, width, height }) => {
      markup += rect(x - 0.1, y - 0.1, width + 0.2, height + 0.2, fill('neighbour-low')) + rect(x, y, width, height, url('glass'));
    });
    return markup + rect(wing.x - 0.1, bottom + 13.8, wing.width + 0.2, 0.28, fill('slab', 0.7));
  }

  /**
   * Draw the sky by day (clouds) and at night (stars, moon); the theme decides which one shows
   * @returns {string} SVG markup
   */
  function drawSky() {
    const next = random(1301);
    let stars = '';
    for (let i = 0; i < 46; i++) {
      stars += circle(-20 + next() * 58, 7 + next() * 8.4, 0.04 + next() * 0.045, { fill: '#FFF', opacity: round(0.35 + next() * 0.6) });
    }
    const cloud = (x, y, size) => `<g filter="url(#facade-soft)" opacity=".85">${[[0, 0, 2.6, 0.5], [-0.7, 0.4, 1.2, 0.6], [0.8, 0.3, 1, 0.45]]
      .map(([dx, dy, rx, ry]) => ellipse(x + dx * size, y + dy * size, rx * size, ry * size, { fill: '#FFF' })).join('')}</g>`;

    return rect(-21, -7, 60, 23, url('sky'))
      + `<g style="${onlyAtNight}">${stars}${circle(24.5, 12.7, 2.6, { fill: '#F4F1DF', opacity: 0.12, filter: 'url(#facade-glow)' })}${circle(24.5, 12.7, 0.95, { fill: '#F4F1DF' })}</g>`
      + `<g style="${onlyByDay}">${cloud(23, 13.2, 1)}${cloud(30, 11.6, 1.3)}${cloud(4, 14.4, 0.9)}</g>`
      + path('M-21 5 Q-10 7.6 2 6.2 Q16 5 24 6.4 Q32 7.3 38 5.6 L38 -4 L-21 -4 Z', fill('hill'));
  }

  // ---- Public: the three layers ----

  /**
   * Everything behind the apartments: sky, wings next door, roof and walls
   * @returns {string} SVG markup
   */
  function background() {
    let markup = definitions() + drawSky() + Facade.NEIGHBOURS.map(drawNeighbour).join('');

    markup += [1, 3.6, 11.3, 13.9].map(drawTank).join('')
      + path('M16.6 11.2 L16.6 13.6 M16.1 13.4 L17.1 13.4 M16.2 13 L17 13 M16.3 12.6 L16.9 12.6', stroke('rail', 1.3));

    markup += rect(WING.width, WING.bottom, 0.55, 11.2, url('shade-side'))
      + rect(0, WING.bottom, WING.width, WALL_HEIGHT, url('wall'))
      + rect(0, WING.bottom, 0.9, WALL_HEIGHT, { ...url('shade-side'), opacity: 0.8 })
      + rect(-0.12, WING.roof, WING.width + 0.24, 0.3, fill('slab'))
      + rect(0, WING.roof - 0.35, WING.width, 0.35, url('shade-down'));
    for (let level = WING.bottom + FLOOR_HEIGHT; level < WING.roof; level += FLOOR_HEIGHT) {
      markup += rect(0, level - 0.2, WING.width, 0.1, shadow(0.45)) + rect(0, level - 0.1, WING.width, 0.16, fill('slab', 0.85));
      if (level !== 5.5) markup += drawAirConditioner(11.83, level + 0.32);
    }
    return markup + drawAirConditioner(11.83, WING.bottom + 0.32) + drawWindow({ ...Facade.SHELTER_WINDOW, kind: 'small' });
  }

  /**
   * One apartment: windows, balcony and its number on a sign
   * @param {Object} place - Entry from Facade.layout()
   * @param {Object} state - { paid, owes }
   * @returns {string} SVG markup
   */
  function apartment(place, { paid, owes }) {
    const shutters = [0.28, 0.5, 0.18, 0.7, 0.38];
    const { x, y, width, height } = place.plate;
    const edge = 0.09;

    return rect(place.x, place.y, place.width, place.height, { fill: 'transparent' })
      + place.windows.map((opening, i) => drawWindow(opening, { lit: paid, shutter: shutters[(place.number * 3 + i * 2) % 5] })).join('')
      + (place.balcony ? drawBalcony(place.balcony, place.floor) : '')
      // Outline and tint when picked; the sign goes on top so its colour stays true
      + rect(place.x + 0.06, place.y + 0.06, place.width - 0.12, place.height - 0.12, { class: 'facade__area' })
      + rect(x + 0.05, y - 0.1, width, height, { rx: 4, ...shadow() })
      + rect(x, y, width, height, { class: `facade__sign${owes ? ' facade__sign--debt' : ''}`, rx: 4 })
      + rect(x + edge, y + edge, width - edge * 2, height - edge * 2, { class: 'facade__sign-edge', rx: 2.6 })
      + text(x + width / 2, y + height / 2, place.number, { class: 'facade__number', 'text-anchor': 'middle', 'dominant-baseline': 'central' });
  }

  /**
   * Everything in front of the apartments: stairwell, trees, slope, terrace and street sign
   * @param {string} street - Name on the street sign
   * @returns {string} SVG markup
   */
  function foreground(street) {
    // Stairwell and entrance
    let markup = rect(STAIRS_END, WING.bottom, 0.85, WALL_HEIGHT, url('shade-side'))
      + rect(STAIRS.x, WING.bottom, STAIRS.width, WALL_HEIGHT + 0.35, url('tower'))
      + rect(STAIRS.x - 0.1, WING.parapet + 0.2, STAIRS.width + 0.2, 0.25, fill('slab'))
      + ellipse(DOOR.x + 0.7, -1.9, 2, 1.9, { fill: '#FFB74A', filter: 'url(#facade-glow)', style: 'opacity:calc(var(--facade-night) * .4)' })
      + rect(DOOR.x, WING.bottom, DOOR.width, 2.1, fill('door'))
      + [0, 1, 2, 3].map(step => rect(DOOR.x + 0.25, WING.bottom + step * 0.27, 0.9, 0.16, fill('door-steps', 1 - step * 0.2))).join('')
      + rect(DOOR.x - 0.3, -1.05, DOOR.width + 0.6, 0.42, url('shade-down'))
      + rect(DOOR.x - 0.4, -0.62, DOOR.width + 0.8, 0.18, fill('slab'))
      + text(DOOR.x + 0.7, -0.12, '131א', { class: 'facade__house-number', direction: 'rtl', 'text-anchor': 'middle', 'dominant-baseline': 'central' });

    markup += drawPine(-3.4, -0.1, 7.6, 11) + drawPine(-8.6, 0, 6.4, 29) + drawPine(20.9, -4.4, 7.4, 47) + drawPine(26.8, -5.2, 6.2, 5);
    markup += polygon([...SLOPE, [38, -7], [-21, -7]], url('grass'));
    markup += drawBush(1.4, -0.68, 0.9, 3) + drawBush(4.3, -1.77, 0.8, 8)
      + drawBush(11.4, WING.bottom, 0.75, 21) + drawBush(14.2, WING.bottom, 0.95, 34) + drawBush(16.6, WING.bottom, 0.7, 55);

    // Steps to the entrance, stone terrace, road
    markup += polygon([[DOOR.x - 0.15, -2.75], [DOOR.x + 1.55, -2.75], [DOOR.x + 2.1, -4.95], [DOOR.x - 0.5, -4.95]], fill('path'))
      + [0, 1, 2, 3, 4, 5].map(step => line(DOOR.x - 0.2 - step * 0.045, -3.05 - step * 0.32, DOOR.x + 1.62 + step * 0.07, -3.05 - step * 0.32, stroke('shadow', 1.2, 0.3))).join('')
      + polygon([[-21, -2.2], [-6, -2.7], [3.4, -3.7], [6.9, -3.75], [6.9, -5.1], [-21, -5.1]], url('stones'))
      + path('M-21 -2.2 L-6 -2.7 L3.4 -3.7 L7 -3.75', stroke('path', 5))
      + polygon([[10.6, -3.75], [17.4, -3.75], [22, -4.75], [22, -5.1], [10.6, -5.1]], url('stones'))
      + path('M10.5 -3.75 L17.4 -3.75 L22.2 -4.75', stroke('path', 5))
      + rect(-21, -5.2, 60, 0.35, fill('path')) + rect(-21, -7, 60, 1.85, fill('road'));

    // Street sign
    return markup + rect(14.2, -5, 0.1, 2.1, fill('rail'))
      + rect(12.4, -3.97, 4.3, 1.02, { rx: 3, fill: '#1B5AA6' })
      + rect(12.5, -3.87, 4.1, 0.82, { rx: 2, fill: 'none', stroke: '#FFF', 'stroke-width': 1, opacity: 0.8 })
      + text(13.98, -3.45, street, { class: 'facade__street', 'text-anchor': 'middle', 'dominant-baseline': 'central' })
      + path('M15.8 -3.45 L16.4 -3.45 M16.18 -3.25 L16.4 -3.45 L16.18 -3.65', { stroke: '#FFF', 'stroke-width': 1.5, fill: 'none' });
  }

  /**
   * The basement's outline; goes on top of the slope that hides half of it
   * @returns {string} SVG markup
   */
  function basement() {
    const { x, y, width, height } = Facade.BASEMENT;
    return rect(x + 0.06, y + 0.06, width - 0.12, height - 0.26, { class: 'facade__area' });
  }

  /**
   * The door code in big digits across the whole building
   * @param {string} code - Door code
   * @param {string} label - Written above the digits
   * @returns {string} SVG markup
   */
  function code(code, label) {
    const centre = { 'text-anchor': 'middle', 'dominant-baseline': 'central' };
    const digits = String(code).split('');
    const step = WING.width / digits.length;
    return rect(-21, -7, 60, 23, { class: 'facade__code-shade' })
      + text(WING.width / 2, 9.3, label, { class: 'facade__code-label', ...centre })
      + digits.map((digit, i) => text(step * (i + 0.5), 4, digit, { class: 'facade__code-digit', ...centre })).join('');
  }

  return {
    VIEW_BOX,
    background,
    apartment,
    foreground,
    basement,
    code
  };
})();

if (typeof module !== 'undefined') {
  module.exports = FacadeScene;
}
