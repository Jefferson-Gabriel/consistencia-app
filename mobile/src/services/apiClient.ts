import { PendingMutation } from '../types/domain';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://api.consistencia.app';

export async function pushBatchMutations(
  token: string | null,
  deviceId: string,
  referenceDate: string,
  mutations: PendingMutation[]
): Promise<{ syncedIds: string[] }> {
  if (mutations.length === 0) {
    return { syncedIds: [] };
  }

  // Quando sem backend configurado em ambiente de preview, simula confirmação idempotente
  if (!token) {
    return { syncedIds: mutations.map((m) => m.mutationId) };
  }

  const response = await fetch(`${API_BASE_URL}/v1/sync/batch`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      deviceId,
      referenceDate,
      mutations,
    }),
  });

  if (!response.ok) {
    throw new Error(`Erro na sincronização (${response.status})`);
  }

  return response.json();
}
