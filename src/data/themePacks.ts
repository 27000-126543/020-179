import type { ThemePack, Panel, ThemeType } from '../types';

const img = (theme: ThemeType, i: number) =>
  `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=${encodeURIComponent(
    theme === 'romance'
      ? `manga style romance comic panel ${i}, shoujo manga, soft lighting, pastel colors, emotional scene, line art, japan manga aesthetic`
      : theme === 'suspense'
      ? `manga style suspense thriller comic panel ${i}, dark shadows, dramatic lighting, mystery atmosphere, seinen manga, gritty line art`
      : `manga style comedy comic panel ${i}, exaggerated expressions, slapstick humor, vibrant colors, shonen manga, funny scene`
  )}&image_size=portrait_4_3`;

const romancePanels: Panel[] = [
  { id: 'r1', index: 1, theme: 'romance', imageUrl: img('romance', 1), description: '教室窗边，女主独自看书', isKeyFrame: false, emotionalTag: 'daily' },
  { id: 'r2', index: 2, theme: 'romance', imageUrl: img('romance', 2), description: '男主经过，不经意的对视', isKeyFrame: false, emotionalTag: 'build' },
  { id: 'r3', index: 3, theme: 'romance', imageUrl: img('romance', 3), description: '女主慌张低下头，脸红', isKeyFrame: true, rhythmTip: '这里放个心跳气泡更有感觉哦～', emotionalTag: 'climax' },
  { id: 'r4', index: 4, theme: 'romance', imageUrl: img('romance', 4), description: '男主微笑递上一本书', isKeyFrame: false, emotionalTag: 'build' },
  { id: 'r5', index: 5, theme: 'romance', imageUrl: img('romance', 5), description: '两人在图书馆相遇', isKeyFrame: false, emotionalTag: 'daily' },
  { id: 'r6', index: 6, theme: 'romance', imageUrl: img('romance', 6), description: '雨天同撑一把伞', isKeyFrame: true, rhythmTip: '此处停顿，让读者感受浪漫氛围～', emotionalTag: 'climax' },
  { id: 'r7', index: 7, theme: 'romance', imageUrl: img('romance', 7), description: '夕阳下的告白场景', isKeyFrame: true, rhythmTip: '告白前放长停顿更有张力！', emotionalTag: 'twist' },
  { id: 'r8', index: 8, theme: 'romance', imageUrl: img('romance', 8), description: '两人牵手背影', isKeyFrame: true, rhythmTip: '结尾冲击！这个画面放在最后超完美', emotionalTag: 'ending' },
];

const suspensePanels: Panel[] = [
  { id: 's1', index: 1, theme: 'suspense', imageUrl: img('suspense', 1), description: '深夜，空荡的走廊', isKeyFrame: false, emotionalTag: 'build' },
  { id: 's2', index: 2, theme: 'suspense', imageUrl: img('suspense', 2), description: '主角发现一扇半开的门', isKeyFrame: false, emotionalTag: 'build' },
  { id: 's3', index: 3, theme: 'suspense', imageUrl: img('suspense', 3), description: '门缝透出诡异光线', isKeyFrame: true, rhythmTip: '这里加停顿，恐怖感翻倍！', emotionalTag: 'climax' },
  { id: 's4', index: 4, theme: 'suspense', imageUrl: img('suspense', 4), description: '房间内空无一人', isKeyFrame: false, emotionalTag: 'build' },
  { id: 's5', index: 5, theme: 'suspense', imageUrl: img('suspense', 5), description: '桌上摆着神秘信件', isKeyFrame: false, emotionalTag: 'build' },
  { id: 's6', index: 6, theme: 'suspense', imageUrl: img('suspense', 6), description: '信上写着：快跑', isKeyFrame: true, rhythmTip: '反转！惊讶气泡安排上～', emotionalTag: 'twist' },
  { id: 's7', index: 7, theme: 'suspense', imageUrl: img('suspense', 7), description: '门外传来脚步声', isKeyFrame: true, rhythmTip: '短停顿×3，心跳感拉满', emotionalTag: 'climax' },
  { id: 's8', index: 8, theme: 'suspense', imageUrl: img('suspense', 8), description: '门把手缓缓转动', isKeyFrame: false, emotionalTag: 'build' },
  { id: 's9', index: 9, theme: 'suspense', imageUrl: img('suspense', 9), description: '主角震惊回头的脸', isKeyFrame: true, rhythmTip: '这里留白+惊讶=神级反转！', emotionalTag: 'twist' },
  { id: 's10', index: 10, theme: 'suspense', imageUrl: img('suspense', 10), description: '黑屏，出现神秘微笑', isKeyFrame: true, rhythmTip: '终极悬念结尾！', emotionalTag: 'ending' },
];

