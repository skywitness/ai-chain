// Validate the AI 伺服器供應鏈 topic data: npx tsx scripts/check-servers.ts [--dir research/staging/servers] [--only racks,parts]
import { serverFuture, serverMarket, serverParts, serverRacks, serverTech } from '../src/schemas/servers';
import { checkTopic } from './lib/topic-check';

checkTopic('servers', { racks: serverRacks, parts: serverParts, tech: serverTech, market: serverMarket, future: serverFuture });
