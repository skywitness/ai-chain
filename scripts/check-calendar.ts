// Validate the calendar data: npx tsx scripts/check-calendar.ts [--dir research/staging/calendar] [--only money,industry]
import { calendarFile } from '../src/schemas/calendar';
import { checkTopic } from './lib/topic-check';

checkTopic('calendar', { money: calendarFile, industry: calendarFile });
