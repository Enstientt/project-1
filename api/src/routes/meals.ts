import { Router } from 'express';
import { z } from 'zod';
import { DEMO_USER_ID, prisma, recalcDailyLog, startOfDay } from '../lib/prisma';

const router = Router();

const mealSchema = z.object({
  type: z.string().min(1),
  name: z.string().min(1),
  calories: z.number().int().nonnegative(),
  protein: z.number().nonnegative().optional(),
  carbs: z.number().nonnegative().optional(),
  fat: z.number().nonnegative().optional(),
  emoji: z.string().optional(),
  bgColor: z.string().optional(),
});

router.get('/today', async (_req, res) => {
  const today = startOfDay();
  const [meals, log, profile] = await Promise.all([
    prisma.meal.findMany({ where: { userId: DEMO_USER_ID, date: today }, orderBy: { createdAt: 'asc' } }),
    prisma.dailyLog.findUnique({ where: { userId_date: { userId: DEMO_USER_ID, date: today } } }),
    prisma.profile.findUnique({ where: { userId: DEMO_USER_ID } }),
  ]);

  const totals = log || { calories: 0, protein: 0, carbs: 0, fat: 0 };
  const tip = buildTip(totals, profile);

  res.json({ meals, totals, tip, targets: profile });
});

router.get('/weekly', async (_req, res) => {
  const today = startOfDay();
  const start = new Date(today);
  start.setDate(start.getDate() - 6);

  const logs = await prisma.dailyLog.findMany({
    where: { userId: DEMO_USER_ID, date: { gte: start, lte: today } },
    orderBy: { date: 'asc' },
  });

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const data = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const log = logs.find((l) => l.date.toDateString() === d.toDateString());
    return {
      label: days[i],
      calories: log?.calories ?? 0,
    };
  });

  res.json(data);
});

router.post('/', async (req, res) => {
  const parsed = mealSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid meal data' });
  }

  const today = startOfDay();
  const meal = await prisma.meal.create({
    data: {
      userId: DEMO_USER_ID,
      date: today,
      type: parsed.data.type,
      name: parsed.data.name,
      calories: parsed.data.calories,
      protein: parsed.data.protein ?? 0,
      carbs: parsed.data.carbs ?? 0,
      fat: parsed.data.fat ?? 0,
      emoji: parsed.data.emoji ?? '🍽️',
      bgColor: parsed.data.bgColor ?? '#E1F5EE',
    },
  });

  await recalcDailyLog(DEMO_USER_ID, today);
  res.status(201).json(meal);
});

router.delete('/:id', async (req, res) => {
  const today = startOfDay();
  const meal = await prisma.meal.findFirst({
    where: { id: req.params.id, userId: DEMO_USER_ID },
  });
  if (!meal) return res.status(404).json({ error: 'Meal not found' });

  await prisma.meal.delete({ where: { id: meal.id } });
  await recalcDailyLog(DEMO_USER_ID, today);
  res.json({ ok: true });
});

function buildTip(
  totals: { calories: number; protein: number; carbs: number; fat: number },
  profile: { proteinTarget: number; dailyCalories: number } | null
) {
  if (!profile) return 'Log your meals to get personalized tips.';
  const proteinGap = profile.proteinTarget - totals.protein;
  if (proteinGap > 10) {
    return `You're ${Math.round(proteinGap)}g short on protein. Try adding Greek yogurt or a boiled egg to your next meal.`;
  }
  const calGap = profile.dailyCalories - totals.calories;
  if (calGap > 400) return `You have ${calGap} kcal left today — room for a balanced dinner.`;
  if (calGap < 0) return `You're ${Math.abs(calGap)} kcal over target. Consider a lighter next meal.`;
  return "You're on track today. Keep it up!";
}

export default router;
