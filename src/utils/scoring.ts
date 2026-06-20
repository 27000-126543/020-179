import type { TimelineItem, ScoreResult, ThemeType, Panel, RhythmAnalysis, RhythmIssue, PanelDiff, LayoutSummary, Draft, DraftComparison, ReaderFeedback, PanelIntent, SummaryTone } from '../types';
import { randomTitle, randomComment, randomAuthorComment, THEME_PACKS, randomNickname } from '../data/themePacks';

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
  theme: ThemeType,
  panelIntents: Record<string, import('../types').PanelIntent> = {}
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

  if (hasTitle) creativityScore += 3;
  if (bubbleTypes.size >= 2) creativityScore += 2;
  if (pauseCount >= 3 && pauseCount <= 5) creativityScore += 2;

  // 分镜意图加分
  const intentCount = Object.values(panelIntents).filter(i => i.reason.trim().length > 0).length;
  if (intentCount >= 3) creativityScore += 3;
  else if (intentCount >= 1) creativityScore += 1;

  const emphasisCount = Object.values(panelIntents).filter(i => i.emphasis).length;
  if (emphasisCount >= 2) creativityScore += 2;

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

export function analyzeRhythm(timeline: TimelineItem[], theme: ThemeType): RhythmAnalysis {
  const pack = THEME_PACKS[theme];
  const panelMap = new Map(pack.panels.map(p => [p.id, p]));
  const userPanelOrder = timeline
    .filter((t): t is { kind: 'panel'; panelId: string } => t.kind === 'panel')
    .map(t => t.panelId);

  const issues: RhythmIssue[] = [];
  const totalPanels = userPanelOrder.length;

  if (totalPanels === 0) {
    return {
      overall: 'needs-work',
      score: 0,
      issues: [{ type: 'info', category: 'opening', message: '开始拖入画格，看看你的节奏如何~' }],
      metrics: { openingPace: 0, rhythmDensity: 0, climaxPlacement: 0, endingImpact: 0, creativity: 0 },
      paceCurve: [],
    };
  }

  let openingPace = 60;
  if (totalPanels >= 3) {
    const firstThree = userPanelOrder.slice(0, 3).map(id => panelMap.get(id));
    const hasKeyInStart = firstThree.some(p => p?.isKeyFrame || p?.emotionalTag === 'build');
    if (hasKeyInStart) {
      openingPace = 85;
      issues.push({ type: 'success', category: 'opening', message: '开头就有看点！第一格就抓住了读者注意力' });
    } else {
      openingPace = 45;
      issues.push({
        type: 'warning',
        category: 'opening',
        message: '开头铺垫有点长哦',
        suggestion: '试试把关键情节往前挪，前3格要有钩子~'
      });
    }
  }

  let rhythmDensity = 50;
  let keyPauseMatches = 0;
  const pausePositions: number[] = [];
  timeline.forEach((item, idx) => {
    if (item.kind === 'panel') {
      const panel = panelMap.get(item.panelId);
      const prevItem = timeline[idx - 1];
      if (panel?.isKeyFrame && isPause(prevItem)) {
        keyPauseMatches++;
      }
    }
    if (isPause(item)) pausePositions.push(idx);
  });

  if (keyPauseMatches >= 2) {
    rhythmDensity = 85;
    issues.push({ type: 'success', category: 'rhythm', message: `节奏留白做得很棒！${keyPauseMatches}处关键帧前都有停顿` });
  } else if (keyPauseMatches === 1) {
    rhythmDensity = 65;
    issues.push({
      type: 'info',
      category: 'rhythm',
      message: '有一处关键留白很到位',
      suggestion: '试试在反转前也加个停顿，效果会翻倍~'
    });
  } else if (pausePositions.length === 0) {
    rhythmDensity = 30;
    issues.push({
      type: 'warning',
      category: 'rhythm',
      message: '还没有加任何留白哦',
      suggestion: '在反转或情绪关键点前加个停顿，读者会更有感觉~'
    });
  } else {
    rhythmDensity = 50;
    issues.push({
      type: 'info',
      category: 'rhythm',
      message: '有留白，但位置可以更精准',
      suggestion: '把停顿放在关键帧（带★标）前效果最好哦'
    });
  }

  let climaxPlacement = 50;
  const keyPanelIndices: number[] = [];
  userPanelOrder.forEach((pid, idx) => {
    const p = panelMap.get(pid);
    if (p?.isKeyFrame || p?.emotionalTag === 'twist' || p?.emotionalTag === 'climax') {
      keyPanelIndices.push(idx);
    }
  });

  if (keyPanelIndices.length > 0) {
    const lastKey = keyPanelIndices[keyPanelIndices.length - 1];
    const posRatio = lastKey / Math.max(totalPanels - 1, 1);
    if (posRatio >= 0.6 && posRatio <= 0.85) {
      climaxPlacement = 90;
      issues.push({ type: 'success', category: 'climax', message: '反转位置完美！黄金分割点左右最有冲击力' });
    } else if (posRatio < 0.5) {
      climaxPlacement = 40;
      issues.push({
        type: 'warning',
        category: 'climax',
        message: '反转来得有点早哦',
        suggestion: '把最精彩的反转往后挪一点，铺垫够了再爆发~'
      });
    } else {
      climaxPlacement = 70;
      issues.push({ type: 'info', category: 'climax', message: '高潮位置还不错，再往后一点点就完美了' });
    }
  }

  let endingImpact = 50;
  const reversedPanels = [...userPanelOrder].reverse();
  for (let i = 0; i < reversedPanels.length && i < 3; i++) {
    const p = panelMap.get(reversedPanels[i]);
    if (p?.isKeyFrame || p?.emotionalTag === 'ending' || p?.emotionalTag === 'twist') {
      if (i < 2) {
        endingImpact = 90;
        issues.push({ type: 'success', category: 'ending', message: '结尾太有冲击力了！最后一格是关键帧，完美收尾' });
      } else {
        endingImpact = 70;
        issues.push({ type: 'info', category: 'ending', message: '结尾还不错，如果关键帧再往前挪一格更有力量' });
      }
      break;
    }
  }
  if (endingImpact === 50) {
    issues.push({
      type: 'warning',
      category: 'ending',
      message: '结尾略显平淡',
      suggestion: '试试把带★的关键帧放最后，留个余韵~'
    });
  }

  let creativity = 50;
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

  const creativityParts: string[] = [];
  if (hasTitle) { creativity += 20; creativityParts.push('章节标题'); }
  if (bubbleTypes.size >= 2) { creativity += 15; creativityParts.push('情绪气泡'); }
  if (pauseCount >= 3 && pauseCount <= 5) { creativity += 15; creativityParts.push('节奏留白'); }

  if (creativityParts.length > 0) {
    issues.push({ type: 'success', category: 'creativity', message: `创意加分！用了${creativityParts.join('、')}` });
  } else {
    issues.push({
      type: 'info',
      category: 'creativity',
      message: '还可以加点装饰让排版更有个性',
      suggestion: '试试加个章节标题或情绪气泡~'
    });
  }
  creativity = Math.min(100, creativity);

  const paceCurve = userPanelOrder.map((pid, idx) => {
    const p = panelMap.get(pid);
    let base = 30;
    if (p?.emotionalTag === 'climax') base = 95;
    else if (p?.emotionalTag === 'twist') base = 100;
    else if (p?.emotionalTag === 'ending') base = 85;
    else if (p?.isKeyFrame) base = 80;
    else if (p?.emotionalTag === 'build') base = 60;
    else base = 40;
    const prev = timeline[timeline.findIndex(t => t.kind === 'panel' && t.panelId === pid) - 1];
    if (prev && isPause(prev)) base += 10;
    return Math.min(100, base);
  });

  const overallScore = Math.round((openingPace + rhythmDensity + climaxPlacement + endingImpact + creativity) / 5);
  const overall = overallScore >= 85 ? 'excellent' : overallScore >= 70 ? 'good' : overallScore >= 50 ? 'average' : 'needs-work';

  return {
    overall,
    score: overallScore,
    issues,
    metrics: { openingPace, rhythmDensity, climaxPlacement, endingImpact, creativity },
    paceCurve,
  };
}

