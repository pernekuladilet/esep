export type DemoRow = {
  date: string;
  type: "income" | "expense";
  slug: string;
  amountTiyn: number;
  description: string;
};

export const DEMO_TEMPLATES = ["coffee", "clothing", "beauty"] as const;
export type DemoTemplate = (typeof DEMO_TEMPLATES)[number];

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function isoDate(year: number, month: number, day: number) {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function randomBetween(min: number, max: number) {
  return Math.round(min + Math.random() * (max - min));
}

function randomInt(min: number, max: number) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

type MonthInfo = { year: number; month: number; lastDay: number; isCurrentMonth: boolean };

/** The last two calendar months up to `today` — a partial (ongoing) month only gets days up to `today`. */
function recentMonths(today: Date): MonthInfo[] {
  return [
    { year: today.getFullYear(), month: today.getMonth() - 1 },
    { year: today.getFullYear(), month: today.getMonth() },
  ].map(({ year, month }) => {
    const normalized = new Date(year, month, 1);
    const y = normalized.getFullYear();
    const m = normalized.getMonth();
    const isCurrentMonth = y === today.getFullYear() && m === today.getMonth();
    return { year: y, month: m, lastDay: isCurrentMonth ? today.getDate() : daysInMonth(y, m), isCurrentMonth };
  });
}

// Sun=0 .. Sat=6 (matches Date#getDay()).

/**
 * Realistic ~2-month transaction history for a coffee shop: daily revenue
 * that follows a day-of-week pattern (quiet weekdays, busier Friday,
 * busiest on the weekend), rent on the 1st, utilities and taxes once a
 * month, salary twice a month, stock restocking once or twice a week, and
 * the occasional ad/misc expense.
 */
function buildCoffeeRows(today: Date): DemoRow[] {
  const rows: DemoRow[] = [];
  const dayFactor = [1.3, 0.85, 0.85, 0.9, 0.95, 1.15, 1.35];

  for (const { year, month, lastDay } of recentMonths(today)) {
    for (let day = 1; day <= lastDay; day++) {
      const factor = dayFactor[new Date(year, month, day).getDay()];
      const base = randomBetween(16000, 24000);
      const jitter = 0.9 + Math.random() * 0.2;
      rows.push({
        date: isoDate(year, month, day),
        type: "income",
        slug: "revenue",
        amountTiyn: Math.round(base * factor * jitter) * 100,
        description: "Выручка за день",
      });
    }

    rows.push({
      date: isoDate(year, month, 1),
      type: "expense",
      slug: "rent",
      amountTiyn: randomBetween(145000, 155000) * 100,
      description: "Аренда помещения",
    });

    if (lastDay >= 5) {
      rows.push({
        date: isoDate(year, month, 5),
        type: "expense",
        slug: "utilities",
        amountTiyn: randomBetween(20000, 28000) * 100,
        description: "Коммунальные платежи",
      });
    }

    if (lastDay >= 10) {
      rows.push({
        date: isoDate(year, month, 10),
        type: "expense",
        slug: "taxes",
        amountTiyn: randomBetween(30000, 40000) * 100,
        description: "Налоговый платёж",
      });
    }

    for (const payday of [15, Math.min(28, daysInMonth(year, month))]) {
      if (payday <= lastDay) {
        rows.push({
          date: isoDate(year, month, payday),
          type: "expense",
          slug: "salary",
          amountTiyn: randomBetween(85000, 95000) * 100,
          description: "Зарплата персонала",
        });
      }
    }

    for (let weekStart = 1; weekStart <= lastDay; weekStart += 7) {
      const weekEnd = Math.min(weekStart + 6, lastDay);
      const timesThisWeek = randomInt(1, 2);
      const usedDays = new Set<number>();
      for (let i = 0; i < timesThisWeek && usedDays.size < weekEnd - weekStart + 1; i++) {
        let day = randomInt(weekStart, weekEnd);
        while (usedDays.has(day)) day = randomInt(weekStart, weekEnd);
        usedDays.add(day);
        rows.push({
          date: isoDate(year, month, day),
          type: "expense",
          slug: "cogs",
          amountTiyn: randomBetween(18000, 45000) * 100,
          description: "Закуп кофе и молока",
        });
      }
    }

    for (let i = 0; i < randomInt(1, 2); i++) {
      rows.push({
        date: isoDate(year, month, randomInt(1, lastDay)),
        type: "expense",
        slug: "advertising",
        amountTiyn: randomBetween(5000, 15000) * 100,
        description: "Реклама в Instagram",
      });
    }
    for (let i = 0; i < randomInt(1, 2); i++) {
      rows.push({
        date: isoDate(year, month, randomInt(1, lastDay)),
        type: "expense",
        slug: "other",
        amountTiyn: randomBetween(3000, 20000) * 100,
        description: "Прочие расходы",
      });
    }
  }

  return rows;
}

/**
 * Small shoe/clothing stall in an Almaty mall: two separate revenue
 * streams (in-store Kaspi QR every day, Kaspi.kz Магазин online orders on
 * most days but not all), a mall rent that runs well above a standalone
 * storefront, chunky inventory restocks a few times a month rather than
 * weekly, one salesperson, Instagram ads, and courier delivery for online
 * orders.
 */
function buildClothingRows(today: Date): DemoRow[] {
  const rows: DemoRow[] = [];
  const dayFactor = [1.5, 0.8, 0.8, 0.85, 0.9, 1.2, 1.5]; // mall traffic: quiet weekdays, much busier weekends

  for (const { year, month, lastDay } of recentMonths(today)) {
    let monthRevenue = 0;

    for (let day = 1; day <= lastDay; day++) {
      const factor = dayFactor[new Date(year, month, day).getDay()];
      const base = randomBetween(60000, 110000);
      const jitter = 0.85 + Math.random() * 0.3;
      const qrAmount = Math.round(base * factor * jitter);
      rows.push({
        date: isoDate(year, month, day),
        type: "income",
        slug: "revenue",
        amountTiyn: qrAmount * 100,
        description: "Выручка Kaspi QR",
      });
      monthRevenue += qrAmount;

      // Online marketplace orders don't come in every single day.
      if (Math.random() < 0.65) {
        const marketplaceAmount = randomBetween(15000, 45000);
        rows.push({
          date: isoDate(year, month, day),
          type: "income",
          slug: "revenue",
          amountTiyn: marketplaceAmount * 100,
          description: "Выручка Kaspi Магазин",
        });
        monthRevenue += marketplaceAmount;
      }
    }

    // Cost of goods sold is derived from the month's actual revenue
    // (~52-58% of it, split unevenly across a few supplier restocks)
    // rather than sampled independently — retail markup means it's the
    // single biggest expense, and tying it to revenue keeps the resulting
    // profit margin realistic (~15-25%) regardless of how a given month's
    // random revenue came out, instead of drifting with it.
    const cogsTarget = Math.round(monthRevenue * (0.55 + Math.random() * 0.05));
    const restockCount = randomInt(3, 5);
    const weights = Array.from({ length: restockCount }, () => 0.6 + Math.random());
    const weightSum = weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < restockCount; i++) {
      rows.push({
        date: isoDate(year, month, randomInt(1, lastDay)),
        type: "expense",
        slug: "cogs",
        amountTiyn: Math.round(cogsTarget * (weights[i] / weightSum)) * 100,
        description: "Закуп товара у поставщика",
      });
    }

    rows.push({
      date: isoDate(year, month, 1),
      type: "expense",
      slug: "rent",
      amountTiyn: randomBetween(380000, 520000) * 100,
      description: "Аренда точки в ТЦ",
    });

    if (lastDay >= 7) {
      rows.push({
        date: isoDate(year, month, 7),
        type: "expense",
        slug: "utilities",
        amountTiyn: randomBetween(12000, 20000) * 100,
        description: "Эксплуатационные расходы ТЦ",
      });
    }

    if (lastDay >= 10) {
      rows.push({
        date: isoDate(year, month, 10),
        type: "expense",
        slug: "taxes",
        amountTiyn: randomBetween(28000, 42000) * 100,
        description: "Налоговый платёж",
      });
    }

    for (const payday of [15, Math.min(28, daysInMonth(year, month))]) {
      if (payday <= lastDay) {
        rows.push({
          date: isoDate(year, month, payday),
          type: "expense",
          slug: "salary",
          amountTiyn: randomBetween(70000, 90000) * 100,
          description: "Зарплата продавцу",
        });
      }
    }

    for (let i = 0; i < randomInt(1, 2); i++) {
      rows.push({
        date: isoDate(year, month, randomInt(1, lastDay)),
        type: "expense",
        slug: "advertising",
        amountTiyn: randomBetween(10000, 25000) * 100,
        description: "Реклама в Instagram",
      });
    }

    for (let i = 0; i < randomInt(1, 3); i++) {
      rows.push({
        date: isoDate(year, month, randomInt(1, lastDay)),
        type: "expense",
        slug: "other",
        amountTiyn: randomBetween(4000, 12000) * 100,
        description: "Доставка заказа",
      });
    }
  }

  return rows;
}

