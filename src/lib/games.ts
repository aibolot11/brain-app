export type Category = 'memory' | 'speed' | 'logic' | 'attention';
export type GameId = 'memory' | 'reaction' | 'math' | 'stroop' | 'sequence' | 'odd';

export const CATEGORIES: Record<Category, { name: string; color: string; emoji: string }> = {
  memory: { name: 'Память', color: '#7C5CFF', emoji: '🧠' },
  speed: { name: 'Скорость', color: '#FFB547', emoji: '⚡' },
  logic: { name: 'Логика', color: '#2ED47A', emoji: '🧩' },
  attention: { name: 'Внимание', color: '#3DB2FF', emoji: '🎯' },
};

export type GameMeta = {
  id: GameId;
  title: string;
  emoji: string;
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
    emoji: '🔲',
    category: 'memory',
    short: 'Запомни и повтори',
    rules: 'Клетки загораются по очереди. Повтори их в том же порядке. С каждым раундом цепочка длиннее.',
    maxRef: 60,
    unit: 'очков',
  },
  {
    id: 'reaction',
    title: 'Реакция',
    emoji: '⚡',
    category: 'speed',
    short: 'Жми, когда станет зелёным',
    rules: 'Жди, пока экран станет зелёным, и сразу нажимай. Нажмёшь раньше — штраф. 5 попыток.',
    maxRef: 500,
    unit: 'очков',
  },
  {
    id: 'math',
    title: 'Устный счёт',
    emoji: '🔢',
    category: 'speed',
    short: 'Примеры на скорость',
    rules: 'Реши как можно больше примеров за 60 секунд. Ошибка отнимает 3 секунды.',
    maxRef: 30,
    unit: 'верно',
  },
  {
    id: 'stroop',
    title: 'Цвет слова',
    emoji: '🎨',
    category: 'attention',
    short: 'Цвет, а не слово',
    rules: 'Выбирай ЦВЕТ, которым написано слово, а не то, что написано. 45 секунд.',
    maxRef: 35,
    unit: 'очков',
  },
  {
    id: 'sequence',
    title: 'Ряды чисел',
    emoji: '🧩',
    category: 'logic',
    short: 'Найди закономерность',
    rules: 'Определи, какое число продолжает ряд. 60 секунд.',
    maxRef: 14,
    unit: 'верно',
  },
  {
    id: 'odd',
    title: 'Найди лишнее',
    emoji: '👀',
    category: 'attention',
    short: 'Один не такой, как все',
    rules: 'Найди символ, который отличается от остальных. Поле растёт. 60 секунд.',
    maxRef: 25,
    unit: 'найдено',
  },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id);

export const toBrainPoints = (id: GameId, score: number) => {
  const g = gameById(id);
  if (!g) return 0;
  return Math.max(0, Math.min(100, Math.round((score / g.maxRef) * 100)));
};
