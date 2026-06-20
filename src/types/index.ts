export type ThemeType = 'romance' | 'suspense' | 'comedy';

export interface Panel {
  id: string;
  index: number;
  theme: ThemeType;
  imageUrl: string;
  description: string;
  isKeyFrame: boolean;
  rhythmTip?: string;
  emotionalTag?: 'build' | 'climax' | 'twist' | 'ending' | 'daily';
}

export type DecorationType =
  | 'pause-sm'
  | 'pause-md'
  | 'pause-lg'
  | 'bubble-1'
  | 'bubble-2'
  | 'bubble-3'
  | 'chapter-title';

export interface Decoration {
  id: string;
  type: DecorationType;
  content?: string;
}

export type TimelineItem =
  | { kind: 'panel'; panelId: string }
  | { kind: 'decoration'; decoration: Decoration };

export interface ThemePack {
  type: ThemeType;
  name: string;
  tagline: string;
  coverColor: string;
  emoji: string;
  tags: string[];
  panelCount: number;
  workTitle: string;
  workAuthor: string;
  panels: Panel[];
  correctOrder: string[];
}

export interface LayoutState {
  theme: ThemeType | null;
  timeline: TimelineItem[];
  history: TimelineItem[][];
  future: TimelineItem[][];
}

export interface ScoreResult {
  totalScore: number;
  rhythmScore: number;
  creativityScore: number;
  endingScore: number;
  orderScore: number;
  title: string;
  comment: string;
  authorComment: string;
  dramaticScreens: number[];
}

export interface PosterInfo {
  workTitle: string;
  theme: ThemeType;
  nickname: string;
  layoutTitle: string;
  panels: string[];
  themeName: string;
  totalScore: number;
}

export interface PanelIntent {
  panelId: string;
  reason: string;
  emphasis?: 'pace' | 'emotion' | 'twist' | 'climax' | 'transition' | 'ending';
  updatedAt: number;
}

export interface Draft {
  id: string;
  name: string;
  theme: ThemeType;
  timeline: TimelineItem[];
  panelIntents: Record<string, PanelIntent>;
  createdAt: number;
  updatedAt: number;
}

export type SummaryTone = 'interview' | '安利' | 'challenge';

export interface DraftComparison {
  draftA: { id: string; name: string };
  draftB: { id: string; name: string };
  orderDifferences: {
    panelId: string;
    posA: number;
    posB: number;
    diff: number;
    description: string;
  }[];
  decorationDiff: {
    pauseA: number;
    pauseB: number;
    bubbleA: number;
    bubbleB: number;
    titleA: number;
    titleB: number;
  };
  rhythmScoreDiff: {
    scoreA: number;
    scoreB: number;
    diff: number;
    metricDiffs: {
      key: string;
      label: string;
      valueA: number;
      valueB: number;
      diff: number;
    }[];
  };
  panelCountA: number;
  panelCountB: number;
}

export interface ReaderFeedback {
  id: string;
  avatar: string;
  nickname: string;
  content: string;
  emotion: 'love' | 'wow' | 'cry' | 'think' | 'fun';
  relatedPanelId?: string;
  relatedPanelIndex?: number;
}

export interface RhythmIssue {
  type: 'warning' | 'success' | 'info';
  category: 'opening' | 'rhythm' | 'climax' | 'ending' | 'creativity';
  message: string;
  suggestion?: string;
  panelIndex?: number;
}

export interface RhythmAnalysis {
  overall: 'excellent' | 'good' | 'average' | 'needs-work';
  score: number;
  issues: RhythmIssue[];
  metrics: {
    openingPace: number;
    rhythmDensity: number;
    climaxPlacement: number;
    endingImpact: number;
    creativity: number;
  };
  paceCurve: number[];
}

export interface PanelDiff {
  panelId: string;
  userPosition: number;
  correctPosition: number;
  diff: number;
  isSignificant: boolean;
}

export interface LayoutSummary {
  theme: string;
  themeEmoji: string;
  keyAdjustments: string[];
  layoutTitle: string;
  totalScore: number;
  workTitle: string;
  nickname: string;
  fullText: string;
}

export interface DecorationMeta {
  type: DecorationType;
  label: string;
  icon: string;
  category: 'pause' | 'bubble' | 'title';
  height?: number;
}

export const DECORATION_META: DecorationMeta[] = [
  { type: 'pause-sm', label: '短停顿', icon: '⋯', category: 'pause', height: 40 },
  { type: 'pause-md', label: '中停顿', icon: '⋮', category: 'pause', height: 80 },
  { type: 'pause-lg', label: '长停顿', icon: '⋯⋮', category: 'pause', height: 140 },
  { type: 'bubble-1', label: '惊讶', icon: '!', category: 'bubble' },
  { type: 'bubble-2', label: '心跳', icon: '♥', category: 'bubble' },
  { type: 'bubble-3', label: '疑问', icon: '?', category: 'bubble' },
  { type: 'chapter-title', label: '标题', icon: 'T', category: 'title' },
];
