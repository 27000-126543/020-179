import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Undo2, Redo2, RefreshCw, Play, Award, ArrowLeft,
  Sparkles, Type, Pause, MessageCircle, Plus, X,
  Info, CheckCircle2
} from 'lucide-react';
import PageTransition from '../components/PageTransition';
import { PanelThumbnail, DecorationView, TimelineItemCard } from '../components/PanelThumbnail';
import { useAppStore } from '../store';
import { THEME_PACKS } from '../data/themePacks';
import type { DecorationType, TimelineItem, Panel } from '../types';
import { DECORATION_META } from '../types';
import { useTouchDrag, type TouchDragSource } from '../hooks/useTouchDrag';

type DragSource = 'library' | 'timeline' | 'decoration';

interface DragState {
  source: DragSource;
  panelId?: string;
  index?: number;
  decoType?: DecorationType;
}

const STORAGE_KEY = 'manga-drag-state';

export default function EditPage() {
  const navigate = useNavigate();
  const store = useAppStore();
  const {
    theme, timeline, history, future,
    undo, redo, reset, addDecoration, moveTimelineItem,
    addItemToTimeline, removeFromTimeline, generateScore, clearAll,
    addAllUnusedPanels,
  } = store;

  const [dragOverIndex, setDragOverIndex] = useState<number | undefined>();
  const [showDecoPanel, setShowDecoPanel] = useState(false);
  const [decoInsertIndex, setDecoInsertIndex] = useState<number | undefined>();
  const [chapterTitleInput, setChapterTitleInput] = useState('');
  const [showTitleInput, setShowTitleInput] = useState(false);
  const [pendingDecoType, setPendingDecoType] = useState<DecorationType | null>(null);
  const [showPreviewTip, setShowPreviewTip] = useState(false);
  const [showEmptyTip, setShowEmptyTip] = useState(false);
  const [decoSelectMode, setDecoSelectMode] = useState<DecorationType | null>(null);

  const timelineRef = useRef<HTMLDivElement>(null);
  const canUndo = history.length > 1;
  const canRedo = future.length > 0;
  const panelCount = timeline.filter(t => t.kind === 'panel').length;
  const hasReadableContent = panelCount >= 1;

  const pack = theme ? THEME_PACKS[theme] : null;
  const usedPanelIds = useMemo(
    () => new Set(timeline.filter((t): t is { kind: 'panel'; panelId: string } => t.kind === 'panel').map(t => t.panelId)),
    [timeline]
  );
  const unusedPanels = useMemo(
    () => pack ? pack.panels.filter(p => !usedPanelIds.has(p.id)) : [],
    [pack, usedPanelIds]
  );
  const allPanels = useMemo(() => pack ? pack.panels : [], [pack]);

  useEffect(() => {
    if (!theme) {
      navigate('/');
    }
  }, [theme, navigate]);

  const getDropPosition = (clientY: number): number => {
    if (!timelineRef.current || timeline.length === 0) return 0;
    const items = timelineRef.current.querySelectorAll<HTMLElement>('[data-timeline-index]');
    let bestIndex = timeline.length;
    let minDistance = Infinity;
    items.forEach((el) => {
      const idx = parseInt(el.dataset.timelineIndex || '0', 10);
      const rect = el.getBoundingClientRect();
      const centerY = rect.top + rect.height / 2;
      const dist = Math.abs(clientY - centerY);
      if (dist < minDistance) {
        minDistance = dist;
        bestIndex = clientY < centerY ? idx : idx + 1;
      }
    });
    return Math.max(0, Math.min(bestIndex, timeline.length));
  };

  const handleTouchDragMove = (_source: TouchDragSource, _x: number, y: number) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    if (y >= rect.top && y <= rect.bottom + 100) {
      const idx = getDropPosition(y);
      setDragOverIndex(idx);
    } else {
      setDragOverIndex(undefined);
    }
  };

  const handleTouchDragEnd = (source: TouchDragSource, _x: number, y: number) => {
    if (!source) return;
    const insertIdx = getDropPosition(y);
    const timelineRect = timelineRef.current?.getBoundingClientRect();
    const isInTimelineArea = timelineRect
      ? (y >= timelineRect.top - 50 && y <= timelineRect.bottom + 150)
      : true;

    if (!isInTimelineArea) {
      setDragOverIndex(undefined);
      return;
    }

    if (source.type === 'library') {
      addItemToTimeline({ kind: 'panel', panelId: source.panelId }, insertIdx);
    } else if (source.type === 'timeline') {
      if (source.index !== insertIdx) {
        moveTimelineItem(source.index, insertIdx);
      }
    } else if (source.type === 'decoration') {
      if (source.decoType === 'chapter-title') {
        setPendingDecoType(source.decoType);
        setDecoInsertIndex(insertIdx);
        setShowTitleInput(true);
      } else {
        addDecoration(source.decoType, insertIdx);
      }
    }
    setDragOverIndex(undefined);
  };

  const touchDrag = useTouchDrag({
    onDragMove: handleTouchDragMove,
    onDragEnd: handleTouchDragEnd,
  });

  const handlePanelDragStart = (e: React.DragEvent, panelId: string) => {
    const state: DragState = { source: 'library', panelId };
    (e.currentTarget as HTMLElement).style.opacity = '0.5';
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', panelId);
  };

  const handleTimelineDragStart = (e: React.DragEvent, index: number) => {
    const state: DragState = { source: 'timeline', index };
    (e.currentTarget as HTMLElement).style.opacity = '0.5';
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDecoDragStart = (e: React.DragEvent, type: DecorationType) => {
    const state: DragState = { source: 'decoration', decoType: type };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragEnd = (e: React.DragEvent) => {
    (e.currentTarget as HTMLElement).style.opacity = '1';
    setDragOverIndex(undefined);
  };

  const getDragState = (): DragState | null => {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  };

  const handleTimelineDrop = (_e: React.DragEvent, index: number) => {
    const state = getDragState();
    if (!state) return;

    if (state.source === 'library' && state.panelId) {
      addItemToTimeline({ kind: 'panel', panelId: state.panelId }, index);
    } else if (state.source === 'timeline' && state.index !== undefined) {
      moveTimelineItem(state.index, index);
    } else if (state.source === 'decoration' && state.decoType) {
      if (state.decoType === 'chapter-title') {
        setPendingDecoType(state.decoType);
        setDecoInsertIndex(index);
        setShowTitleInput(true);
      } else {
        addDecoration(state.decoType, index);
      }
    }
    sessionStorage.removeItem(STORAGE_KEY);
    setDragOverIndex(undefined);
  };

  const handleEmptyDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const state = getDragState();
    if (!state) return;

    const insertIndex = timeline.length;
    if (state.source === 'library' && state.panelId) {
      addItemToTimeline({ kind: 'panel', panelId: state.panelId }, insertIndex);
    } else if (state.source === 'decoration' && state.decoType) {
      if (state.decoType === 'chapter-title') {
        setPendingDecoType(state.decoType);
        setDecoInsertIndex(insertIndex);
        setShowTitleInput(true);
      } else {
        addDecoration(state.decoType, insertIndex);
      }
    }
    sessionStorage.removeItem(STORAGE_KEY);
    setDragOverIndex(undefined);
  };

  const handleDecoClick = (type: DecorationType, insertAt?: number) => {
    if (type === 'chapter-title') {
      setPendingDecoType(type);
      setDecoInsertIndex(insertAt);
      setShowTitleInput(true);
    } else {
      addDecoration(type, insertAt);
    }
    setShowDecoPanel(false);
    setDecoSelectMode(null);
  };

  const handleDecoSelectStart = (type: DecorationType) => {
    setDecoSelectMode(type);
    setShowDecoPanel(false);
  };

  const handleInsertAtPosition = (index: number) => {
    if (!decoSelectMode) return;
    if (decoSelectMode === 'chapter-title') {
      setPendingDecoType(decoSelectMode);
      setDecoInsertIndex(index);
      setShowTitleInput(true);
    } else {
      addDecoration(decoSelectMode, index);
    }
    setDecoSelectMode(null);
  };

  const handleConfirmTitle = () => {
    if (pendingDecoType) {
      addDecoration(pendingDecoType, decoInsertIndex, chapterTitleInput || '第一章');
    }
    setShowTitleInput(false);
    setChapterTitleInput('');
    setPendingDecoType(null);
  };

  const handlePreview = () => {
    if (!hasReadableContent) {
      setShowPreviewTip(true);
      setTimeout(() => setShowPreviewTip(false), 2500);
      return;
    }
    navigate('/preview');
  };

  const handleScore = () => {
    if (panelCount < 3) {
      setShowEmptyTip(true);
      setTimeout(() => setShowEmptyTip(false), 2500);
      return;
    }
    generateScore();
    navigate('/score');
  };

  const handleAddAllPanels = () => {
    addAllUnusedPanels();
  };

  const decoCategories = [
    { key: 'pause' as const, label: '停顿留白', icon: Pause, types: DECORATION_META.filter(m => m.category === 'pause') },
    { key: 'bubble' as const, label: '情绪气泡', icon: MessageCircle, types: DECORATION_META.filter(m => m.category === 'bubble') },
    { key: 'title' as const, label: '章节标题', icon: Type, types: DECORATION_META.filter(m => m.category === 'title') },
  ];

  const getDragPreviewContent = () => {
    if (!touchDrag.dragSource) return null;
    const source = touchDrag.dragSource;

    if (source.type === 'library') {
      const panel = allPanels.find(p => p.id === source.panelId);
      if (!panel) return null;
      return (
        <div className="w-20 h-28 panel-frame opacity-80 rotate-3">
          <img src={panel.imageUrl} alt="" className="w-full h-full object-cover pointer-events-none" />
        </div>
      );
    }

    if (source.type === 'timeline') {
      const item = timeline[source.index];
      if (!item) return null;
      if (item.kind === 'panel') {
        const panel = allPanels.find(p => p.id === item.panelId);
        if (panel) {
          return (
            <div className="w-24 h-32 panel-frame opacity-80 rotate-3">
              <img src={panel.imageUrl} alt="" className="w-full h-full object-cover pointer-events-none" />
            </div>
          );
        }
      } else {
        return (
          <div className="w-24 h-20 glass-panel opacity-80 rotate-3 flex items-center justify-center">
            <DecorationView decoration={item.decoration} small />
          </div>
        );
      }
    }

    if (source.type === 'decoration') {
      const meta = DECORATION_META.find(m => m.type === source.decoType);
      if (!meta) return null;
      return (
        <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center text-2xl font-black rotate-3 shadow-xl border-4 border-manga-ink">
          {meta.icon}
        </div>
      );
    }

    return null;
  };

  if (!pack) return null;

  return (
    <PageTransition className="min-h-screen w-full flex flex-col relative">
      <div className="sticky top-0 z-30 glass-panel border-b border-white/10 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center justify-between max-w-md mx-auto">
          <button
            onClick={() => { clearAll(); navigate('/'); }}
            className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <div className="text-center">
            <div className="flex items-center gap-2 justify-center">
              <span className="text-2xl">{pack.emoji}</span>
              <h2 className="font-display text-xl text-white title-display">{pack.name}</h2>
            </div>
            <div className="text-[11px] text-white/60 flex items-center gap-2 justify-center">
              <span>已排 {panelCount}/{pack.panelCount}</span>
              <span>·</span>
              <span>装饰 {timeline.length - panelCount}</span>
            </div>
          </div>
          <div className="w-10" />
        </div>
      </div>

      <div className="sticky top-[68px] z-20 px-4 py-2 flex items-center justify-between gap-2 max-w-md mx-auto w-full">
        <div className="flex gap-1.5">
          <button
            onClick={undo}
            disabled={!canUndo}
            className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors disabled:opacity-40"
          >
            <Undo2 className="w-4 h-4 text-white" />
          </button>
          <button
            onClick={redo}
            disabled={!canRedo}
            className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors disabled:opacity-40"
          >
            <Redo2 className="w-4 h-4 text-white" />
          </button>
          <button
            onClick={reset}
            className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-white" />
          </button>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePreview}
            className={`btn-secondary !py-2 !px-4 text-sm flex items-center gap-1.5 ${!hasReadableContent ? '!opacity-60' : ''}`}
          >
            <Play className="w-4 h-4 fill-current" /> 试玩
          </button>
          <button
            onClick={handleScore}
            className={`btn-primary !py-2 !px-4 text-sm flex items-center gap-1.5 ${panelCount < 3 ? '!opacity-70' : ''}`}
          >
            <Award className="w-4 h-4" /> 评分
          </button>
        </div>
      </div>

      <div className="flex-1 max-w-md mx-auto w-full px-4 pb-64">
        <div className="flex items-center justify-between mb-3 mt-2">
          <span className="text-white/80 text-sm font-semibold flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-manga-neon" />
            时间轴 · 从上到下阅读
          </span>
          <button
            onClick={() => { setDecoInsertIndex(timeline.length); setShowDecoPanel(true); }}
            className="text-xs text-manga-yellow flex items-center gap-1 hover:underline"
          >
            <Plus className="w-3.5 h-3.5" /> 添加装饰
          </button>
        </div>

        {decoSelectMode && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 rounded-xl bg-manga-neon/20 border border-manga-neon/50 flex items-center justify-between"
          >
            <div className="flex items-center gap-2 text-manga-neon text-sm">
              <Info className="w-4 h-4" />
              <span>点击下方「+」按钮选择插入位置</span>
            </div>
            <button
              onClick={() => setDecoSelectMode(null)}
              className="px-3 py-1 rounded-full bg-manga-neon/30 text-white text-xs hover:bg-manga-neon/50"
            >
              取消
            </button>
          </motion.div>
        )}

        <AnimatePresence>
          {showPreviewTip && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 p-3 rounded-xl bg-manga-yellow/20 border border-manga-yellow/50 flex items-center gap-2 text-manga-yellow text-sm"
            >
              <Info className="w-4 h-4 shrink-0" />
              <span>先拖入至少1个画格才能试玩哦～</span>
            </motion.div>
          )}
          {showEmptyTip && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 p-3 rounded-xl bg-manga-mint/20 border border-manga-mint/50 flex items-center gap-2 text-manga-mint text-sm"
            >
              <Info className="w-4 h-4 shrink-0" />
              <span>至少需要3个画格才能生成评分～</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div
          ref={timelineRef}
          className={`relative space-y-3 min-h-[400px] py-4 ${decoSelectMode ? 'ring-2 ring-manga-neon/30 ring-offset-2 ring-offset-manga-deep rounded-xl' : ''}`}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleEmptyDrop}
        >
          <AnimatePresence mode="popLayout">
            {timeline.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="timeline-slot !min-h-[300px] text-center p-8"
              >
                <div className="text-white/40 text-sm space-y-3">
                  <div className="text-5xl mb-2">🎨</div>
                  <div className="text-white/70 font-medium">从下方画格库拖拽画格到这里</div>
                  <div className="text-xs mb-4">从上到下就是读者的阅读顺序哦</div>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={handleAddAllPanels}
                      className="px-4 py-2 rounded-full bg-manga-neon/20 border border-manga-neon/50 text-manga-neon text-xs hover:bg-manga-neon/30 flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      一键添加全部
                    </button>
                  </div>
                  <div className="pt-4 mt-4 border-t border-white/10">
                    <div className="text-[11px] text-white/40 mb-1">💡 操作提示</div>
                    <div className="text-[11px] text-white/30">
                      手机上<strong className="text-white/60">长按</strong>画格即可拖拽<br />
                      松手后画格自动排列
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <>
                {decoSelectMode && timeline.length > 0 && (
                  <button
                    onClick={() => handleInsertAtPosition(0)}
                    className="w-full py-3 rounded-xl border-2 border-dashed border-manga-neon/60 bg-manga-neon/10 text-manga-neon text-sm font-medium hover:bg-manga-neon/20 transition-colors flex items-center justify-center gap-1 mb-2"
                  >
                    <Plus className="w-4 h-4" /> 插入到最开头
                  </button>
                )}
                {timeline.map((item, index) => (
                  <motion.div
                    key={item.kind === 'panel' ? item.panelId : item.decoration.id}
                    data-timeline-index={index}
                    layout
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: -10 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  >
                    {decoSelectMode && (
                      <button
                        onClick={() => handleInsertAtPosition(index)}
                        className="w-full py-2 rounded-lg border border-dashed border-manga-neon/40 bg-manga-neon/5 text-manga-neon/80 text-xs hover:bg-manga-neon/15 transition-colors flex items-center justify-center gap-1 mb-2"
                      >
                        <Plus className="w-3 h-3" /> 插入到第{index}格前
                      </button>
                    )}
                    <div
                      className={`relative ${dragOverIndex === index ? 'scale-[1.02]' : ''}`}
                      style={{
                        transition: 'transform 0.15s ease-out',
                      }}
                    >
                      {dragOverIndex === index && (
                        <div className="absolute inset-0 -m-1 rounded-xl border-2 border-manga-neon border-dashed animate-pulse z-20 pointer-events-none" />
                      )}
                      <div {...touchDrag.getDragHandlers({ type: 'timeline', index })}>
                        <TimelineItemCard
                          item={item}
                          index={index}
                          dragOverIndex={dragOverIndex}
                          onRemove={() => removeFromTimeline(index)}
                          onDragStart={handleTimelineDragStart}
                          onDragOver={(_e, i) => setDragOverIndex(i)}
                          onDrop={handleTimelineDrop}
                          onClick={() => {
                            if (item.kind === 'decoration' && item.decoration.type === 'chapter-title') {
                              setPendingDecoType('chapter-title');
                              setDecoInsertIndex(index);
                              setChapterTitleInput(item.decoration.content || '');
                              removeFromTimeline(index);
                              setShowTitleInput(true);
                            }
                          }}
                        />
                      </div>
                    </div>
                    {!decoSelectMode && (
                      <button
                        onClick={() => { setDecoInsertIndex(index + 1); setShowDecoPanel(true); }}
                        className="w-full mt-2 mb-1 py-1.5 rounded-lg border border-dashed border-manga-neon/30 text-manga-neon/60 text-xs hover:bg-manga-neon/10 hover:border-manga-neon/50 transition-colors flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> 此处插入装饰
                      </button>
                    )}
                    {decoSelectMode && index === timeline.length - 1 && (
                      <button
                        onClick={() => handleInsertAtPosition(index + 1)}
                        className="w-full mt-2 py-2 rounded-lg border border-dashed border-manga-neon/40 bg-manga-neon/5 text-manga-neon/80 text-xs hover:bg-manga-neon/15 transition-colors flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> 插入到最后
                      </button>
                    )}
                  </motion.div>
                ))}
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-20">
        <div className="max-w-md mx-auto w-full glass-panel border-t border-white/10 rounded-t-3xl p-4 pb-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-white/80 text-sm font-semibold">📦 画格库（{unusedPanels.length}个待使用）</span>
            <span className="text-white/40 text-xs">长按拖动 · 点击添加</span>
          </div>
          <div className="flex gap-3 overflow-x-auto hide-scrollbar -mx-1 px-1 pb-1">
            {unusedPanels.length === 0 ? (
              <div className="w-full py-8 text-center text-white/40 text-sm">
                ✅ 所有画格已放入时间轴，太棒啦！
              </div>
            ) : (
              unusedPanels.map((panel) => (
                <div
                  key={panel.id}
                  className="shrink-0"
                  onDragEnd={handleDragEnd}
                  onClick={() => addItemToTimeline({ kind: 'panel', panelId: panel.id }, timeline.length)}
                >
                  <div {...touchDrag.getDragHandlers({ type: 'library', panelId: panel.id })}>
                    <PanelThumbnail
                      panel={panel}
                      small
                      showIndex
                      draggable
                      onDragStart={(e) => handlePanelDragStart(e, panel.id)}
                    />
                  </div>
                </div>
              ))
            )}
            <button
              onClick={() => { setDecoInsertIndex(timeline.length); setShowDecoPanel(true); }}
              className="shrink-0 w-20 h-28 rounded-xl border-2 border-dashed border-manga-mint/50 bg-manga-mint/10 flex flex-col items-center justify-center text-manga-mint hover:border-manga-mint hover:bg-manga-mint/20 transition-colors"
            >
              <Plus className="w-6 h-6 mb-1" />
              <span className="text-[10px] font-semibold">装饰</span>
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {touchDrag.isDragging && (
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.9 }}
            className="fixed pointer-events-none z-[100]"
            style={{
              left: touchDrag.dragPosition.x - 40,
              top: touchDrag.dragPosition.y - 50,
            }}
          >
            {getDragPreviewContent()}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {dragOverIndex !== undefined && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="fixed bottom-32 left-1/2 -translate-x-1/2 z-50"
          >
            <div className="px-4 py-2 rounded-full bg-manga-neon text-white text-sm font-medium shadow-neon">
              松手放置到第 {Math.min(dragOverIndex + 1, timeline.length + 1)} 位
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDecoPanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDecoPanel(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end"
          >
            <motion.div
              initial={{ y: 300 }}
              animate={{ y: 0 }}
              exit={{ y: 300 }}
              transition={{ type: 'spring', damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md mx-auto bg-gradient-card rounded-t-3xl p-5 border-t border-white/10"
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-display text-2xl text-white title-display">✨ 添加装饰</h3>
                <button onClick={() => setShowDecoPanel(false)} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                  <X className="w-4 h-4 text-white/80" />
                </button>
              </div>
              <div className="mb-4 px-3 py-2 rounded-xl bg-manga-yellow/10 border border-manga-yellow/30 text-manga-yellow/90 text-xs flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold mb-0.5">两种添加方式：</div>
                  <div>1. <strong>长按拖拽</strong>到时间轴指定位置</div>
                  <div>2. <strong>点击图标</strong>选择插入位置</div>
                </div>
              </div>
              <div className="space-y-5">
                {decoCategories.map((cat) => (
                  <div key={cat.key}>
                    <div className="flex items-center gap-2 text-white/70 text-sm mb-3">
                      <cat.icon className="w-4 h-4" />
                      <span>{cat.label}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {cat.types.map((deco) => (
                        <button
                          key={deco.type}
                          draggable
                          onDragStart={(e) => handleDecoDragStart(e, deco.type)}
                          onClick={() => handleDecoSelectStart(deco.type)}
                          className="p-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/10 hover:border-manga-neon/50 transition-all flex flex-col items-center gap-2 active:scale-95"
                        >
                          <div {...touchDrag.getDragHandlers({ type: 'decoration', decoType: deco.type })} className="w-full flex flex-col items-center gap-2">
                            <div className="w-12 h-12 rounded-xl bg-manga-deep flex items-center justify-center text-2xl text-white">
                              {deco.icon}
                            </div>
                            <span className="text-white text-xs font-medium">{deco.label}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showTitleInput && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowTitleInput(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-gradient-card rounded-3xl p-6 border border-white/10"
            >
              <h3 className="font-display text-2xl text-white title-display mb-4 text-center">📝 章节标题</h3>
              <input
                autoFocus
                value={chapterTitleInput}
                onChange={(e) => setChapterTitleInput(e.target.value)}
                placeholder="例如：第一话 命运的相遇"
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:border-manga-neon mb-5"
              />
              <div className="flex gap-3">
                <button onClick={() => setShowTitleInput(false)} className="btn-secondary flex-1">取消</button>
                <button onClick={handleConfirmTitle} className="btn-primary flex-1">确认</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
