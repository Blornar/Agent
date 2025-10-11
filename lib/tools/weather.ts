import { z } from 'zod';

export const weatherToolSchema = z.object({
  location: z.string().describe('Location to fetch the weather for'),
  unit: z.enum(['c', 'f']).default('c')
});

export type WeatherToolInput = z.infer<typeof weatherToolSchema>;

export interface WeatherObservation {
  summary: string;
  temperature: number;
  unit: 'c' | 'f';
}

export async function getWeather({
  location,
  unit
}: WeatherToolInput): Promise<WeatherObservation> {
  const base = 20 + Math.round(Math.random() * 5);
  const temperature = unit === 'c' ? base : Math.round(base * 1.8 + 32);
  return {
    summary: `Skies are clear over ${location}.`,
    temperature,
    unit
  };
}