/**
 * Small beauty salon: daily service revenue with a Friday/weekend
 * appointment peak, weekly consumables restocking, one or two masters paid
 * twice a month, and the same rent/utilities/tax/ad rhythm as the other
 * templates but at salon-sized amounts.
 */
function buildBeautyRows(today: Date): DemoRow[] {
  const rows: DemoRow[] = [];
  const dayFactor = [1.2, 0.8, 0.85, 0.9, 1.0, 1.3, 1.4];

  for (const { year, month, lastDay } of recentMonths(today)) {
    for (let day = 1; day <= lastDay; day++) {
      const factor = dayFactor[new Date(year, month, day).getDay()];
      const base = randomBetween(35000, 55000);
      const jitter = 0.85 + Math.random() * 0.3;
      rows.push({
        date: isoDate(year, month, day),
        type: "income",
        slug: "revenue",
        amountTiyn: Math.round(base * factor * jitter) * 100,
        description: "Выручка за услуги",
      });
    }

    rows.push({
      date: isoDate(year, month, 1),
      type: "expense",
      slug: "rent",
      amountTiyn: randomBetween(150000, 200000) * 100,
      description: "Аренда помещения",
    });

    if (lastDay >= 5) {
      rows.push({
        date: isoDate(year, month, 5),
        type: "expense",
        slug: "utilities",
        amountTiyn: randomBetween(18000, 25000) * 100,
        description: "Коммунальные платежи",
      });
    }

    if (lastDay >= 10) {
      rows.push({
        date: isoDate(year, month, 10),
        type: "expense",
        slug: "taxes",
        amountTiyn: randomBetween(20000, 35000) * 100,
        description: "Налоговый платёж",
      });
    }

    for (const payday of [15, Math.min(28, daysInMonth(year, month))]) {
      if (payday <= lastDay) {
        rows.push({
          date: isoDate(year, month, payday),
          type: "expense",
          slug: "salary",
          amountTiyn: randomBetween(70000, 90000) * 100,
          description: "Зарплата мастеров",
        });
      }
    }

    for (let weekStart = 1; weekStart <= lastDay; weekStart += 7) {
      rows.push({
        date: isoDate(year, month, randomInt(weekStart, Math.min(weekStart + 6, lastDay))),
        type: "expense",
        slug: "cogs",
        amountTiyn: randomBetween(12000, 30000) * 100,
        description: "Закуп расходных материалов",
      });
    }

    for (let i = 0; i < randomInt(1, 2); i++) {
      rows.push({
        date: isoDate(year, month, randomInt(1, lastDay)),
        type: "expense",
        slug: "advertising",
        amountTiyn: randomBetween(10000, 20000) * 100,
        description: "Реклама в Instagram",
      });
    }

    for (let i = 0; i < randomInt(0, 1); i++) {
      rows.push({
        date: isoDate(year, month, randomInt(1, lastDay)),
        type: "expense",
        slug: "other",
        amountTiyn: randomBetween(3000, 15000) * 100,
        description: "Прочие расходы",
      });
    }
  }

  return rows;
}

export function buildDemoRows(template: DemoTemplate, today: Date = new Date()): DemoRow[] {
  if (template === "clothing") return buildClothingRows(today);
  if (template === "beauty") return buildBeautyRows(today);
  return buildCoffeeRows(today);
}
