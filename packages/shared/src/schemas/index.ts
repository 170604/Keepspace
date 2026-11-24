export * from './auth';
export * from './host';
export * from './listing';
export * from './admin';
export * from './booking';
export * from './inventory';

import { z } from 'zod';
import { STORAGE_TYPES } from '../constants';

export const geoCoordinateSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const storageTypeSchema = z.enum(STORAGE_TYPES);

export const smokeTestSchema = z.object({
  name: z.string().min(1),
  timestamp: z.number(),
});
