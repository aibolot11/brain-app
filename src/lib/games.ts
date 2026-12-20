export const APP_VERSION = '3.0.0';

export type Category = 'memory' | 'speed' | 'logic' | 'attention';
export type GameId = 'memory' | 'reaction' | 'math' | 'stroop' | 'sequence' | 'odd' | 'pairs' | 'compare';

import type { IconName } from '../components/Icon';

export const CATEGORIES: Record<Category, { name: string; color: string; icon: IconName }> = {
  memory: { name: 'Память', color: '#b48cff', icon: 'brain' },
  speed: { name: 'Скорость', color: '#ffcf3f', icon: 'bolt' },
  logic: { name: 'Логика', color: '#3ddc97', icon: 'puzzle' },
  attention: { name: 'Внимание', color: '#4dc3ff', icon: 'target' },
};

export type GameMeta = {
  id: GameId;
  title: string;
  icon: IconName;
  category: Category;
  short: string;
  rules: string;
  /** Score treated as 100 brain points */
  maxRef: number;
  unit: string;
};

export const GAMES: GameMeta[] = [
  {
    id: 'memory',
    title: 'Цепочка',
    icon: 'grid',
    category: 'memory',
    short: 'Запомни и повтори',
    rules: 'Клетки загораются по очереди. Повтори их в том же порядке. С каждым раундом цепочка длиннее.',
    maxRef: 60,
    unit: 'очков',
  },
  {
    id: 'reaction',
    title: 'Реакция',
    icon: 'bolt',
    category: 'speed',
    short: 'Жми, когда станет зелёным',
    rules: 'Жди, пока экран станет зелёным, и сразу нажимай. Нажмёшь раньше — штраф. 5 попыток.',
    maxRef: 500,
    unit: 'очков',
  },
  {
    id: 'math',
    title: 'Устный счёт',
    icon: 'plusminus',
    category: 'speed',
    short: 'Примеры на скорость',
    rules: 'Реши как можно больше примеров за 60 секунд. Ошибка отнимает 3 секунды.',
    maxRef: 30,
    unit: 'верно',
  },
  {
    id: 'stroop',
    title: 'Цвет слова',
    icon: 'palette',
    category: 'attention',
    short: 'Цвет, а не слово',
    rules: 'Выбирай ЦВЕТ, которым написано слово, а не то, что написано. 45 секунд.',
    maxRef: 35,
    unit: 'очков',
  },
  {
    id: 'sequence',
    title: 'Ряды чисел',
    icon: 'chart',
    category: 'logic',
    short: 'Найди закономерность',
    rules: 'Определи, какое число продолжает ряд. 60 секунд.',
    maxRef: 14,
    unit: 'верно',
  },
  {
    id: 'odd',
    title: 'Найди лишнее',
    icon: 'eye',
    category: 'attention',
    short: 'Один не такой, как все',
    rules: 'Найди символ, который отличается от остальных. Поле растёт. 60 секунд.',
    maxRef: 25,
    unit: 'найдено',
  },
  {
    id: 'pairs',
    title: 'Пары',
    icon: 'cards',
    category: 'memory',
    short: 'Найди одинаковые',
    rules: 'Сначала все карточки видны на секунду — запоминай. Потом открывай по две и находи пары. Нашёл все — новое поле. 75 секунд.',
    maxRef: 20,
    unit: 'пар',
  },
  {
    id: 'compare',
    title: 'Что больше?',
    icon: 'scales',
    category: 'logic',
    short: 'Сравни выражения',
    rules: 'Посчитай в уме и нажми на выражение, которое больше. Если они равны — жми «Поровну». Ошибка −1 очко. 45 секунд.',
    maxRef: 25,
    unit: 'очков',
  },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id);

export const toBrainPoints = (id: GameId, score: number) => {
  const g = gameById(id);
  if (!g) return 0;
  return Math.max(0, Math.min(100, Math.round((score / g.maxRef) * 100)));
};
