import { DEFAULT_CATEGORIES } from '../utils/categoryConfig';
import { getCurrentMonthNairobi, getPreviousMonths, getTodayNairobi, shiftDate } from '../utils/dateHelpers';

const categoryByName = Object.fromEntries(DEFAULT_CATEGORIES.map((c) => [c.name, c]));

function makeExpense(id, description, amountKes, date, categoryName, aiCategorized = true) {
  const category = categoryByName[categoryName] || categoryByName.Other;
  return {
    id,
    description,
    amountKes,
    date,
    aiCategorized,
    category: { id: category.id, name: category.name },
    createdAt: `${date}T10:15:00.000Z`,
  };
}

export function buildInitialDemoExpenses() {
  const today = getTodayNairobi();
  const currentMonth = getCurrentMonthNairobi();
  const prevMonths = getPreviousMonths(currentMonth, 6); // [m-5, ..., m-1, current]

  const currentItems = [
    makeExpense(101, 'Rent — Kilimani 1BR', 25000, `${currentMonth}-01`, 'Rent', false),
    makeExpense(102, 'Java House lunch & coffee', 950, today, 'Food', true),
    makeExpense(103, 'Uber Westlands to CBD', 480, today, 'Transport', true),
    makeExpense(104, 'Safaricom 15GB monthly bundles', 1000, shiftDate(today, -1), 'Airtime/Data', true),
    makeExpense(105, 'Carrefour weekly groceries', 3450, shiftDate(today, -2), 'Food', true),
    makeExpense(106, 'KPLC prepaid electricity tokens', 2200, shiftDate(today, -3), 'Bills', true),
    makeExpense(107, 'M-Shwari lock savings deposit', 5000, shiftDate(today, -3), 'Savings', false),
    makeExpense(108, 'Naivas breakfast & fruits', 1280, shiftDate(today, -4), 'Food', true),
    makeExpense(109, 'Nairobi Water bill', 850, shiftDate(today, -5), 'Bills', true),
    makeExpense(110, 'Goodlife Pharmacy vitamins', 1400, shiftDate(today, -5), 'Health', true),
    makeExpense(111, 'IMAX movie & popcorn', 1650, shiftDate(today, -6), 'Entertainment', true),
    makeExpense(112, 'Little Cab airport drop-off', 1850, shiftDate(today, -6), 'Transport', true),
    makeExpense(113, 'Artcaffe dinner with friends', 2400, shiftDate(today, -7), 'Food', true),
    makeExpense(114, 'Zuku home fiber internet', 2500, `${currentMonth}-02`, 'Airtime/Data', true),
  ];

  // Historical expenses across the previous 5 months for the 6-month trend chart
  const historicalTemplates = [
    [
      { desc: 'Rent — Kilimani 1BR', amt: 25000, cat: 'Rent' },
      { desc: 'Monthly groceries & dining', amt: 11200, cat: 'Food' },
      { desc: 'Matatu & Uber rides', amt: 4300, cat: 'Transport' },
      { desc: 'KPLC & Water bills', amt: 3900, cat: 'Bills' },
      { desc: 'Safaricom & Zuku fiber', amt: 3500, cat: 'Airtime/Data' },
      { desc: 'SACCO monthly contribution', amt: 6000, cat: 'Savings' },
    ],
    [
      { desc: 'Rent — Kilimani 1BR', amt: 25000, cat: 'Rent' },
      { desc: 'Groceries & restaurants', amt: 13400, cat: 'Food' },
      { desc: 'Fuel & Uber trips', amt: 5200, cat: 'Transport' },
      { desc: 'Electricity & utilities', amt: 4100, cat: 'Bills' },
      { desc: 'Running shoes', amt: 4800, cat: 'Shopping' },
      { desc: 'M-Shwari savings', amt: 5000, cat: 'Savings' },
    ],
    [
      { desc: 'Rent — Kilimani 1BR', amt: 25000, cat: 'Rent' },
      { desc: 'Food & groceries', amt: 10800, cat: 'Food' },
      { desc: 'Commute & rides', amt: 3800, cat: 'Transport' },
      { desc: 'Utilities', amt: 3400, cat: 'Bills' },
      { desc: 'Weekend getaway & cinema', amt: 4500, cat: 'Entertainment' },
      { desc: 'SACCO savings', amt: 5500, cat: 'Savings' },
    ],
    [
      { desc: 'Rent — Kilimani 1BR', amt: 25000, cat: 'Rent' },
      { desc: 'Carrefour & dining out', amt: 14100, cat: 'Food' },
      { desc: 'Transport & fuel', amt: 6100, cat: 'Transport' },
      { desc: 'Dental checkup', amt: 3500, cat: 'Health' },
      { desc: 'Data & Wi-Fi', amt: 3500, cat: 'Airtime/Data' },
      { desc: 'Savings transfer', amt: 5000, cat: 'Savings' },
    ],
    [
      { desc: 'Rent — Kilimani 1BR', amt: 25000, cat: 'Rent' },
      { desc: 'Food & Java House', amt: 12600, cat: 'Food' },
      { desc: 'Uber & matatu fares', amt: 4900, cat: 'Transport' },
      { desc: 'KPLC tokens & water', amt: 3600, cat: 'Bills' },
      { desc: 'Work shirts & essentials', amt: 3200, cat: 'Shopping' },
      { desc: 'MMF deposit', amt: 6500, cat: 'Savings' },
    ],
  ];

  let nextId = 200;
  const historical = [];
  prevMonths.slice(0, 5).forEach((mStr, idx) => {
    const entries = historicalTemplates[idx] || [];
    entries.forEach((entry, eIdx) => {
      const day = String(Math.min(25, 2 + eIdx * 4)).padStart(2, '0');
      historical.push(makeExpense(nextId++, entry.desc, entry.amt, `${mStr}-${day}`, entry.cat, true));
    });
  });

  // Ensure current month expenses don't end up with dates after today if today is early in the month
  const sanitizedCurrent = currentItems.map((item) => ({
    ...item,
    date: item.date > today ? today : item.date,
  }));

  return [...sanitizedCurrent, ...historical].sort((a, b) =>
    b.date === a.date ? b.id - a.id : b.date.localeCompare(a.date),
  );
}

export function buildInitialDemoBudgets(month) {
  return [
    { id: 1, categoryId: 1, categoryName: 'Food', month, limitKes: 12000 },
    { id: 2, categoryId: 2, categoryName: 'Transport', month, limitKes: 5000 },
    { id: 3, categoryId: 3, categoryName: 'Rent', month, limitKes: 25000 },
    { id: 4, categoryId: 4, categoryName: 'Airtime/Data', month, limitKes: 3500 },
    { id: 5, categoryId: 5, categoryName: 'Bills', month, limitKes: 4500 },
    { id: 6, categoryId: 7, categoryName: 'Entertainment', month, limitKes: 3000 },
    { id: 7, categoryId: 9, categoryName: 'Savings', month, limitKes: 8000 },
  ];
}

export const DEMO_USER = {
  id: 0,
  name: 'Wanjiku Kamau',
  email: 'wanjiku@pesa-fahamu.ke',
};
