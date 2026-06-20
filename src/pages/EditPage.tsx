import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Undo2, Redo2, RefreshCw, Play, Award, ArrowLeft,
  Sparkles, Type, Pause, MessageCircle, Plus, X
} from 'lucide-react';
import PageTransition from '../components/PageTransition';
import { PanelThumbnail, DecorationView, TimelineItemCard } from '../components/PanelThumbnail';
import { useAppStore } from '../store';
import { THEME_PACKS } from '../data/themePacks';
import type { DecorationType, TimelineItem } from '../types';
import { DECORATION_META } from '../types';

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
  } = store;

  const [dragOverIndex, setDragOverIndex] = useState<number | undefined>();
  const [showDecoPanel, setShowDecoPanel] = useState(false);
  const [decoInsertIndex, setDecoInsertIndex] = useState<number | undefined>();
  const [chapterTitleInput, setChapterTitleInput] = useState('');
  const [showTitleInput, setShowTitleInput] = useState(false);
  const [pendingDecoType, setPendingDecoType] = useState<DecorationType | null>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const canUndo = history.length > 1;
  const canRedo = future.length > 0;
  const panelCount = timeline.filter(t => t.kind === 'panel').length;

  const pack = theme ? THEME_PACKS[theme] : null;
  const usedPanelIds = useMemo(
    () => new Set(timeline.filter((t): t is { kind: 'panel'; panelId: string } => t.kind === 'panel').map(t => t.panelId)),
    [timeline]
  );
  const unusedPanels = useMemo(
    () => pack ? pack.panels.filter(p => !usedPanelIds.has(p.id)) : [],
    [pack, usedPanelIds]
  );

  useEffect(() => {
    if (!theme) {
      navigate('/');
    }
  }, [theme, navigate]);

  if (!pack) return null;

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
  };

  const handleConfirmTitle = () => {
    if (pendingDecoType) {
      addDecoration(pendingDecoType, decoInsertIndex, chapterTitleInput || '第一章');
    }
    setShowTitleInput(false);
    setChapterTitleInput('');
    setPendingDecoType(null);
  };

  const handlePreview = () => navigate('/preview');
  const handleScore = () => {
    if (panelCount < 3) {
      alert('至少放3个画格才能评分哦～');
      return;
    }
    generateScore();
    navigate('/score');
  };

  const decoCategories = [
    { key: 'pause' as const, label: '停顿留白', icon: Pause, types: DECORATION_META.filter(m => m.category === 'pause') },
    { key: 'bubble' as const, label: '情绪气泡', icon: MessageCircle, types: DECORATION_META.filter(m => m.category === 'bubble') },
    { key: 'title' as const, label: '章节标题', icon: Type, types: DECORATION_META.filter(m => m.category === 'title') },
  ];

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
          <button onClick={handlePreview} className="btn-secondary !py-2 !px-4 text-sm flex items-center gap-1.5">
            <Play className="w-4 h-4 fill-current" /> 试玩
          </button>
          <button onClick={handleScore} className="btn-primary !py-2 !px-4 text-sm flex items-center gap-1.5">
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

        <div
          ref={timelineRef}
          className="relative space-y-3 min-h-[400px] py-4"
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
                  <div className="text-xs">从上到下就是读者的阅读顺序哦</div>
                </div>
              </motion.div>
            ) : (
              timeline.map((item, index) => (
                <motion.div
                  key={item.kind === 'panel' ? item.panelId : item.decoration.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -10 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                >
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
                  <button
                    onClick={() => { setDecoInsertIndex(index + 1); setShowDecoPanel(true); }}
                    className="w-full mt-2 mb-1 py-1.5 rounded-lg border border-dashed border-manga-neon/30 text-manga-neon/60 text-xs hover:bg-manga-neon/10 hover:border-manga-neon/50 transition-colors flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> 此处插入装饰
                  </button>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-20">
        <div className="max-w-md mx-auto w-full glass-panel border-t border-white/10 rounded-t-3xl p-4 pb-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-white/80 text-sm font-semibold">📦 画格库（待排序）</span>
            <span className="text-white/40 text-xs">{unusedPanels.length}个待使用 · 长按拖动</span>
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
                >
                  <PanelThumbnail
                    panel={panel}
                    small
                    showIndex
                    draggable
                    onDragStart={(e) => handlePanelDragStart(e, panel.id)}
                  />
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
                          onClick={() => handleDecoClick(deco.type, decoInsertIndex)}
                          className="p-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/10 hover:border-manga-neon/50 transition-all flex flex-col items-center gap-2"
                        >
                          <div className="w-12 h-12 rounded-xl bg-manga-deep flex items-center justify-center text-2xl text-white">
                            {deco.icon}
                          </div>
                          <span className="text-white text-xs font-medium">{deco.label}</span>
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