const comedyPanels: Panel[] = [
  { id: 'c1', index: 1, theme: 'comedy', imageUrl: img('comedy', 1), description: '主角起床，元气满满', isKeyFrame: false, emotionalTag: 'daily' },
  { id: 'c2', index: 2, theme: 'comedy', imageUrl: img('comedy', 2), description: '发现闹钟没响，睡过头', isKeyFrame: true, rhythmTip: '此处加惊讶气泡，笑料翻倍！', emotionalTag: 'climax' },
  { id: 'c3', index: 3, theme: 'comedy', imageUrl: img('comedy', 3), description: '慌乱穿衣服', isKeyFrame: false, emotionalTag: 'build' },
  { id: 'c4', index: 4, theme: 'comedy', imageUrl: img('comedy', 4), description: '冲出家门撞到电线杆', isKeyFrame: true, rhythmTip: '撞到前停顿，笑点更足！', emotionalTag: 'climax' },
  { id: 'c5', index: 5, theme: 'comedy', imageUrl: img('comedy', 5), description: '上课迟到站在教室门口', isKeyFrame: false, emotionalTag: 'build' },
  { id: 'c6', index: 6, theme: 'comedy', imageUrl: img('comedy', 6), description: '全班回头注视', isKeyFrame: false, emotionalTag: 'build' },
  { id: 'c7', index: 7, theme: 'comedy', imageUrl: img('comedy', 7), description: '发现穿了两只不一样的鞋', isKeyFrame: true, rhythmTip: '停顿+问号气泡=爆笑', emotionalTag: 'twist' },
  { id: 'c8', index: 8, theme: 'comedy', imageUrl: img('comedy', 8), description: '老师一脸黑线', isKeyFrame: false, emotionalTag: 'build' },
  { id: 'c9', index: 9, theme: 'comedy', imageUrl: img('comedy', 9), description: '主角尴尬到石化', isKeyFrame: true, rhythmTip: '长停顿，尴尬溢出屏幕', emotionalTag: 'climax' },
  { id: 'c10', index: 10, theme: 'comedy', imageUrl: img('comedy', 10), description: '下课后被好友嘲笑', isKeyFrame: false, emotionalTag: 'daily' },
  { id: 'c11', index: 11, theme: 'comedy', imageUrl: img('comedy', 11), description: '回家路上被狗追', isKeyFrame: false, emotionalTag: 'build' },
  { id: 'c12', index: 12, theme: 'comedy', imageUrl: img('comedy', 12), description: '今日份不幸结束，明日再战', isKeyFrame: true, rhythmTip: '搞笑结局留余韵！', emotionalTag: 'ending' },
];

export const THEME_PACKS: Record<ThemeType, ThemePack> = {
  romance: {
    type: 'romance',
    name: '恋爱物语',
    tagline: '心跳加速的青春剧场',
    coverColor: 'from-pink-500 via-rose-400 to-red-400',
    emoji: '💘',
    tags: ['青春', '校园', '甜宠'],
    panelCount: 8,
    workTitle: '窗边的你的侧脸',
    workAuthor: '漫画家·小樱',
    panels: romancePanels,
    correctOrder: romancePanels.map((p) => p.id),
  },
  suspense: {
    type: 'suspense',
    name: '暗夜迷踪',
    tagline: '每一格都是线索',
    coverColor: 'from-slate-900 via-indigo-900 to-zinc-800',
    emoji: '🔍',
    tags: ['悬疑', '反转', '烧脑'],
    panelCount: 10,
    workTitle: '第十三个访客',
    workAuthor: '漫画家·雾岛',
    panels: suspensePanels,
    correctOrder: suspensePanels.map((p) => p.id),
  },
  comedy: {
    type: 'comedy',
    name: '爆笑日常',
    tagline: '今天也要元气满满地翻车',
    coverColor: 'from-amber-400 via-yellow-300 to-orange-400',
    emoji: '🤣',
    tags: ['搞笑', '日常', '校园'],
    panelCount: 12,
    workTitle: '不幸先生的平凡一天',
    workAuthor: '漫画家·哈哈君',
    panels: comedyPanels,
    correctOrder: comedyPanels.map((p) => p.id),
  },
};

