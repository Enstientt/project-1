import { Router } from 'express';
import { z } from 'zod';
import { DEMO_USER_ID, prisma, startOfDay } from '../lib/prisma';

const router = Router();

const profileUpdateSchema = z.object({
  currentWeight: z.number().positive().optional(),
  goalWeight: z.number().positive().optional(),
  heightCm: z.number().positive().optional(),
  dailyCalories: z.number().int().positive().optional(),
  goal: z.string().min(1).optional(),
  allergies: z.array(z.string()).optional(),
  preferences: z.array(z.string()).optional(),
  dietPlanName: z.string().optional(),
  dietPlanDesc: z.string().optional(),
  proteinTarget: z.number().int().positive().optional(),
  carbsTarget: z.number().int().positive().optional(),
  fatTarget: z.number().int().positive().optional(),
});

router.get('/', async (_req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: DEMO_USER_ID },
    include: { profile: true },
  });
  if (!user?.profile) return res.status(404).json({ error: 'Profile not found' });
  res.json({ user: { id: user.id, name: user.name }, profile: user.profile });
});

router.put('/', async (req, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const profile = await prisma.profile.update({
    where: { userId: DEMO_USER_ID },
    data: parsed.data,
  });
  res.json(profile);
});

router.post('/weight', async (req, res) => {
  const weight = Number(req.body.weight);
  if (!Number.isFinite(weight) || weight <= 0) {
    return res.status(400).json({ error: 'Valid weight required' });
  }

  const today = startOfDay();
  const entry = await prisma.weightLog.upsert({
    where: { userId_date: { userId: DEMO_USER_ID, date: today } },
    update: { weight },
    create: { userId: DEMO_USER_ID, date: today, weight },
  });

  await prisma.profile.update({
    where: { userId: DEMO_USER_ID },
    data: { currentWeight: weight },
  });

  res.json(entry);
});

router.get('/weight/history', async (_req, res) => {
  const logs = await prisma.weightLog.findMany({
    where: { userId: DEMO_USER_ID },
    orderBy: { date: 'desc' },
    take: 14,
  });
  res.json(logs.reverse());
});

export default router;
