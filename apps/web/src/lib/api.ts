const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export type MealLog = {
  id: string;
  userId: string;
  title: string;
  description?: string | null;
  caloriesEstimate: number | null;
  proteinG: string | null;
  carbsG: string | null;
  fatG: string | null;
  status: string;
  mealTime?: string;
};

export type WhatsAppMessage = {
  id: string;
  userId: string;
  whatsappMessageId: string;
  type: string;
  text?: string | null;
  mediaKey?: string | null;
  mediaUrl?: string | null;
  createdAt: string;
};

export type User = {
  id: string;
  whatsappNumber: string;
  displayName?: string | null;
};

export async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`);
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json() as Promise<T>;
}

export async function patchMeal(id: string, input: Partial<MealLog>): Promise<MealLog> {
  const response = await fetch(`${apiUrl}/api/meal-logs/${id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json() as Promise<MealLog>;
}
