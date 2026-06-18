import OpenAI from 'openai';
import { prisma } from '../lib/prisma';
import type { ProductInfo } from './openfoodfacts';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

type MealInput = {
  type: string;
  name: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  emoji?: string;
  bgColor?: string;
};

type CoachContext = {
  userId: string;
  userName: string;
  profile: {
    dailyCalories: number;
    goal: string;
    allergies: string[];
    preferences: string[];
    dietPlanName: string;
    dietPlanDesc: string;
    proteinTarget: number;
    carbsTarget: number;
    fatTarget: number;
  };
  todayMeals: MealInput[];
  todayTotals: { calories: number; protein: number; carbs: number; fat: number };
};

const coachTools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'update_meals',
      description: 'Replace or update the user meal list for today when they ask to change meals, swap items, or get a new meal plan.',
      parameters: {
        type: 'object',
        properties: {
          meals: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', description: 'Breakfast, Lunch, Dinner, or Snack' },
                name: { type: 'string' },
                calories: { type: 'number' },
                protein: { type: 'number' },
                carbs: { type: 'number' },
                fat: { type: 'number' },
                emoji: { type: 'string' },
                bgColor: { type: 'string' },
              },
              required: ['type', 'name', 'calories'],
            },
          },
        },
        required: ['meals'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_diet_plan',
      description: 'Update the user diet plan name, description, or preference tags.',
      parameters: {
        type: 'object',
        properties: {
          dietPlanName: { type: 'string' },
          dietPlanDesc: { type: 'string' },
          preferences: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
];

function buildSystemPrompt(ctx: CoachContext) {
  return `You are a friendly AI nutrition coach in the Diet Coach mobile app.
Keep replies short (2-4 sentences), practical, and warm.
User: ${ctx.userName}
Goal: ${ctx.profile.goal}
Daily calories: ${ctx.profile.dailyCalories}
Allergies: ${ctx.profile.allergies.join(', ') || 'none'}
Preferences: ${ctx.profile.preferences.join(', ') || 'none'}
Current diet plan: ${ctx.profile.dietPlanName}
Today's intake so far: ${ctx.todayTotals.calories} kcal (P ${ctx.todayTotals.protein}g, C ${ctx.todayTotals.carbs}g, F ${ctx.todayTotals.fat}g)
Today's meals: ${ctx.todayMeals.map((m) => `${m.type}: ${m.name} (${m.calories} kcal)`).join('; ') || 'none logged'}

When the user asks to change, swap, or regenerate meals, call update_meals.
When they ask to change their overall diet approach, call update_diet_plan.
Always respect allergies and preferences.`;
}

async function applyMealUpdate(userId: string, meals: MealInput[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  await prisma.meal.deleteMany({ where: { userId, date: today } });
  if (meals.length) {
    await prisma.meal.createMany({
      data: meals.map((m) => ({
        userId,
        type: m.type,
        name: m.name,
        calories: m.calories,
        protein: m.protein ?? 0,
        carbs: m.carbs ?? 0,
        fat: m.fat ?? 0,
        emoji: m.emoji ?? '🍽️',
        bgColor: m.bgColor ?? '#E1F5EE',
        date: today,
      })),
    });
  }

  const totals = meals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      protein: acc.protein + (m.protein ?? 0),
      carbs: acc.carbs + (m.carbs ?? 0),
      fat: acc.fat + (m.fat ?? 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  await prisma.dailyLog.upsert({
    where: { userId_date: { userId, date: today } },
    update: totals,
    create: { userId, date: today, ...totals },
  });
}

export async function chatWithCoach(ctx: CoachContext, userMessage: string) {
  const history = await prisma.chatMessage.findMany({
    where: { userId: ctx.userId },
    orderBy: { createdAt: 'asc' },
    take: 20,
  });

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: buildSystemPrompt(ctx) },
    ...history.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
    { role: 'user', content: userMessage },
  ];

  if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY.includes('your-openai')) {
    const fallback =
      "I'm running in demo mode without an OpenAI key. Add OPENAI_API_KEY to api/.env to enable live coaching.";
    await prisma.chatMessage.createMany({
      data: [
        { userId: ctx.userId, role: 'user', content: userMessage },
        { userId: ctx.userId, role: 'assistant', content: fallback },
      ],
    });
    return { reply: fallback, mealsUpdated: false, planUpdated: false };
  }

  let mealsUpdated = false;
  let planUpdated = false;
  let reply = '';

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    tools: coachTools,
    tool_choice: 'auto',
  });

  const choice = completion.choices[0]?.message;
  reply = choice?.content || 'Here to help with your nutrition goals!';

  if (choice?.tool_calls?.length) {
    const followUpMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      ...messages,
      choice,
    ];

    for (const call of choice.tool_calls) {
      if (call.type !== 'function') continue;
      const args = JSON.parse(call.function.arguments || '{}');

      if (call.function.name === 'update_meals' && Array.isArray(args.meals)) {
        await applyMealUpdate(ctx.userId, args.meals);
        mealsUpdated = true;
      }

      if (call.function.name === 'update_diet_plan') {
        const data: Record<string, unknown> = {};
        if (args.dietPlanName) data.dietPlanName = args.dietPlanName;
        if (args.dietPlanDesc) data.dietPlanDesc = args.dietPlanDesc;
        if (args.preferences) data.preferences = args.preferences;
        if (Object.keys(data).length) {
          await prisma.profile.update({ where: { userId: ctx.userId }, data });
          planUpdated = true;
        }
      }

      followUpMessages.push({
        role: 'tool',
        tool_call_id: call.id,
        content: JSON.stringify({ success: true }),
      });
    }

    const followUp = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: followUpMessages,
    });
    reply = followUp.choices[0]?.message?.content || reply;
  }

  await prisma.chatMessage.createMany({
    data: [
      { userId: ctx.userId, role: 'user', content: userMessage },
      { userId: ctx.userId, role: 'assistant', content: reply },
    ],
  });

  return { reply, mealsUpdated, planUpdated };
}

