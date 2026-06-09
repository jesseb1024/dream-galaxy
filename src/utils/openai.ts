const OPENAI_API_KEY_STORAGE = 'openai_api_key';
const FINE_TUNED_MODEL_STORAGE = 'openai_fine_tuned_model';
const DEFAULT_FINE_TUNED_MODEL = 'ft:gpt-4o-mini-2024-07-18:jesstech:dreamanalysis:CvhCGOnQ';

export function getApiKey(): string | null {
  return localStorage.getItem(OPENAI_API_KEY_STORAGE);
}

export function setApiKey(key: string): void {
  localStorage.setItem(OPENAI_API_KEY_STORAGE, key);
}

export function clearApiKey(): void {
  localStorage.removeItem(OPENAI_API_KEY_STORAGE);
}

export function getFineTunedModel(): string {
  return localStorage.getItem(FINE_TUNED_MODEL_STORAGE) || DEFAULT_FINE_TUNED_MODEL;
}

export function setFineTunedModel(modelId: string): void {
  localStorage.setItem(FINE_TUNED_MODEL_STORAGE, modelId);
}

export function clearFineTunedModel(): void {
  localStorage.removeItem(FINE_TUNED_MODEL_STORAGE);
}

export async function generateClusterLabel(
  apiKey: string,
  dreamTexts: string[],
  modelId?: string
): Promise<string> {
  const sampleTexts = dreamTexts.slice(0, 5).join('\n---\n');
  const model = modelId || getFineTunedModel();
  
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model,
      messages: [
        {
          role: 'system',
          content: 'You are a semantic analysis assistant. Provide a concise 2-3 word label that captures the common theme of these dream narratives.',
        },
        {
          role: 'user',
          content: `Analyze these dream texts and provide a semantic label:\n\n${sampleTexts}`,
        },
      ],
      max_tokens: 20,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`OpenAI API error: ${response.statusText} - ${errorData.error?.message || ''}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content?.trim() || 'Unlabeled Cluster';
}

