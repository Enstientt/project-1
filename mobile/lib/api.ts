import { API_URL } from '@/constants/Theme';

export type Profile = {
  currentWeight: number;
  goalWeight: number;
  heightCm: number;
  dailyCalories: number;
  goal: string;
  allergies: string[];
  preferences: string[];
  dietPlanName: string;
  dietPlanDesc: string;
  streak: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
};

export type Meal = {
  id: string;
  type: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  emoji: string;
  bgColor: string;
};

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
};

export type ProductScan = {
  product: {
    barcode: string;
    name: string;
    serving: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    emoji: string;
  };
  verdict: 'good' | 'ok' | 'limit';
  aiVerdict: string;
};

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  getProfile: () => request<{ user: { name: string }; profile: Profile }>('/api/profile'),
  updateProfile: (data: Partial<Profile>) =>
    request<Profile>('/api/profile', { method: 'PUT', body: JSON.stringify(data) }),
  logWeight: (weight: number) =>
    request('/api/profile/weight', { method: 'POST', body: JSON.stringify({ weight }) }),
  getWeightHistory: () =>
    request<{ date: string; weight: number }[]>('/api/profile/weight/history'),
  getToday: () =>
    request<{
      meals: Meal[];
      totals: { calories: number; protein: number; carbs: number; fat: number };
      tip: string;
      targets: Profile | null;
    }>('/api/meals/today'),
  getWeekly: () => request<{ label: string; calories: number }[]>('/api/meals/weekly'),
  logMeal: (meal: {
    type: string;
    name: string;
    calories: number;
    protein?: number;
    carbs?: number;
    fat?: number;
    emoji?: string;
  }) => request<Meal>('/api/meals', { method: 'POST', body: JSON.stringify(meal) }),
  deleteMeal: (id: string) => request(`/api/meals/${id}`, { method: 'DELETE' }),
  getMessages: () => request<ChatMessage[]>('/api/coach/messages'),
  sendMessage: (message: string) =>
    request<{ reply: string; mealsUpdated: boolean; planUpdated: boolean }>('/api/coach/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  lookupProduct: (barcode: string) => request<ProductScan>(`/api/products/${barcode}`),
  logProduct: (payload: ProductScan & { barcode: string }) =>
    request('/api/products/log', { method: 'POST', body: JSON.stringify(payload) }),
  getRecentScans: () =>
    request<
      {
        id: string;
        productName: string;
        calories: number;
        verdict: string;
        emoji: string;
      }[]
    >('/api/products'),
};
