import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { LayoutState, TimelineItem, ThemeType, ScoreResult, PosterInfo, Decoration, DecorationType, Draft, RhythmAnalysis, LayoutSummary } from '../types';
import { THEME_PACKS, randomNickname } from '../data/themePacks';
import { calculateScore, analyzeRhythm, generateLayoutSummary } from '../utils/scoring';

interface AppState extends LayoutState {
  score: ScoreResult | null;
  nickname: string;
  posterInfo: PosterInfo | null;
  drafts: Draft[];
  currentDraftId: string | null;
  rhythmAnalysis: RhythmAnalysis | null;
  layoutSummary: LayoutSummary | null;
  showCompareMode: boolean;

  selectTheme: (theme: ThemeType) => void;
  addItemToTimeline: (item: TimelineItem, insertIndex?: number) => void;
  removeFromTimeline: (index: number) => void;
  moveTimelineItem: (from: number, to: number) => void;
  addDecoration: (type: DecorationType, insertIndex?: number, content?: string) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
  generateScore: () => void;
  generatePosterInfo: () => void;
  generateRhythmAnalysis: () => void;
  generateLayoutSummary: () => void;
  clearAll: () => void;
  addAllUnusedPanels: () => void;
  saveDraft: (name?: string) => boolean;
  loadDraft: (draftId: string) => void;
  deleteDraft: (draftId: string) => void;
  getDraftsForTheme: (theme: ThemeType) => Draft[];
  setShowCompareMode: (show: boolean) => void;
  getAuthorTimeline: () => TimelineItem[];
}