export function calculatePanelDiffs(timeline: TimelineItem[], theme: ThemeType): PanelDiff[] {
  const pack = THEME_PACKS[theme];
  const userPanelOrder = timeline
    .filter((t): t is { kind: 'panel'; panelId: string } => t.kind === 'panel')
    .map(t => t.panelId);
  const correctOrder = pack.correctOrder;

  const diffs: PanelDiff[] = [];
  userPanelOrder.forEach((panelId, userIdx) => {
    const correctIdx = correctOrder.indexOf(panelId);
    const diff = userIdx - correctIdx;
    diffs.push({
      panelId,
      userPosition: userIdx,
      correctPosition: correctIdx,
      diff,
      isSignificant: Math.abs(diff) >= 3,
    });
  });

  return diffs;
}

export function generateLayoutSummary(
  score: ScoreResult,
  theme: ThemeType,
  timeline: TimelineItem[],
  nickname: string
): LayoutSummary {
  const pack = THEME_PACKS[theme];
  const diffs = calculatePanelDiffs(timeline, theme);
  const analysis = analyzeRhythm(timeline, theme);

  const keyAdjustments: string[] = [];

  const significantDiffs = diffs.filter(d => d.isSignificant).slice(0, 3);
  significantDiffs.forEach(d => {
    const panel = getPanelById(d.panelId, theme);
    if (panel) {
      if (d.diff < 0) {
        keyAdjustments.push(`把「${panel.description.slice(0, 8)}...」提前了${Math.abs(d.diff)}格`);
      } else {
        keyAdjustments.push(`把「${panel.description.slice(0, 8)}...」延后了${d.diff}格`);
      }
    }
  });

  const topIssue = analysis.issues.find(i => i.type === 'success');
  if (topIssue && keyAdjustments.length < 3) {
    keyAdjustments.push(topIssue.message.replace(/（.*）/g, ''));
  }

  if (analysis.metrics.creativity >= 70) {
    const decoCount = timeline.filter(t => t.kind === 'decoration').length;
    if (decoCount > 0) {
      keyAdjustments.push(`精心搭配了${decoCount}处装饰`);
    }
  }

  while (keyAdjustments.length < 3) {
    keyAdjustments.push('重新梳理了故事节奏');
  }

  const themeEmojiMap: Record<ThemeType, string> = { romance: '💘', suspense: '🔍', comedy: '🤣' };
  const themeNameMap: Record<ThemeType, string> = { romance: '恋爱', suspense: '悬疑', comedy: '搞笑' };

  const adjustmentsText = keyAdjustments.slice(0, 3).map((a, i) => `${i + 1}. ${a}`).join('\n');
  const fullText = `🎬【${themeNameMap[theme]}题材排版挑战】${themeEmojiMap[theme]}\n📖 《${pack.workTitle}》\n✍️ 排版：${nickname}\n\n💡 我的关键调整：\n${adjustmentsText}\n\n🏆 最终称号：【${score.title}】\n⭐ 总分：${score.totalScore}分\n\n快来挑战我的排版！#条漫排版挑战`;

  return {
    theme: themeNameMap[theme],
    themeEmoji: themeEmojiMap[theme],
    keyAdjustments: keyAdjustments.slice(0, 3),
    layoutTitle: score.title,
    totalScore: score.totalScore,
    workTitle: pack.workTitle,
    nickname,
    fullText,
  };
}

