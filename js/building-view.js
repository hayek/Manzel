/**
 * Building View
 * Puts the building on the page (drawn by facade-scene.js) with one button per apartment.
 * A lit window means the apartment paid this month; a red sign means it owes money.
 * The basement is a button too: it shows the door code across the whole building.
 */

const BuildingView = (function() {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /**
   * Create an SVG element with drawn content
   * @param {string} tag - Tag name
   * @param {Object} attributes - Attributes
   * @param {string} markup - SVG markup from FacadeScene
   * @returns {SVGElement} Element
   */
  function svg(tag, attributes, markup) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.keys(attributes).forEach(name => node.setAttribute(name, attributes[name]));
    node.innerHTML = markup;
    return node;
  }

  /**
   * Create one apartment as a button
   * @param {Object} place - Entry from Facade.layout()
   * @param {Object} state - { label, paid, owes }
   * @param {number} order - Position in the light-up sequence
   * @returns {SVGElement} Group
   */
  function createApartment(place, state, order) {
    const group = svg('g', {
      class: 'facade__apartment',
      role: 'button',
      tabindex: '0',
      'aria-pressed': 'false',
      'aria-label': state.label,
      'data-apartment': place.number
    }, FacadeScene.apartment(place, state));
    group.style.setProperty('--order', order);
    return group;
  }

  /**
   * Draw the building
   * @param {HTMLElement} container - Where to draw
   * @param {Array} floors - From SheetsAPI: [{ number, apartments }]
   * @param {Function} getState - apartment number => { label, paid, owes }
   * @param {Function} onSelect - Called with the apartment number that was picked, or null when unpicked
   * @param {string} doorCode - Shown when the basement is picked
   * @returns {Object} { clear } - clear() hides the door code, or unpicks the apartment and puts the focus back on it
   */
  function render(container, floors, getState, onSelect, doorCode) {
    const root = svg('svg', {
      class: 'facade',
      viewBox: FacadeScene.VIEW_BOX,
      preserveAspectRatio: 'xMidYMax slice',
      role: 'group',
      'aria-label': I18n.t('facadeLabel')
    }, '');
    const scenery = { class: 'facade__scenery', 'aria-hidden': 'true' };

    const places = Facade.layout(floors);
    const apartments = places.map((place, i) => createApartment(place, getState(place.number), places.length - i));
    const basement = svg('g', {
      class: 'facade__basement',
      role: 'button',
      tabindex: '0',
      'aria-pressed': 'false',
      'aria-label': I18n.t('lockCode')
    }, FacadeScene.basement());
    root.append(
      svg('g', scenery, FacadeScene.background()),
      ...apartments,
      svg('g', scenery, FacadeScene.foreground(I18n.t('towardsAllenby'))),
      basement
    );

    let codeSign = null;

    function toggleCode(show = !codeSign) {
      if (codeSign) codeSign.remove();
      codeSign = show ? svg('g', { class: 'facade__code', 'aria-hidden': 'true' }, FacadeScene.code(doorCode, I18n.t('lockCode'))) : null;
      if (codeSign) root.append(codeSign);
      basement.setAttribute('aria-pressed', show);
      basement.setAttribute('aria-label', show ? `${I18n.t('lockCode')}: ${doorCode.split('').join(' ')}` : I18n.t('lockCode'));
    }

    let selected = null;

    function select(node) {
      if (node === selected) return;
      selected = node;
      apartments.forEach(other => other.setAttribute('aria-pressed', other === node));
      onSelect(node ? Number(node.dataset.apartment) : null);
    }

    function clear() {
      if (codeSign) {
        toggleCode(false);
        return;
      }
      const previous = selected;
      select(null);
      if (previous) previous.focus({ preventScroll: true });
    }

    // Picking the same apartment again unpicks it
    const toggle = node => select(node === selected ? null : node);

    function onPress(node, action) {
      node.addEventListener('click', action);
      node.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          action();
        }
      });
    }

    apartments.forEach(node => onPress(node, () => {
      toggleCode(false);
      toggle(node);
    }));
    onPress(basement, () => toggleCode());

    // While the code is up it covers the picture, so a click anywhere hides it.
    // Otherwise a click outside the apartments unpicks the apartment.
    root.addEventListener('click', e => {
      if (e.target.closest('.facade__code')) toggleCode(false);
      else if (!e.target.closest('.facade__apartment, .facade__basement')) select(null);
    });

    container.replaceChildren(root);
    return { clear };
  }

  return { render };
})();
