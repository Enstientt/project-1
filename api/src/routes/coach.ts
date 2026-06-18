import { Router } from 'express';
import { DEMO_USER_ID, prisma, startOfDay } from '../lib/prisma';
import { chatWithCoach } from '../services/openai';

const router = Router();

router.get('/messages', async (_req, res) => {
  const messages = await prisma.chatMessage.findMany({
    where: { userId: DEMO_USER_ID },
    orderBy: { createdAt: 'asc' },
  });
  res.json(messages);
});

router.post('/chat', async (req, res) => {
  const message = String(req.body.message || '').trim();
  if (!message) return res.status(400).json({ error: 'Message required' });

  const today = startOfDay();
  const [user, profile, meals, log] = await Promise.all([
    prisma.user.findUnique({ where: { id: DEMO_USER_ID } }),
    prisma.profile.findUnique({ where: { userId: DEMO_USER_ID } }),
    prisma.meal.findMany({ where: { userId: DEMO_USER_ID, date: today } }),
    prisma.dailyLog.findUnique({ where: { userId_date: { userId: DEMO_USER_ID, date: today } } }),
  ]);

  if (!user || !profile) return res.status(404).json({ error: 'User not found' });

  const result = await chatWithCoach(
    {
      userId: DEMO_USER_ID,
      userName: user.name,
      profile,
      todayMeals: meals,
      todayTotals: log || { calories: 0, protein: 0, carbs: 0, fat: 0 },
    },
    message
  );

  res.json(result);
});

export default router;