export function compareDrafts(draftA: Draft, draftB: Draft, theme: ThemeType): DraftComparison {
  const pack = THEME_PACKS[theme];
  const panelMap = new Map(pack.panels.map(p => [p.id, p]));

  const orderA = draftA.timeline.filter(t => t.kind === 'panel').map(t => (t as any).panelId);
  const orderB = draftB.timeline.filter(t => t.kind === 'panel').map(t => (t as any).panelId);

  const orderDifferences: DraftComparison['orderDifferences'] = [];
  orderA.forEach((pid, idxA) => {
    const idxB = orderB.indexOf(pid);
    if (idxB === -1) return;
    const diff = idxA - idxB;
    if (Math.abs(diff) >= 2) {
      const panel = panelMap.get(pid);
      orderDifferences.push({
        panelId: pid,
        posA: idxA,
        posB: idxB,
        diff,
        description: panel?.description || '',
      });
    }
  });

  const countDecos = (tl: TimelineItem[]) => {
    let pause = 0, bubble = 0, title = 0;
    tl.forEach(t => {
      if (t.kind === 'decoration') {
        const d = t.decoration;
        if (d.type.startsWith('pause')) pause++;
        else if (d.type.startsWith('bubble')) bubble++;
        else if (d.type === 'chapter-title') title++;
      }
    });
    return { pause, bubble, title };
  };

  const decosA = countDecos(draftA.timeline);
  const decosB = countDecos(draftB.timeline);

  const rhythmA = analyzeRhythm(draftA.timeline, theme);
  const rhythmB = analyzeRhythm(draftB.timeline, theme);

  const metricKeys = ['openingPace', 'rhythmDensity', 'climaxPlacement', 'endingImpact', 'creativity'] as const;
  const metricLabels: Record<string, string> = {
    openingPace: '开头节奏',
    rhythmDensity: '节奏留白',
    climaxPlacement: '反转位置',
    endingImpact: '结尾冲击',
    creativity: '创意加分',
  };

  const metricDiffs = metricKeys.map(key => ({
    key,
    label: metricLabels[key],
    valueA: rhythmA.metrics[key],
    valueB: rhythmB.metrics[key],
    diff: rhythmB.metrics[key] - rhythmA.metrics[key],
  }));

  return {
    draftA: { id: draftA.id, name: draftA.name },
    draftB: { id: draftB.id, name: draftB.name },
    orderDifferences,
    decorationDiff: {
      pauseA: decosA.pause, pauseB: decosB.pause,
      bubbleA: decosA.bubble, bubbleB: decosB.bubble,
      titleA: decosA.title, titleB: decosB.title,
    },
    rhythmScoreDiff: {
      scoreA: rhythmA.score,
      scoreB: rhythmB.score,
      diff: rhythmB.score - rhythmA.score,
      metricDiffs,
    },
    panelCountA: orderA.length,
    panelCountB: orderB.length,
  };
}

