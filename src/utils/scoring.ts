import type { TimelineItem, ScoreResult, ThemeType, Panel } from '../types';
import { randomTitle, randomComment, randomAuthorComment, THEME_PACKS } from '../data/themePacks';

function lcsLength(a: string[], b: string[]): number {
  const n = a.length;
  const m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
      else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[n][m];
}

function isPause(item: TimelineItem | undefined): boolean {
  if (!item || item.kind !== 'decoration') return false;
  return item.decoration.type.startsWith('pause');
}

function isBubble(item: TimelineItem | undefined): boolean {
  if (!item || item.kind !== 'decoration') return false;
  return item.decoration.type.startsWith('bubble');
}

function isTitle(item: TimelineItem | undefined): boolean {
  return !!item && item.kind === 'decoration' && item.decoration.type === 'chapter-title';
}

export function calculateScore(
  timeline: TimelineItem[],
  theme: ThemeType
): ScoreResult {
  const pack = THEME_PACKS[theme];
  const correctOrder = pack.correctOrder;
  const panelMap = new Map(pack.panels.map(p => [p.id, p]));

  const userPanelOrder = timeline
    .filter((t): t is { kind: 'panel'; panelId: string } => t.kind === 'panel')
    .map(t => t.panelId);

  const totalPanels = userPanelOrder.length || 1;

  // 1. 顺序相似度分 (满分40)
  const lcs = lcsLength(userPanelOrder, correctOrder);
  const orderScore = Math.round((lcs / Math.max(totalPanels, correctOrder.length)) * 40);

  // 2. 节奏留白分 (满分30)
  let rhythmScore = 0;
  let keyPauseMatches = 0;
  const pausePositions: number[] = [];

  timeline.forEach((item, idx) => {
    if (item.kind === 'panel') {
      const panel = panelMap.get(item.panelId);
      if (panel?.isKeyFrame && isPause(timeline[idx - 1])) {
        keyPauseMatches++;
      }
    }
    if (isPause(item)) pausePositions.push(idx);
  });

  const pauseBonus = Math.min(keyPauseMatches * 10, 20);

  let distributionScore = 0;
  if (pausePositions.length >= 2) {
    const intervals = pausePositions.slice(1).map((pos, i) => pos - pausePositions[i]);
    const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance = intervals.reduce((a, b) => a + (b - mean) ** 2, 0) / intervals.length;
    const stdDev = Math.sqrt(variance);
    const timelineLen = timeline.length;
    distributionScore = Math.max(0, Math.round(10 - (stdDev / (timelineLen / 3)) * 10));
  } else if (pausePositions.length === 1) {
    distributionScore = 5;
  }

  rhythmScore = pauseBonus + distributionScore;

  // 3. 结尾冲击分 (满分20)
  let endingScore = 5;
  const reversedPanels = [...userPanelOrder].reverse();
  for (let i = 0; i < reversedPanels.length && i < 4; i++) {
    const panel = panelMap.get(reversedPanels[i]);
    if (panel?.isKeyFrame || panel?.emotionalTag === 'ending' || panel?.emotionalTag === 'twist') {
      if (i < 2) endingScore = 20;
      else endingScore = 12;
      break;
    }
  }

  // 4. 创意加分 (满分10)
  let creativityScore = 0;
  let bubbleTypes = new Set<string>();
  let pauseCount = 0;
  let hasTitle = false;

  timeline.forEach(item => {
    if (isPause(item)) pauseCount++;
    if (item.kind === 'decoration' && item.decoration.type.startsWith('bubble')) {
      bubbleTypes.add(item.decoration.type);
    }
    if (isTitle(item)) hasTitle = true;
  });

  if (hasTitle) creativityScore += 4;
  if (bubbleTypes.size >= 2) creativityScore += 3;
  if (pauseCount >= 3 && pauseCount <= 5) creativityScore += 3;

  // 总分
  const totalScore = Math.min(100, orderScore + rhythmScore + creativityScore + endingScore);

  // 戏剧性三屏（海报用）：找关键帧位置+首尾
  const dramaticScreens: number[] = [];
  const keyPanelIndices: number[] = [];
  timeline.forEach((item, idx) => {
    if (item.kind === 'panel') {
      const panel = panelMap.get(item.panelId);
      if (panel?.isKeyFrame) keyPanelIndices.push(idx);
    }
  });

  const allPanelIndices = timeline
    .map((item, idx) => ({ item, idx }))
    .filter(x => x.item.kind === 'panel')
    .map(x => x.idx);

  if (allPanelIndices.length >= 3) {
    const start = allPanelIndices[Math.floor(allPanelIndices.length * 0.2)];
    const middle = keyPanelIndices.length > 0
      ? keyPanelIndices[Math.floor(keyPanelIndices.length / 2)]
      : allPanelIndices[Math.floor(allPanelIndices.length / 2)];
    const end = allPanelIndices[allPanelIndices.length - 1];
    dramaticScreens.push(start, middle, end);
  } else {
    dramaticScreens.push(0, 1, Math.min(2, timeline.length - 1));
  }

  return {
    totalScore,
    orderScore,
    rhythmScore,
    creativityScore,
    endingScore,
    title: randomTitle(totalScore),
    comment: randomComment(theme),
    authorComment: randomAuthorComment(),
    dramaticScreens,
  };
}

export function getPanelById(panelId: string, theme: ThemeType): Panel | undefined {
  return THEME_PACKS[theme].panels.find(p => p.id === panelId);
}