export async function getProductVerdict(
  product: ProductInfo,
  profile: { allergies: string[]; dailyCalories: number; preferences: string[] },
  remainingCalories: number
) {
  const allergyHits = product.allergens.filter((a) =>
    profile.allergies.some((userA) => a.toLowerCase().includes(userA.toLowerCase()))
  );

  if (allergyHits.length) {
    return {
      verdict: 'limit' as const,
      text: `Contains allergens that match your profile (${allergyHits.join(', ')}). Avoid or choose an alternative.`,
    };
  }

  if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY.includes('your-openai')) {
    const verdict = product.calories > 300 ? 'ok' : 'good';
    return {
      verdict: verdict as 'good' | 'ok' | 'limit',
      text: `${product.name} has ${product.calories} kcal. You have about ${remainingCalories} kcal left today.`,
    };
  }

  const res = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content:
          'You are a nutrition coach. Reply with JSON only: {"verdict":"good"|"ok"|"limit","text":"1-2 sentence verdict"}',
      },
      {
        role: 'user',
        content: `Product: ${product.name}, ${product.calories} kcal, P${product.protein}g C${product.carbs}g F${product.fat}g. Allergies: ${profile.allergies.join(', ') || 'none'}. Preferences: ${profile.preferences.join(', ')}. Remaining calories: ${remainingCalories}.`,
      },
    ],
    response_format: { type: 'json_object' },
  });

  try {
    const parsed = JSON.parse(res.choices[0]?.message?.content || '{}');
    return {
      verdict: (parsed.verdict || 'ok') as 'good' | 'ok' | 'limit',
      text: parsed.text || 'Looks reasonable for your plan.',
    };
  } catch {
    return { verdict: 'ok' as const, text: 'Reasonable choice for your daily plan.' };
  }
}