const FEEDBACK_AVATARS = ['😎', '🥰', '🤔', '🤩', '😭', '😱', '🥳', '🤭'];
const FEEDBACK_NICKNAMES = [
  '漫画少女冲鸭', '熬夜追更人', '悬疑推理迷', '甜宠爱好者',
  '路人甲路过', '作者大大粉', '脑洞星人', '细节控本控',
];

export function generateReaderFeedback(timeline: TimelineItem[], theme: ThemeType): ReaderFeedback[] {
  const pack = THEME_PACKS[theme];
  const panelMap = new Map(pack.panels.map(p => [p.id, p]));
  const panels = timeline
    .filter((t): t is { kind: 'panel'; panelId: string } => t.kind === 'panel')
    .map(t => ({ panel: panelMap.get(t.panelId), idx: timeline.indexOf(t) }))
    .filter(x => x.panel) as { panel: Panel; idx: number }[];

  if (panels.length === 0) return [];

  const feedbacks: ReaderFeedback[] = [];
  const analysis = analyzeRhythm(timeline, theme);

  analysis.issues.filter(i => i.type === 'warning').forEach((issue) => {
    const emotion: ReaderFeedback['emotion'] =
      issue.category === 'rhythm' ? 'think' :
      issue.category === 'ending' ? 'cry' :
      issue.category === 'opening' ? 'think' : 'wow';
    feedbacks.push({
      id: `fb-warn-${issue.category}`,
      avatar: FEEDBACK_AVATARS[Math.floor(Math.random() * FEEDBACK_AVATARS.length)],
      nickname: FEEDBACK_NICKNAMES[Math.floor(Math.random() * FEEDBACK_NICKNAMES.length)],
      emotion,
      content: issue.message,
    });
  });

  const successIssues = analysis.issues.filter(i => i.type === 'success');
  if (successIssues.length > 0) {
    const topSuccess = successIssues[0];
    feedbacks.push({
      id: 'fb-success-1',
      avatar: '🥰',
      nickname: FEEDBACK_NICKNAMES[Math.floor(Math.random() * FEEDBACK_NICKNAMES.length)],
      emotion: 'love',
      content: topSuccess.message,
    });
  }

  const twistPanel = panels.find(p => p.panel?.emotionalTag === 'twist' || p.panel?.isKeyFrame);
  if (twistPanel) {
    feedbacks.push({
      id: 'fb-twist',
      avatar: '😱',
      nickname: FEEDBACK_NICKNAMES[Math.floor(Math.random() * FEEDBACK_NICKNAMES.length)],
      emotion: 'wow',
      content: `第${twistPanel.idx + 1}格的反转太绝了！完全没想到！`,
      relatedPanelId: twistPanel.panel.id,
      relatedPanelIndex: twistPanel.idx,
    });
  }

  const lastPanel = panels[panels.length - 1];
  if (lastPanel) {
    const endingEmotion: ReaderFeedback['emotion'] = theme === 'romance' ? 'love' : theme === 'suspense' ? 'think' : 'fun';
    const endingContent = theme === 'romance'
      ? '结尾甜到我了呜呜呜 🥹'
      : theme === 'suspense'
        ? '最后一格的悬念拉满，想看续集！'
        : '笑到最后，这个结尾好绝哈哈哈哈';
    feedbacks.push({
      id: 'fb-ending',
      avatar: FEEDBACK_AVATARS[Math.floor(Math.random() * FEEDBACK_AVATARS.length)],
      nickname: FEEDBACK_NICKNAMES[Math.floor(Math.random() * FEEDBACK_NICKNAMES.length)],
      emotion: endingEmotion,
      content: endingContent,
      relatedPanelId: lastPanel.panel.id,
      relatedPanelIndex: lastPanel.idx,
    });
  }

  if (panels.length >= 3) {
    feedbacks.push({
      id: 'fb-pace',
      avatar: '🤔',
      nickname: '节奏控小能手',
      emotion: 'think',
      content: analysis.metrics.rhythmDensity >= 70
        ? '整体节奏很舒服，张弛有度！'
        : '中间部分稍微有点赶，要是能再加个停顿就更棒了',
    });
  }

  return feedbacks.slice(0, 5);
}