export const HOT_WORKS = [
  { id: 'w1', title: '星之轨迹', cover: '⭐', author: '星野', theme: 'romance' as ThemeType },
  { id: 'w2', title: '迷雾之森', cover: '🌲', author: '深林', theme: 'suspense' as ThemeType },
  { id: 'w3', title: '魔王上班族', cover: '👹', author: '山田', theme: 'comedy' as ThemeType },
  { id: 'w4', title: '放学后的秘密', cover: '🎒', author: '青叶', theme: 'romance' as ThemeType },
  { id: 'w5', title: '第七号档案', cover: '📁', author: '黑木', theme: 'suspense' as ThemeType },
];

const TITLE_POOL = {
  90: ['神级排版师', '节奏大师', '原作破壁人', '剧情操盘手', '漫画之神附体'],
  80: ['反转大师', '节奏鬼才', '细节控', '氛围营造者', '分镜魔法师'],
  70: ['新晋剪辑师', '有内味了', '搞笑担当', '悬念制造机', '分镜小天才'],
  60: ['潜力新星', '入门排版师', '脑洞选手', '节奏学徒', '漫画爱好者'],
  0: ['灵魂排版师', '自由艺术家', '解构主义者', '实验派先锋', '野路子大师'],
};

const COMMENT_POOL = {
  romance: [
    '这排版让我梦回初恋！',
    '甜到掉牙了，作者本人看到都要夸！',
    '心跳节奏拿捏得恰到好处～',
    '这个结局我可以看一百遍！',
    '分镜比原作还要懂少女心！',
  ],
  suspense: [
    '鸡皮疙瘩掉一地！',
    '这悬念感， Hitchcock 都要拜师！',
    '反转节奏简直绝了，头皮发麻！',
    '读者：求求你快告诉我答案！',
    '这个留白是专业级的！',
  ],
  comedy: [
    '笑到隔壁邻居来敲门！',
    '笑点踩得比郭德纲还准！',
    '这个梗我能笑一年哈哈哈哈！',
    '你的喜剧天赋被漫画之神眷顾了！',
    '笑中带泪，这就是喜剧的最高境界！',
  ],
};

const AUTHOR_COMMENTS = [
  '（作者默默记下了这个排版...）',
  '原作作者：学到了，下话就这么画！',
  '作者表示：这比我想的还要有趣！',
  '编辑：这个排版必须上封面！',
  '读者评论区：求求你当漫画作者吧！',
];

const NICKNAMES = [
  '漫画学徒小A', '条漫爱好者', '分镜练习生', '排版小天才',
  '节奏控', '漫画星人', '分镜魔法师', '二次元搬运工',
];

export function randomTitle(score: number): string {
  const pool = score >= 90 ? TITLE_POOL[90]
    : score >= 80 ? TITLE_POOL[80]
    : score >= 70 ? TITLE_POOL[70]
    : score >= 60 ? TITLE_POOL[60]
    : TITLE_POOL[0];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function randomComment(theme: ThemeType): string {
  const pool = COMMENT_POOL[theme];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function randomAuthorComment(): string {
  return AUTHOR_COMMENTS[Math.floor(Math.random() * AUTHOR_COMMENTS.length)];
}

export function randomNickname(): string {
  return NICKNAMES[Math.floor(Math.random() * NICKNAMES.length)];
}
