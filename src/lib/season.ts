// New Year season: snow, garland, bells and the festive music from 1 December to 14 January
// (players can turn it off in Settings).
import { getSettings, useSettings } from './settings';

export const inSeason = (d = new Date()) => (d.getMonth() === 11 && d.getDate() >= 1) || (d.getMonth() === 0 && d.getDate() <= 14);
export const festive = () => getSettings().ny !== false && inSeason();
export const useFestive = () => useSettings().ny !== false && inSeason();
/** One gift per season: the season is named by the year of its December */
export const seasonId = (d = new Date()) => String(d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear());
