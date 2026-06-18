import { Router } from 'express';
import { DEMO_USER_ID, prisma, recalcDailyLog, startOfDay } from '../lib/prisma';
import { getProductVerdict } from '../services/openai';
import { fetchProductByBarcode } from '../services/openfoodfacts';

const router = Router();

router.get('/:barcode', async (req, res) => {
  const product = await fetchProductByBarcode(req.params.barcode);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const today = startOfDay();
  const [profile, log] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: DEMO_USER_ID } }),
    prisma.dailyLog.findUnique({ where: { userId_date: { userId: DEMO_USER_ID, date: today } } }),
  ]);

  const consumed = log?.calories ?? 0;
  const remaining = (profile?.dailyCalories ?? 2000) - consumed;
  const { verdict, text } = await getProductVerdict(
    product,
    {
      allergies: profile?.allergies ?? [],
      dailyCalories: profile?.dailyCalories ?? 2000,
      preferences: profile?.preferences ?? [],
    },
    remaining
  );

  res.json({ product, verdict, aiVerdict: text });
});

router.post('/log', async (req, res) => {
  const { barcode, product, verdict, aiVerdict } = req.body;
  if (!product?.name) return res.status(400).json({ error: 'Product required' });

  const scan = await prisma.scanRecord.create({
    data: {
      userId: DEMO_USER_ID,
      barcode: barcode || 'manual',
      productName: product.name,
      serving: product.serving || '',
      calories: product.calories,
      protein: product.protein ?? 0,
      carbs: product.carbs ?? 0,
      fat: product.fat ?? 0,
      verdict: verdict || 'ok',
      aiVerdict: aiVerdict || '',
      emoji: product.emoji || '🥫',
    },
  });

  const today = startOfDay();
  await prisma.meal.create({
    data: {
      userId: DEMO_USER_ID,
      date: today,
      type: 'Snack',
      name: product.name,
      calories: product.calories,
      protein: product.protein ?? 0,
      carbs: product.carbs ?? 0,
      fat: product.fat ?? 0,
      emoji: product.emoji || '🥫',
      bgColor: '#FAEEDA',
    },
  });

  await recalcDailyLog(DEMO_USER_ID, today);
  res.status(201).json(scan);
});

router.get('/', async (_req, res) => {
  const scans = await prisma.scanRecord.findMany({
    where: { userId: DEMO_USER_ID },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });
  res.json(scans);
});

export default router;
