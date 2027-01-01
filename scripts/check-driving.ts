// Validate the 自駕車 topic data: npx tsx scripts/check-driving.ts [--dir research/staging/driving] [--only cars,tech]
import { drivingCars, drivingFuture, drivingMarket, drivingSafety, drivingServices, drivingTech } from '../src/schemas/driving';
import { checkTopic } from './lib/topic-check';

checkTopic('driving', { services: drivingServices, cars: drivingCars, tech: drivingTech, safety: drivingSafety, market: drivingMarket, future: drivingFuture });
