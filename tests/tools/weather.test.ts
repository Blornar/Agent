import { describe, expect, it } from 'vitest';
import { getWeather, weatherToolSchema } from '@/lib/tools/weather';

describe('weather tool', () => {
  it('validates input using the schema', () => {
    const parsed = weatherToolSchema.parse({ location: 'London', unit: 'c' });
    expect(parsed.location).toBe('London');
  });

  it('returns a friendly forecast', async () => {
    const forecast = await getWeather({ location: 'San Francisco', unit: 'c' });
    expect(forecast.summary).toContain('San Francisco');
    expect(['c', 'f']).toContain(forecast.unit);
  });
});
