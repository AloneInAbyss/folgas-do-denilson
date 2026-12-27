const ANCHOR = new Date(2026, 9, 18);

// Períodos de férias: primeiro dia e duração em dias corridos.
const VACATIONS = [{ start: new Date(2026, 11, 21), days: 30 }];

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

const WEEKDAYS = [
  "domingo",
  "segunda",
  "terça",
  "quarta",
  "quinta",
  "sexta",
  "sábado",
];

function dateOnly(year, month, day) {
  return new Date(year, month, day);
}

function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function daysBetween(start, end) {
  const utcStart = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const utcEnd = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((utcEnd - utcStart) / 86400000);
}

function addDays(date, days) {
  return dateOnly(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function cycleOffset(date) {
  const delta = daysBetween(ANCHOR, date);
  return ((delta % 8) + 8) % 8;
}

function vacationFor(date) {
  return VACATIONS.find(({ start, days }) => {
    const delta = daysBetween(start, date);
    return delta >= 0 && delta < days;
  });
}

function isDayOff(date) {
  if (vacationFor(date)) return false;
  const offset = cycleOffset(date);
  return offset === 0 || offset === 1;
}

function offPairFor(date) {
  const start = addDays(date, -cycleOffset(date));
  return [start, addDays(start, 1)];
}

function formatLong(date) {
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} de ${MONTHS[date.getMonth()]}`;
}

function formatDayMonth(date) {
  return `${date.getDate()} de ${MONTHS[date.getMonth()]}`;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function monthCells(year, month) {
  const first = dateOnly(year, month, 1);
  const start = dateOnly(year, month, 1 - first.getDay());
  const cells = [];
  for (let i = 0; i < 42; i += 1) {
    cells.push(dateOnly(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }
  const lastRow = cells.slice(35);
  if (lastRow.every((day) => day.getMonth() !== month)) return cells.slice(0, 35);
  return cells;
}

function upcomingDaysOff(from, count) {
  const days = [];
  const cursor = dateOnly(from.getFullYear(), from.getMonth(), from.getDate());
  while (days.length < count) {
    if (isDayOff(cursor)) {
      days.push(dateOnly(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()));
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

const view = {
  year: 0,
  month: 0,
};

function renderWeekCard(today) {
  const card = document.getElementById("week-card");
  const vacation = vacationFor(today);
  if (vacation) {
    const last = addDays(vacation.start, vacation.days - 1);
    card.innerHTML = `
    <p class="kicker">Agora</p>
    <h2>Denilson está de férias</h2>
    <p class="week-dates">De ${formatDayMonth(vacation.start)} a ${formatDayMonth(last)}. Volta em ${formatDayMonth(addDays(last, 1))}.</p>
  `;
    return;
  }

  const [first, second] = offPairFor(today);
  card.innerHTML = `
    <p class="kicker">Esta semana</p>
    <h2>${capitalize(WEEKDAYS[first.getDay()])} e ${WEEKDAYS[second.getDay()]}</h2>
    <p class="week-dates">${formatDayMonth(first)} e ${formatDayMonth(second)}</p>
  `;
}

function renderCalendar(today) {
  document.getElementById("month-label").textContent =
    `${capitalize(MONTHS[view.month])} de ${view.year}`;
  const grid = document.getElementById("grid");
  grid.replaceChildren();

  monthCells(view.year, view.month).forEach((date) => {
    const cell = document.createElement("div");
    cell.className = "day";
    cell.setAttribute("role", "gridcell");
    const off = isDayOff(date);
    const vacation = Boolean(vacationFor(date));
    const outside = date.getMonth() !== view.month;
    const isToday = sameDay(date, today);
    if (off) cell.classList.add("off");
    if (vacation) cell.classList.add("vacation");
    if (outside) cell.classList.add("outside");
    if (isToday) cell.classList.add("today");

    const label = [
      formatLong(date),
      vacation ? "férias" : off ? "folga" : "dia de trabalho",
      isToday ? "hoje" : "",
    ]
      .filter(Boolean)
      .join(", ");
    cell.setAttribute("aria-label", label);
    if (isToday) cell.setAttribute("aria-current", "date");

    const number = document.createElement("span");
    number.className = "num";
    number.textContent = String(date.getDate());
    cell.append(number);

    if ((off || vacation) && !outside) {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = vacation ? "Férias" : "Folga";
      cell.append(tag);
    }

    grid.append(cell);
  });
}

function renderUpcoming(today) {
  const list = document.getElementById("upcoming");
  list.replaceChildren();
  upcomingDaysOff(today, 8).forEach((date) => {
    const item = document.createElement("li");
    const when = document.createElement("span");
    when.className = "when";
    when.textContent = formatLong(date);
    item.append(when);
    if (sameDay(date, today)) {
      const note = document.createElement("span");
      note.className = "note";
      note.textContent = "Hoje";
      item.append(note);
    }
    list.append(item);
  });
}

function render() {
  const today = dateOnly(
    new Date().getFullYear(),
    new Date().getMonth(),
    new Date().getDate(),
  );
  renderWeekCard(today);
  renderCalendar(today);
  renderUpcoming(today);
}

function shiftMonth(offset) {
  const next = dateOnly(view.year, view.month + offset, 1);
  view.year = next.getFullYear();
  view.month = next.getMonth();
  render();
}

function init() {
  const today = new Date();
  view.year = today.getFullYear();
  view.month = today.getMonth();
  document.getElementById("prev-month").addEventListener("click", () => shiftMonth(-1));
  document.getElementById("next-month").addEventListener("click", () => shiftMonth(1));
  render();
}

if (typeof document !== "undefined") init();

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    isDayOff,
    vacationFor,
    offPairFor,
    upcomingDaysOff,
    dateOnly,
  };
}