const snapshot = (timeline: TimelineItem[]): TimelineItem[] =>
  JSON.parse(JSON.stringify(timeline));

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: null,
      timeline: [],
      history: [],
      future: [],
      score: null,
      nickname: randomNickname(),
      posterInfo: null,
      drafts: [],
      currentDraftId: null,
      rhythmAnalysis: null,
      layoutSummary: null,
      showCompareMode: false,

      selectTheme: (theme) => {
        const initialTimeline: TimelineItem[] = [];
        set({
          theme,
          timeline: initialTimeline,
          history: [snapshot(initialTimeline)],
          future: [],
          score: null,
          posterInfo: null,
          currentDraftId: null,
        });
        get().generateRhythmAnalysis();
      },

      addItemToTimeline: (item, insertIndex) => {
        const { timeline, history } = get();
        const newTimeline = [...timeline];
        if (insertIndex !== undefined && insertIndex >= 0) {
          newTimeline.splice(insertIndex, 0, item);
        } else {
          newTimeline.push(item);
        }
        set({
          timeline: newTimeline,
          history: [...history, snapshot(newTimeline)],
          future: [],
        });
        get().generateRhythmAnalysis();
      },

      removeFromTimeline: (index) => {
        const { timeline, history } = get();
        const newTimeline = timeline.filter((_, i) => i !== index);
        set({
          timeline: newTimeline,
          history: [...history, snapshot(newTimeline)],
          future: [],
        });
        get().generateRhythmAnalysis();
      },

      moveTimelineItem: (from, to) => {
        const { timeline, history } = get();
        if (from === to || from < 0 || to < 0) return;
        const newTimeline = [...timeline];
        const [moved] = newTimeline.splice(from, 1);
        const adjustedTo = to > from ? to - 1 : to;
        newTimeline.splice(adjustedTo, 0, moved);
        set({
          timeline: newTimeline,
          history: [...history, snapshot(newTimeline)],
          future: [],
        });
        get().generateRhythmAnalysis();
      },

      addDecoration: (type, insertIndex, content) => {
        const decoration: Decoration = {
          id: `dec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type,
          content,
        };
        get().addItemToTimeline({ kind: 'decoration', decoration }, insertIndex);
      },

      undo: () => {
        const { timeline, history, future } = get();
        if (history.length <= 1) return;
        const newHistory = [...history];
        const current = newHistory.pop()!;
        const prev = newHistory[newHistory.length - 1];
        set({
          timeline: prev,
          history: newHistory,
          future: [current, ...future],
        });
        get().generateRhythmAnalysis();
      },

      redo: () => {
        const { history, future } = get();
        if (future.length === 0) return;
        const newFuture = [...future];
        const next = newFuture.shift()!;
        set({
          timeline: next,
          history: [...history, next],
          future: newFuture,
        });
        get().generateRhythmAnalysis();
      },

      reset: () => {
        const { theme } = get();
        if (!theme) return;
        get().selectTheme(theme);
      },

      generateScore: () => {
        const { timeline, theme } = get();
        if (!theme) return;
        const score = calculateScore(timeline, theme);
        set({ score });
        get().generatePosterInfo();
        get().generateLayoutSummary();
      },

      generatePosterInfo: () => {
        const { theme, timeline, score, nickname } = get();
        if (!theme || !score) return;
        const pack = THEME_PACKS[theme];
        const panels = score.dramaticScreens
          .map((idx) => {
            const item = timeline[idx];
            if (item && item.kind === 'panel') {
              const panel = pack.panels.find((p) => p.id === item.panelId);
              return panel?.imageUrl;
            }
            return undefined;
          })
          .filter((url): url is string => !!url);

        const fallbackPanels = pack.panels.slice(0, 3).map((p) => p.imageUrl);
        const finalPanels = panels.length >= 3 ? panels.slice(0, 3) : [...panels, ...fallbackPanels].slice(0, 3);

        set({
          posterInfo: {
            workTitle: pack.workTitle,
            theme,
            themeName: pack.name,
            nickname,
            layoutTitle: score.title,
            panels: finalPanels,
            totalScore: score.totalScore,
          },
        });
      },

      generateRhythmAnalysis: () => {
        const { timeline, theme } = get();
        if (!theme) return;
        const analysis = analyzeRhythm(timeline, theme);
        set({ rhythmAnalysis: analysis });
      },

      generateLayoutSummary: () => {
        const { score, theme, timeline, nickname } = get();
        if (!score || !theme) return;
        const summary = generateLayoutSummary(score, theme, timeline, nickname);
        set({ layoutSummary: summary });
      },

      addAllUnusedPanels: () => {
        const { theme, timeline, history } = get();
        if (!theme) return;
        const pack = THEME_PACKS[theme];
        const usedIds = new Set(
          timeline
            .filter((t): t is { kind: 'panel'; panelId: string } => t.kind === 'panel')
            .map(t => t.panelId)
        );
        const unused = pack.panels.filter(p => !usedIds.has(p.id));
        if (unused.length === 0) return;
        const newItems: TimelineItem[] = unused.map(p => ({ kind: 'panel' as const, panelId: p.id }));
        const newTimeline = [...timeline, ...newItems];
        set({
          timeline: newTimeline,
          history: [...history, snapshot(newTimeline)],
          future: [],
        });
        get().generateRhythmAnalysis();
      },

      clearAll: () => {
        set({
          theme: null,
          timeline: [],
          history: [],
          future: [],
          score: null,
          posterInfo: null,
          currentDraftId: null,
          rhythmAnalysis: null,
          layoutSummary: null,
        });
      },

      saveDraft: (name) => {
        const { theme, timeline, drafts, currentDraftId } = get();
        if (!theme) return false;

        const themeDrafts = drafts.filter(d => d.theme === theme);
        if (themeDrafts.length >= 3 && !currentDraftId) {
          return false;
        }

        const now = Date.now();
        let draftId = currentDraftId;
        const draftName = name || `方案 ${themeDrafts.length + 1}`;

        if (draftId) {
          set({
            drafts: drafts.map(d =>
              d.id === draftId
                ? { ...d, name: draftName, timeline: snapshot(timeline), updatedAt: now }
                : d
            ),
          });
        } else {
          draftId = `draft-${now}-${Math.random().toString(36).slice(2, 7)}`;
          const newDraft: Draft = {
            id: draftId,
            name: draftName,
            theme,
            timeline: snapshot(timeline),
            createdAt: now,
            updatedAt: now,
          };
          set({
            drafts: [...drafts, newDraft],
            currentDraftId: draftId,
          });
        }

        return true;
      },

      loadDraft: (draftId) => {
        const { drafts } = get();
        const draft = drafts.find(d => d.id === draftId);
        if (!draft) return;

        set({
          theme: draft.theme,
          timeline: snapshot(draft.timeline),
          history: [snapshot(draft.timeline)],
          future: [],
          currentDraftId: draftId,
          score: null,
          posterInfo: null,
        });
        get().generateRhythmAnalysis();
      },

      deleteDraft: (draftId) => {
        const { drafts, currentDraftId } = get();
        set({
          drafts: drafts.filter(d => d.id !== draftId),
          currentDraftId: currentDraftId === draftId ? null : currentDraftId,
        });
      },

      getDraftsForTheme: (theme) => {
        return get().drafts.filter(d => d.theme === theme);
      },

      setShowCompareMode: (show) => {
        set({ showCompareMode: show });
      },

      getAuthorTimeline: () => {
        const { theme } = get();
        if (!theme) return [];
        const pack = THEME_PACKS[theme];
        return pack.correctOrder.map(panelId => ({
          kind: 'panel' as const,
          panelId,
        }));
      },
    }),
    {
      name: 'manga-layout-store',
      partialize: (state) => ({
        drafts: state.drafts,
        nickname: state.nickname,
      }),
    }
  )
);