export function generateLayoutSummaryWithTone(
  score: ScoreResult,
  theme: ThemeType,
  timeline: TimelineItem[],
  nickname: string,
  tone: SummaryTone,
  panelIntents: Record<string, PanelIntent> = {}
): LayoutSummary {
  const base = generateLayoutSummary(score, theme, timeline, nickname);
  const pack = THEME_PACKS[theme];
  const diffs = calculatePanelDiffs(timeline, theme);
  const themeEmojiMap: Record<ThemeType, string> = { romance: '💘', suspense: '🔍', comedy: '🤣' };
  const themeNameMap: Record<ThemeType, string> = { romance: '恋爱', suspense: '悬疑', comedy: '搞笑' };

  const keyIntents: string[] = [];
  Object.values(panelIntents).forEach(intent => {
    if (intent.reason.trim()) {
      keyIntents.push(intent.reason.trim());
    }
  });

  const adjustmentsText = base.keyAdjustments.slice(0, 3).map((a, i) => `${i + 1}. ${a}`).join('\n');
  const intentsText = keyIntents.length > 0
    ? '\n\n🎯 我的分镜构思：\n' + keyIntents.slice(0, 2).map(r => `· ${r}`).join('\n')
    : '';

  let fullText = '';

  if (tone === 'interview') {
    fullText = `【作者访谈】《${pack.workTitle}》重排创作手记${themeEmojiMap[theme]}\n\n` +
      `大家好我是${nickname}！很开心能参与这次条漫排版挑战～\n\n` +
      `📖 关于这次排版我的思路是这样的：\n${adjustmentsText}${intentsText}\n\n` +
      `🏆 最后评委会给了我【${score.title}】的称号，总分${score.totalScore}分！\n\n` +
      `如果你也对条漫创作感兴趣，快来参加#条漫排版挑战 吧，让更多人看到你的排版天赋！`;
  } else if (tone === '安利') {
    fullText = `‼️ 姐妹们快看我新排的${themeNameMap[theme]}条漫！${themeEmojiMap[theme]}\n\n` +
      `📖 作品：《${pack.workTitle}》\n` +
      `✍️ 排版：${nickname}\n\n` +
      `✨ 真的太好看了！我特别调整了这些地方：\n${adjustmentsText}${intentsText}\n\n` +
      `🏆 获得称号：【${score.title}】（${score.totalScore}分）\n\n` +
      `强烈推荐你们也来试试！排完真的好有成就感 #条漫排版挑战`;
  } else {
    fullText = `⚡️ ${themeNameMap[theme]}条漫排版挑战！${themeEmojiMap[theme]}\n\n` +
      `📖 《${pack.workTitle}》\n` +
      `👤 ${nickname} 来应战！\n\n` +
      `💥 我的排兵布阵：\n${adjustmentsText}${intentsText}\n\n` +
      `🏆 战绩：【${score.title}】${score.totalScore}分\n\n` +
      `不服来战！我在#条漫排版挑战 等你 🫵`;
  }

  return {
    ...base,
    fullText,
  };
}
