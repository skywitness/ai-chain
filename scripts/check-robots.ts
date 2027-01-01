// Validate the 機器人 topic data: npx tsx scripts/check-robots.ts [--dir research/staging/robots] [--only parts,catalog/others]
import { robotBrains, robotCatalog, robotFuture, robotMarket, robotParts, robotStart, robotWork } from '../src/schemas/robots';
import { checkTopic } from './lib/topic-check';

checkTopic('robots', { parts: robotParts, brains: robotBrains, work: robotWork, market: robotMarket, start: robotStart, future: robotFuture }, robotCatalog);
