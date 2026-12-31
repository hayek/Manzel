/**
 * Main Application Logic
 * Handles the main page with building view and expenses
 */

const App = (function() {
  let appData = null;
  let expensesPage = 1;
  const MONTHS_PER_PAGE = 6;

  /**
   * Initialize the application
   */
  async function init() {
    try {
      // Fetch all data
      appData = await SheetsAPI.fetchAllData();

      // Render all sections
      const apartments = getApartments(appData);
      renderBuilding(appData.building, apartments);
      renderTotal(appData.total);
      renderMonthProgress(apartments);
      renderProjects(appData.projects, appData.projectPayments, appData.projectExpenses, appData.building);
      renderApartmentList(apartments);
      renderPastProjects(appData.projects);
      renderExpenses(appData.expenses);

    } catch (error) {
      console.error('Failed to initialize app:', error);
      showError();
    }
  }

  /**
   * Create a DOM element with optional class and text
   * @param {string} tag - Tag name
   * @param {string} [className] - CSS class(es)
   * @param {string} [text] - Text content
   * @returns {HTMLElement} Element
   */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /**
   * Get all apartment numbers in the building, ascending
   * @param {Array} floors - Building floors data
   * @returns {Array<number>} Apartment numbers
   */
  function getAptNumbers(floors) {
    return floors.flatMap(floor => floor.apartments).sort((a, b) => a - b);
  }

  /**
   * Collect what the dashboard shows about each apartment, by apartment number
   * @param {Object} data - All sheet data
   * @returns {Array} [{ number, floor, key, name, owner, payments, debt, paidThisMonth }]
   */
  function getApartments(data) {
    const now = new Date();
    return data.building
      .flatMap(floor => floor.apartments.map(number => {
        // Payment columns are in apartment order (apartment 1 = first column)
        const key = data.payments.residents[number - 1] || '';
        const info = data.residents[String(number)] || {};
        const payments = data.payments.payments[key] || {};
        return {
          number,
          floor: floor.number,
          key,
          // Family name + first name, same order as the resident page
          name: [info.familyName, info.firstName].filter(Boolean).join(' ') || key || `${I18n.t('apartment')} ${number}`,
          owner: info.propertyOwner || '',
          payments,
          debt: Debt.summarize(data.moveOuts || [], number, payments, now),
          paidThisMonth: Debt.isRecorded(payments, now.getFullYear(), now.getMonth())
        };
      }))
      .sort((a, b) => a.number - b.number);
  }

  /**
   * Render how many apartments paid for the current month
   * @param {Array} apartments - From getApartments()
   */
  function renderMonthProgress(apartments) {
    if (apartments.length === 0) return;
    const count = apartments.filter(apt => apt.paidThisMonth).length;

    document.getElementById('monthProgressLabel').textContent = I18n.t('paidThisMonth')
      .replace('{count}', count)
      .replace('{total}', apartments.length);
    document.getElementById('monthProgressFill').style.width = `${(count / apartments.length) * 100}%`;
    document.getElementById('monthProgress').classList.remove('hidden');
  }

  /**
   * Render the open projects
   * @param {Array} projects - Projects from the Projects sheet
   * @param {Array} payments - Payments from the ProjectPayments sheet
   * @param {Array} expenses - Money paid out, from the ProjectExpenses sheet
   * @param {Array} floors - Building floors data
   */
  function renderProjects(projects, payments, expenses, floors) {
    const open = (projects || []).filter(project => project.status === 'open');
    if (open.length === 0) return;

    const apts = getAptNumbers(floors);
    const list = document.getElementById('projectsList');
    list.innerHTML = '';
    open.forEach(project => list.appendChild(createProjectCard(Projects.summarize(project, payments, apts, expenses))));
    document.getElementById('projectsSection').classList.remove('hidden');
  }

  /**
   * Render finished projects at the bottom of the page, one line each
   * @param {Array} projects - Projects from the Projects sheet
   */
  function renderPastProjects(projects) {
    const done = (projects || []).filter(project => project.status === 'done');
    if (done.length === 0) return;

    const list = document.getElementById('pastProjectsList');
    list.innerHTML = '';
    done.forEach(project => {
      const link = el('a', 'past-projects__link');
      link.href = projectUrl(project.id);
      const name = el('span', 'past-projects__name', project.name);
      name.setAttribute('dir', 'auto');
      link.appendChild(name);
      const due = Projects.parseDate(project.dueDate);
      if (due) link.appendChild(el('span', 'past-projects__year', due.getFullYear()));

      const item = el('li');
      item.appendChild(link);
      list.appendChild(item);
    });
    document.getElementById('pastProjects').classList.remove('hidden');
  }

  /**
   * Build the link to a project page
   * @param {string} id - Project id
   * @returns {string} URL
   */
  function projectUrl(id) {
    return `project.html?${new URLSearchParams({ id }).toString()}`;
  }

  /**
   * Create a project card
   * @param {Object} summary - Result of Projects.summarize()
   * @returns {HTMLElement} Card element (a link to the project page)
   */
  function createProjectCard(summary) {
    const { project } = summary;
    const card = el('a', 'project-card');
    card.href = projectUrl(project.id);

    const header = el('div', 'project-card__header');
    const name = el('span', 'project-card__name', project.name);
    name.setAttribute('dir', 'auto');
    header.appendChild(name);
    const due = el('span', 'project-card__due');
    if (project.dueDate) {
      due.textContent = I18n.t('projectDue').replace('{date}', project.dueDate);
    }
    if (Projects.isOverdue(summary, new Date())) {
      due.appendChild(el('span', 'badge badge--overdue', I18n.t('overdue')));
    }
    header.appendChild(due);
    card.appendChild(header);

    const bar = createProgressBar(summary.goal ? summary.collected / summary.goal : 0);
    if (summary.paidOut > 0 && summary.goal) {
      bar.appendChild(createPaidOutTick(summary.paidOut / summary.goal, summary.paidOut));
    }
    card.appendChild(bar);

    const meta = el('div', 'project-card__meta');
    meta.appendChild(el('span', '', I18n.t('projectCollected')
      .replace('{collected}', formatNumber(summary.collected))
      .replace('{goal}', formatNumber(summary.goal))));
    meta.appendChild(el('span', '', I18n.t('projectApartments')
      .replace('{paid}', summary.paidCount)
      .replace('{total}', summary.aptCount)));
    card.appendChild(meta);

    if (summary.paidOut > 0) {
      const money = el('div', 'project-card__meta project-card__meta--money');
      money.appendChild(el('span', '', I18n.t('projectPaidOut').replace('{amount}', formatNumber(summary.paidOut))));
      money.appendChild(el('span', 'project-card__balance', I18n.t('projectBalance').replace('{amount}', formatNumber(summary.balance))));
      card.appendChild(money);
    }

    const dots = el('div', 'apt-dots');
    Object.keys(summary.apartments).forEach(apt => {
      const status = summary.apartments[apt];
      const dot = el('span', `apt-dot apt-dot--${status.status}`, apt);
      const details = describeAptPayment(Number(apt), status);
      dot.dataset.tip = details.join('\n');
      dot.setAttribute('aria-label', details.join(' · '));
      dots.appendChild(dot);
    });
    card.appendChild(dots);

    return card;
  }

  /**
   * Describe one apartment's project payments for the dot tooltip
   * @param {number} apt - Apartment number
   * @param {Object} status - Entry from summary.apartments
   * @returns {Array<string>} Tooltip lines
   */
  function describeAptPayment(apt, status) {
    const methodKeys = { cash: 'methodCash', bit: 'methodBit', paybox: 'methodPaybox' };
    const info = appData.residents[String(apt)] || {};
    const name = info.displayName || appData.payments.residents[apt - 1] || '';
    const lines = [[name, `${I18n.t('apartment')} ${apt}`].filter(Boolean).join(' · ')];

    status.payments.forEach(payment => {
      lines.push([payment.date, `${formatNumber(payment.amount)} ₪`, I18n.t(methodKeys[payment.method])]
        .filter(Boolean)
        .join(' · '));
    });

    if (status.status === 'paid') {
      lines.push(I18n.t('paid'));
    } else if (status.status === 'partial') {
      lines.push(I18n.t('remaining').replace('{amount}', formatNumber(status.remaining)));
    } else {
      lines.push(I18n.t('notPaid'));
    }
    return lines;
  }

  /**
   * Create a progress bar
   * @param {number} ratio - Filled fraction (0-1)
   * @returns {HTMLElement} Progress bar element
   */
  function createProgressBar(ratio) {
    const bar = el('div', 'progress');
    const fill = el('div', 'progress__fill progress__fill--success');
    fill.style.width = `${Math.min(1, Math.max(0, ratio)) * 100}%`;
    bar.appendChild(fill);
    return bar;
  }

  /**
   * Marker on a progress bar showing how much was paid out of the pot
   * @param {number} ratio - Paid out / goal (0-1)
   * @param {number} amount - Paid out in ₪
   * @returns {HTMLElement} Tick element
   */
  function createPaidOutTick(ratio, amount) {
    const tick = el('span', 'progress__tick');
    tick.style.insetInlineStart = `${Math.min(1, Math.max(0, ratio)) * 100}%`;
    const label = I18n.t('projectPaidOut').replace('{amount}', formatNumber(amount));
    tick.title = label;
    tick.setAttribute('aria-label', label);
    tick.setAttribute('role', 'img');
    return tick;
  }

  /**
   * Render total fund amount
   * @param {number} total - Total amount
   */
  function renderTotal(total) {
    const loading = document.getElementById('totalLoading');
    const amountEl = document.getElementById('totalAmount');
    const valueEl = document.getElementById('totalValue');

    loading.classList.add('hidden');
    amountEl.classList.remove('hidden');
    valueEl.textContent = formatNumber(total);
  }

  /**
   * Draw the building; picking an apartment shows its data underneath
   * @param {Array} floors - Building floors data
   * @param {Array} apartments - From getApartments()
   */
  function renderBuilding(floors, apartments) {
    const byNumber = new Map(apartments.map(apt => [apt.number, apt]));

    const panel = document.getElementById('apartmentPanel');
    const view = BuildingView.render(
      document.getElementById('buildingScene'),
      floors,
      number => {
        const apt = byNumber.get(number);
        const debt = apt.debt.owed > 0 ? debtText(apt.debt.owed) : I18n.t('noDebt');
        return {
          label: [`${I18n.t('apartment')} ${number}`, apt.name, debt].join(', '),
          paid: apt.paidThisMonth,
          owes: apt.debt.owed > 0
        };
      },
      number => {
        if (number === null) renderPanelHint(panel);
        else renderPanel(panel, byNumber.get(number), () => view.clear());
      },
      document.querySelector('.lock-code-card__code').textContent.trim()
    );

    document.getElementById('buildingScene').closest('section').addEventListener('keydown', e => {
      if (e.key === 'Escape') view.clear();
    });
  }

  /**
   * Nothing picked: say what to do
   * @param {HTMLElement} panel - The panel under the building
   */
  function renderPanelHint(panel) {
    panel.replaceChildren(el('p', 'apt-panel__hint', I18n.t('pickApartment')));
  }

  /**
   * Show one apartment's data under the building
   * @param {HTMLElement} panel - The panel under the building
   * @param {Object} apt - From getApartments()
   * @param {Function} onClose - Called when the panel is closed
   */
  function renderPanel(panel, apt, onClose) {
    const year = new Date().getFullYear();
    panel.innerHTML = '';

    const header = el('div', 'apt-panel__header');
    const names = el('div', 'apt-panel__names');
    const name = el('h3', 'apt-panel__name', apt.name);
    name.setAttribute('dir', 'auto');
    names.appendChild(name);
    names.appendChild(el('p', 'apt-panel__place', `${I18n.t('apartment')} ${apt.number}, ${I18n.t('floor')} ${apt.floor}`));
    if (apt.owner) names.appendChild(el('p', 'apt-panel__place', `${I18n.t('propertyOwner')}: ${apt.owner}`));
    header.appendChild(names);
    header.appendChild(createDebtTag(apt.debt.owed));
    const close = el('button', 'apt-panel__close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', I18n.t('closeApartment'));
    close.addEventListener('click', onClose);
    header.appendChild(close);
    panel.appendChild(header);

    if (apt.debt.years.length > 0) {
      const list = el('ul', 'debt-years');
      apt.debt.years.forEach(entry => list.appendChild(createDebtYear(entry)));
      panel.appendChild(list);
    }
    apt.debt.previousResidents.forEach(resident => {
      const label = I18n.t('previousResidentOwes').replace('{name}', resident.name);
      panel.appendChild(el('p', 'apt-panel__previous', `${label}: ${formatNumber(resident.owed)}\u00a0₪`));
    });

    panel.appendChild(el('p', 'apt-panel__year', I18n.t('paymentsYear').replace('{year}', year)));
    panel.appendChild(createYearStrip(apt, true));

    const link = el('a', 'apt-panel__link', I18n.t('allDetails'));
    link.href = residentUrl(apt);
    panel.appendChild(link);
  }

  /**
   * Render this year's payments, one row per apartment
   * @param {Array} apartments - From getApartments()
   */
  function renderApartmentList(apartments) {
    document.getElementById('buildingLoading').classList.add('hidden');
    document.getElementById('buildingLegend').classList.remove('hidden');
    document.getElementById('paymentsTitle').textContent = I18n.t('paymentsYear').replace('{year}', new Date().getFullYear());

    const list = document.getElementById('apartmentList');
    list.innerHTML = '';
    apartments.forEach(apt => {
      const row = el('a', 'apt-row');
      row.href = residentUrl(apt);
      row.appendChild(el('span', 'apt-row__number', apt.number));

      const names = el('span', 'apt-row__names');
      const name = el('span', 'apt-row__name', apt.name);
      name.setAttribute('dir', 'auto');
      names.appendChild(name);
      if (apt.owner) names.appendChild(el('span', 'apt-row__note', `${I18n.t('propertyOwner')}: ${apt.owner}`));
      const previousOwed = Debt.total(apt.debt.previousResidents);
      if (previousOwed > 0) {
        names.appendChild(el('span', 'apt-row__note', I18n.t('previousResidentDebt').replace('{amount}', formatNumber(previousOwed))));
      }
      row.appendChild(names);

      if (apt.debt.owed > 0) row.appendChild(createDebtTag(apt.debt.owed));
      row.appendChild(createYearStrip(apt));

      const item = el('li');
      item.appendChild(row);
      list.appendChild(item);
    });
    list.classList.remove('hidden');
  }

  /**
   * Debt as text, e.g. "Debt: 300 ₪"
   * @param {number} owed - Amount in ₪
   * @returns {string} Text
   */
  function debtText(owed) {
    return `${I18n.t('debt')}: ${formatNumber(owed)} ₪`;
  }

  /**
   * Create a debt tag, or a "no debt" tag
   * @param {number} owed - Amount in ₪
   * @returns {HTMLElement} Tag
   */
  function createDebtTag(owed) {
    return owed > 0
      ? el('span', 'debt-tag', debtText(owed))
      : el('span', 'debt-tag debt-tag--none', I18n.t('noDebt'));
  }

  /**
   * Create one line of a debt breakdown: year, unpaid months, amount
   * @param {Object} entry - From Debt.owedByYear()
   * @returns {HTMLElement} List item
   */
  function createDebtYear(entry) {
    const item = el('li', 'debt-years__item');
    item.appendChild(el('span', 'debt-years__year', entry.year));
    item.appendChild(el('span', 'debt-years__months', entry.months.map(month => I18n.getMonthName(month.month)).join(', ')));
    item.appendChild(el('span', 'debt-years__amount', `${formatNumber(entry.owed)} ₪`));
    return item;
  }

  /**
   * Create this year's 12 months as a strip of boxes
   * @param {Object} apt - From getApartments()
   * @param {boolean} [numbered] - Write the month number under each box
   * @returns {HTMLElement} Strip
   */
  function createYearStrip(apt, numbered) {
    const now = new Date();
    const year = now.getFullYear();
    const strip = el('span', `payment-boxes${numbered ? ' payment-boxes--numbered' : ''}`);

    for (let month = 0; month < 12; month++) {
      const payment = (apt.payments[year] || [])[month];
      const isFuture = month > now.getMonth();
      let status = 'unpaid';
      // Paid shows even for future months; 0 means discount (paid yearly)
      if (payment && payment.amount > 0) status = 'paid';
      else if (payment && payment.amount === 0) status = 'discount';
      else if (isFuture) status = 'future';
      else if (Debt.isPrevious(apt.debt.previousRanges, year, month)) status = 'previous';

      const box = el('span', `payment-box payment-box--${status}`);
      if (month === now.getMonth()) box.classList.add('payment-box--current');
      box.dataset.month = I18n.getMonthName(month);

      if (numbered) {
        const cell = el('span', 'payment-boxes__cell');
        cell.appendChild(box);
        cell.appendChild(el('span', 'payment-boxes__number', month + 1));
        strip.appendChild(cell);
      } else {
        strip.appendChild(box);
      }
    }
    return strip;
  }

  /**
   * Build the link to an apartment's page
   * @param {Object} apt - From getApartments()
   * @returns {string} URL
   */
  function residentUrl(apt) {
    return `resident.html?${new URLSearchParams({ name: apt.key, apt: apt.number }).toString()}`;
  }

  /**
   * Navigate to expense detail page
   * @param {Object} expense - Expense data
   */
  function navigateToExpense(expense) {
    const params = new URLSearchParams({
      type: expense.type || '',
      price: expense.price || 0,
      receipt: expense.receipt || '',
      notes: expense.notes || ''
    });
    window.location.href = `expense.html?${params.toString()}`;
  }

  /**
   * Render expenses grouped by month, with pagination
   * @param {Array} expenses - Expenses data (newest first)
   */
  function renderExpenses(expenses) {
    const loading = document.getElementById('expensesLoading');
    const table = document.getElementById('expensesTable');

    loading.classList.add('hidden');
    table.classList.remove('hidden');

    if (expenses.length === 0) {
      const list = document.getElementById('expensesBody');
      list.innerHTML = '';
      list.appendChild(el('li', 'expense-list__empty', I18n.t('noExpenses')));
      return;
    }

    // groupByMonth expects sheet order (oldest first)
    const months = Expenses.groupByMonth([...expenses].reverse());
    renderExpensesPage(months, expensesPage);
    renderPagination(months);
  }

  /**
   * Render a page of months
   * @param {Array} months - Result of Expenses.groupByMonth()
   * @param {number} page - Page number (1-based)
   */
  function renderExpensesPage(months, page) {
    const list = document.getElementById('expensesBody');
    list.innerHTML = '';

    const start = (page - 1) * MONTHS_PER_PAGE;
    months.slice(start, start + MONTHS_PER_PAGE).forEach(month => {
      list.appendChild(createExpenseMonth(month));
    });
  }

  /**
   * Create a month group: title, total and per-type summary; expands (collapsed by default) to the expenses
   * @param {Object} month - { year, month, total, types, items }
   * @returns {HTMLElement} List item
   */
  function createExpenseMonth(month) {
    const item = el('li', 'expense-month');
    const details = el('details');

    const summary = el('summary', 'expense-month__summary');
    const header = el('div', 'expense-month__header');
    const title = month.year === null ? '-' : `${I18n.getMonthName(month.month)} ${month.year}`;
    header.appendChild(el('span', 'expense-month__title', title));
    const total = el('span', `expense-month__total${month.total > 0 ? ' expense-item__amount--income' : ''}`, `${formatNumber(month.total)} ₪`);
    total.setAttribute('dir', 'ltr');
    header.appendChild(total);
    summary.appendChild(header);

    const types = el('div', 'expense-month__types');
    month.types.forEach(type => {
      const count = type.count > 1 ? ` ×${type.count}` : '';
      const chip = el('span', 'expense-chip', `${getExpenseIcon(type.type)} ${I18n.translateExpenseType(type.type)}${count}`);
      const amount = el('span', 'expense-chip__amount', `${formatNumber(type.total)} ₪`);
      amount.setAttribute('dir', 'ltr');
      chip.appendChild(amount);
      types.appendChild(chip);
    });
    summary.appendChild(types);
    details.appendChild(summary);

    const items = el('ul', 'expense-list');
    month.items.forEach(expense => items.appendChild(createExpenseItem(expense)));
    details.appendChild(items);

    item.appendChild(details);
    return item;
  }

  /**
   * Create one expense row (links to the expense page)
   * @param {Object} expense - Expense data
   * @returns {HTMLElement} List item
   */
  function createExpenseItem(expense) {
    const item = el('li', 'expense-item');
    item.setAttribute('role', 'button');
    item.setAttribute('tabindex', '0');

    item.appendChild(el('span', 'expense-item__icon', getExpenseIcon(expense.type)));

    const body = el('span', 'expense-item__body');
    body.appendChild(el('span', 'expense-item__type', I18n.translateExpenseType(expense.type)));
    if (expense.notes) {
      body.appendChild(el('span', 'expense-item__notes', String(expense.notes).trim()));
    }
    item.appendChild(body);

    const amountClass = expense.price > 0 ? 'expense-item__amount expense-item__amount--income' : 'expense-item__amount';
    const amount = el('span', amountClass, formatNumber(expense.price) + ' ₪');
    amount.setAttribute('dir', 'ltr');
    item.appendChild(amount);

    // Click handler to navigate to expense detail
    item.addEventListener('click', () => {
      navigateToExpense(expense);
    });

    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        navigateToExpense(expense);
      }
    });

    return item;
  }

  /**
   * Pick an icon for an expense type
   * @param {string} type - Hebrew expense type
   * @returns {string} Emoji icon
   */
  function getExpenseIcon(type) {
    const text = String(type || '');
    if (text.includes('מנקה') || text.includes('ניקוי')) return '🧹';
    if (text.includes('חשמל')) return '⚡';
    return '🧾';
  }

  /**
   * Render pagination controls
   * @param {Array} months - All month groups
   */
  function renderPagination(months) {
    const pagination = document.getElementById('expensesPagination');
    pagination.innerHTML = '';

    const totalPages = Math.ceil(months.length / MONTHS_PER_PAGE);
    if (totalPages <= 1) return;

    // Previous button
    const prevBtn = document.createElement('button');
    prevBtn.className = 'pagination__btn';
    prevBtn.textContent = '←';
    prevBtn.disabled = expensesPage === 1;
    prevBtn.addEventListener('click', () => {
      if (expensesPage > 1) {
        expensesPage--;
        renderExpensesPage(months, expensesPage);
        renderPagination(months);
      }
    });
    pagination.appendChild(prevBtn);

    // Page info
    const info = document.createElement('span');
    info.className = 'pagination__info';
    info.textContent = `${expensesPage} / ${totalPages}`;
    pagination.appendChild(info);

    // Next button
    const nextBtn = document.createElement('button');
    nextBtn.className = 'pagination__btn';
    nextBtn.textContent = '→';
    nextBtn.disabled = expensesPage === totalPages;
    nextBtn.addEventListener('click', () => {
      if (expensesPage < totalPages) {
        expensesPage++;
        renderExpensesPage(months, expensesPage);
        renderPagination(months);
      }
    });
    pagination.appendChild(nextBtn);
  }

  /**
   * Format number with locale
   * @param {number} num - Number to format
   * @returns {string} Formatted number
   */
  function formatNumber(num) {
    return new Intl.NumberFormat('he-IL').format(num);
  }

  /**
   * Show error message
   */
  function showError() {
    const container = document.querySelector('.container');
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error';
    errorDiv.textContent = I18n.t('error');
    container.insertBefore(errorDiv, container.firstChild);

    // Hide loading spinners
    document.querySelectorAll('.loading, .skeleton-group').forEach(node => node.classList.add('hidden'));
  }

  // Initialize on DOM ready
  document.addEventListener('DOMContentLoaded', () => {
    // Small delay to ensure i18n is initialized
    setTimeout(init, 100);
  });

  // Public API
  return {
    init,
    getData: () => appData
  };
})();
