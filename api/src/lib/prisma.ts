import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

export const DEMO_USER_ID = process.env.DEMO_USER_ID || '00000000-0000-0000-0000-000000000001';

export function startOfDay(date = new Date()) {
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();
  return new Date(Date.UTC(y, m, d));
}

export async function recalcDailyLog(userId: string, date: Date) {
  const meals = await prisma.meal.findMany({ where: { userId, date } });
  const totals = meals.reduce(
    (acc, meal) => ({
      calories: acc.calories + meal.calories,
      protein: acc.protein + meal.protein,
      carbs: acc.carbs + meal.carbs,
      fat: acc.fat + meal.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return prisma.dailyLog.upsert({
    where: { userId_date: { userId, date } },
    update: totals,
    create: { userId, date, ...totals },
  });
}
