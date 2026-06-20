import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Undo2, Redo2, RefreshCw, Play, Award, ArrowLeft,
  Sparkles, Type, Pause, MessageCircle, Plus, X,
  Info, CheckCircle2, ChevronDown, ChevronUp,
  Save, Trash2, FileText, AlertCircle, Check,
  Zap, Heart, TrendingUp, AlertTriangle,
  PenTool, GitCompare, ArrowRight, Minus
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
    addAllUnusedPanels, rhythmAnalysis, currentDraftId,
    saveDraft, loadDraft, deleteDraft, getDraftsForTheme,
    panelIntents, setPanelIntent,
    draftComparison, compareDraftWithCurrent, clearDraftComparison,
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
  const [showRhythmPanel, setShowRhythmPanel] = useState(true);
  const [showDraftPanel, setShowDraftPanel] = useState(false);
  const [draftNameInput, setDraftNameInput] = useState('');
  const [showDraftNameInput, setShowDraftNameInput] = useState(false);
  const [saveDraftTip, setSaveDraftTip] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [showIntentEditor, setShowIntentEditor] = useState(false);
  const [editingPanelId, setEditingPanelId] = useState<string | null>(null);
  const [editingPanel, setEditingPanel] = useState<Panel | null>(null);
  const [intentReason, setIntentReason] = useState('');
  const [intentEmphasis, setIntentEmphasis] = useState<import('../types').PanelIntent['emphasis']>(undefined);
  const [showComparisonView, setShowComparisonView] = useState(false);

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

  const themeDrafts = theme ? getDraftsForTheme(theme) : [];

  const handleSaveDraft = (name?: string) => {
    const success = saveDraft(name);
    if (success) {
      setSaveDraftTip(currentDraftId ? '草稿已更新 ✓' : '草稿已保存 ✓');
      setTimeout(() => setSaveDraftTip(null), 2000);
    } else {
      setSaveDraftTip('最多只能保存3个草稿哦');
      setTimeout(() => setSaveDraftTip(null), 2500);
    }
  };

  const handleLoadDraft = (draftId: string) => {
    loadDraft(draftId);
    setShowDraftPanel(false);
    setSaveDraftTip('已切换草稿');
    setTimeout(() => setSaveDraftTip(null), 1500);
  };

  const handleDeleteDraft = (draftId: string) => {
    deleteDraft(draftId);
    setDeleteConfirmId(null);
  };

  const handleConfirmSaveDraft = () => {
    handleSaveDraft(draftNameInput || undefined);
    setShowDraftNameInput(false);
    setDraftNameInput('');
  };

  const handleOpenIntentEditor = (panelId: string) => {
    const panel = allPanels.find(p => p.id === panelId);
    if (!panel) return;
    const existing = panelIntents[panelId];
    setEditingPanelId(panelId);
    setEditingPanel(panel);
    setIntentReason(existing?.reason || '');
    setIntentEmphasis(existing?.emphasis);
    setShowIntentEditor(true);
  };

  const handleSaveIntent = () => {
    if (!editingPanelId) return;
    setPanelIntent(editingPanelId, intentReason.trim(), intentEmphasis);
    setShowIntentEditor(false);
    setEditingPanelId(null);
    setEditingPanel(null);
    setIntentReason('');
    setIntentEmphasis(undefined);
    setSaveDraftTip('分镜构思已保存');
    setTimeout(() => setSaveDraftTip(null), 1500);
  };

  const emphasisOptions: { key: NonNullable<import('../types').PanelIntent['emphasis']>; label: string; icon: string }[] = [
    { key: 'pace', label: '控节奏', icon: '⏱️' },
    { key: 'emotion', label: '推情绪', icon: '💗' },
    { key: 'twist', label: '做反转', icon: '🔄' },
    { key: 'climax', label: '造高潮', icon: '⚡' },
    { key: 'transition', label: '转场用', icon: '🔀' },
    { key: 'ending', label: '留结尾', icon: '🎬' },
  ];

  const handleCompareDrafts = (draftId: string) => {
    compareDraftWithCurrent(draftId);
    setShowComparisonView(true);
    setShowDraftPanel(false);
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  const getOverallLabel = (overall: string) => {
    switch (overall) {
      case 'excellent': return { text: '超棒', color: 'text-manga-neon', bg: 'bg-manga-neon/20' };
      case 'good': return { text: '不错', color: 'text-manga-mint', bg: 'bg-manga-mint/20' };
      case 'average': return { text: '一般', color: 'text-manga-yellow', bg: 'bg-manga-yellow/20' };
      default: return { text: '待优化', color: 'text-white/60', bg: 'bg-white/10' };
    }
  };

  const getMetricIcon = (key: string) => {
    switch (key) {
      case 'openingPace': return <Zap className="w-3 h-3" />;
      case 'rhythmDensity': return <TrendingUp className="w-3 h-3" />;
      case 'climaxPlacement': return <AlertTriangle className="w-3 h-3" />;
      case 'endingImpact': return <Heart className="w-3 h-3" />;
      case 'creativity': return <Sparkles className="w-3 h-3" />;
      default: return <Info className="w-3 h-3" />;
    }
  };

  const getMetricLabel = (key: string) => {
    switch (key) {
      case 'openingPace': return '开头节奏';
      case 'rhythmDensity': return '节奏留白';
      case 'climaxPlacement': return '反转位置';
      case 'endingImpact': return '结尾冲击';
      case 'creativity': return '创意加分';
      default: return '';
    }
  };

  const getIssueIcon = (type: string) => {
    switch (type) {
      case 'success': return <CheckCircle2 className="w-4 h-4 text-manga-mint flex-shrink-0" />;
      case 'warning': return <AlertCircle className="w-4 h-4 text-manga-yellow flex-shrink-0" />;
      default: return <Info className="w-4 h-4 text-manga-neon flex-shrink-0" />;
    }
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
            onClick={() => setShowDraftPanel(true)}
            className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors relative"
          >
            <FileText className="w-4 h-4 text-white" />
            {themeDrafts.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-manga-neon text-white text-[10px] flex items-center justify-center font-bold">
                {themeDrafts.length}
              </span>
            )}
          </button>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              if (currentDraftId) {
                handleSaveDraft();
              } else {
                setShowDraftNameInput(true);
              }
            }}
            className="!py-2 !px-3 text-xs rounded-xl bg-manga-neon/20 border border-manga-neon/50 text-manga-neon flex items-center gap-1 hover:bg-manga-neon/30 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            {currentDraftId ? '更新' : '存为'}
          </button>
          <button
            onClick={handlePreview}
            className={`btn-secondary !py-2 !px-3 text-sm flex items-center gap-1.5 ${!hasReadableContent ? '!opacity-60' : ''}`}
          >
            <Play className="w-4 h-4 fill-current" /> 试玩
          </button>
          <button
            onClick={handleScore}
            className={`btn-primary !py-2 !px-3 text-sm flex items-center gap-1.5 ${panelCount < 3 ? '!opacity-70' : ''}`}
          >
            <Award className="w-4 h-4" /> 评分
          </button>
        </div>
      </div>

      <AnimatePresence>
        {saveDraftTip && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-[110px] left-1/2 -translate-x-1/2 z-50"
          >
            <div className="px-4 py-2 rounded-full bg-manga-deep border border-manga-neon/50 text-manga-neon text-sm font-medium shadow-neon">
              {saveDraftTip}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 max-w-md mx-auto w-full px-4 pb-64">
        {rhythmAnalysis && (
          <div className="mb-4 rounded-2xl overflow-hidden glass-panel border border-white/10">
            <button
              onClick={() => setShowRhythmPanel(!showRhythmPanel)}
              className="w-full px-4 py-3 flex items-center justify-between hover:bg-white/5 transition-colors"
            >
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg ${getOverallLabel(rhythmAnalysis.overall).bg} flex items-center justify-center`}>
                  <TrendingUp className={`w-4 h-4 ${getOverallLabel(rhythmAnalysis.overall).color}`} />
                </div>
                <div className="text-left">
                  <div className="text-white text-sm font-semibold flex items-center gap-2">
                    实时节奏分析
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getOverallLabel(rhythmAnalysis.overall).bg} ${getOverallLabel(rhythmAnalysis.overall).color}`}>
                      {getOverallLabel(rhythmAnalysis.overall).text} · {rhythmAnalysis.score}分
                    </span>
                  </div>
                  <div className="text-white/50 text-[11px]">随你的排版实时更新</div>
                </div>
              </div>
              {showRhythmPanel ? (
                <ChevronUp className="w-4 h-4 text-white/50" />
              ) : (
                <ChevronDown className="w-4 h-4 text-white/50" />
              )}
            </button>

            <AnimatePresence>
              {showRhythmPanel && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 space-y-4">
                    <div className="grid grid-cols-5 gap-1">
                      {Object.entries(rhythmAnalysis.metrics).map(([key, value]) => (
                        <div key={key} className="text-center">
                          <div className="w-full h-16 bg-white/5 rounded-lg relative overflow-hidden mb-1.5">
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${value}%` }}
                              className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-manga-neon to-manga-mint rounded-t-lg"
                              style={{ transition: 'height 0.5s ease-out' }}
                            />
                          </div>
                          <div className="text-white/70 text-[9px] flex items-center justify-center gap-0.5 mb-0.5">
                            {getMetricIcon(key)}
                            {getMetricLabel(key)}
                          </div>
                          <div className="text-white font-bold text-sm">{value}</div>
                        </div>
                      ))}
                    </div>

                    {rhythmAnalysis.paceCurve.length > 0 && (
                      <div className="pt-3 border-t border-white/10">
                        <div className="text-white/60 text-[11px] mb-2">📈 情绪节奏曲线</div>
                        <div className="flex items-end gap-1 h-16">
                          {rhythmAnalysis.paceCurve.map((v, i) => (
                            <motion.div
                              key={i}
                              initial={{ height: 0 }}
                              animate={{ height: `${v}%` }}
                              className="flex-1 rounded-t-sm bg-gradient-to-t from-manga-neon/60 to-manga-yellow/60"
                              style={{ transition: 'height 0.5s ease-out' }}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-3 border-t border-white/10 space-y-2">
                      <div className="text-white/60 text-[11px] mb-2">💡 即时建议</div>
                      {rhythmAnalysis.issues.map((issue, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="flex items-start gap-2 p-2.5 rounded-xl bg-white/5"
                        >
                          {getIssueIcon(issue.type)}
                          <div className="flex-1 min-w-0">
                            <div className="text-white text-xs font-medium">{issue.message}</div>
                            {issue.suggestion && (
                              <div className="text-white/50 text-[11px] mt-0.5">{issue.suggestion}</div>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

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
                          hasIntent={item.kind === 'panel' ? !!panelIntents[item.panelId] : false}
                          onClick={() => {
                            if (item.kind === 'decoration' && item.decoration.type === 'chapter-title') {
                              setPendingDecoType('chapter-title');
                              setDecoInsertIndex(index);
                              setChapterTitleInput(item.decoration.content || '');
                              removeFromTimeline(index);
                              setShowTitleInput(true);
                            } else if (item.kind === 'panel') {
                              handleOpenIntentEditor(item.panelId);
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

      <AnimatePresence>
        {showDraftNameInput && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDraftNameInput(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-gradient-card rounded-3xl p-6 border border-white/10"
            >
              <h3 className="font-display text-2xl text-white title-display mb-4 text-center">💾 保存草稿</h3>
              <input
                autoFocus
                value={draftNameInput}
                onChange={(e) => setDraftNameInput(e.target.value)}
                placeholder={`例如：方案 ${themeDrafts.length + 1}`}
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:border-manga-neon mb-5"
              />
              <div className="flex gap-3">
                <button onClick={() => setShowDraftNameInput(false)} className="btn-secondary flex-1">取消</button>
                <button onClick={handleConfirmSaveDraft} className="btn-primary flex-1">保存</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDraftPanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDraftPanel(false)}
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
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-2xl text-white title-display">📋 我的草稿</h3>
                <button onClick={() => setShowDraftPanel(false)} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                  <X className="w-4 h-4 text-white/80" />
                </button>
              </div>

              <div className="text-white/50 text-xs mb-4">
                最多保存 3 个草稿 · 同一题材可以切换对比
              </div>

              <div className="space-y-3 max-h-[50vh] overflow-y-auto">
                {themeDrafts.length === 0 ? (
                  <div className="text-center py-12 text-white/40">
                    <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <div className="text-sm">还没有保存任何草稿</div>
                    <div className="text-xs mt-1">点击顶部「存为」按钮保存当前排版</div>
                  </div>
                ) : (
                  themeDrafts.map((draft) => (
                    <motion.div
                      key={draft.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`p-4 rounded-2xl border ${
                        currentDraftId === draft.id
                          ? 'bg-manga-neon/20 border-manga-neon/50'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      } transition-colors`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            {currentDraftId === draft.id && (
                              <span className="px-1.5 py-0.5 rounded bg-manga-neon text-white text-[9px] font-bold">当前</span>
                            )}
                            <span className="text-white font-semibold truncate">{draft.name}</span>
                          </div>
                          <div className="text-white/50 text-xs flex items-center gap-2">
                            <span>{draft.timeline.filter(t => t.kind === 'panel').length} 个画格</span>
                            <span>·</span>
                            <span>更新于 {formatDate(draft.updatedAt)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {currentDraftId !== draft.id && (
                            <button
                              onClick={() => handleCompareDrafts(draft.id)}
                              className="px-2 py-1.5 rounded-lg bg-manga-mint/20 text-manga-mint text-xs font-medium hover:bg-manga-mint/30 transition-colors flex items-center gap-0.5"
                            >
                              <GitCompare className="w-3 h-3" /> 对比
                            </button>
                          )}
                          <button
                            onClick={() => handleLoadDraft(draft.id)}
                            className="px-3 py-1.5 rounded-lg bg-manga-neon/20 text-manga-neon text-xs font-medium hover:bg-manga-neon/30 transition-colors"
                          >
                            切换
                          </button>
                          {deleteConfirmId === draft.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleDeleteDraft(draft.id)}
                                className="p-1.5 rounded-lg bg-manga-neon text-white hover:bg-manga-neon/80 transition-colors"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeleteConfirmId(null)}
                                className="p-1.5 rounded-lg bg-white/10 text-white/60 hover:bg-white/20 transition-colors"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeleteConfirmId(draft.id)}
                              className="p-1.5 rounded-lg bg-white/10 text-white/40 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showIntentEditor && editingPanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowIntentEditor(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-gradient-card rounded-3xl p-5 border border-white/10 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-2xl text-white title-display flex items-center gap-2">
                  <PenTool className="w-5 h-5 text-manga-mint" />
                  分镜意图
                </h3>
                <button onClick={() => setShowIntentEditor(false)} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                  <X className="w-4 h-4 text-white/80" />
                </button>
              </div>

              <div className="flex gap-3 mb-5 p-3 rounded-2xl bg-white/5 border border-white/10">
                <div className="w-20 h-28 shrink-0 panel-frame">
                  <img src={editingPanel.imageUrl} alt="" className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-1.5 py-0.5 rounded bg-manga-neon/20 text-manga-neon text-[10px] font-bold">第{editingPanel.index}格</span>
                    {editingPanel.isKeyFrame && (
                      <span className="px-1.5 py-0.5 rounded bg-manga-yellow/20 text-manga-yellow text-[10px] font-bold">★ 关键帧</span>
                    )}
                  </div>
                  <p className="text-white/80 text-sm line-clamp-3">{editingPanel.description}</p>
                </div>
              </div>

              <div className="mb-4">
                <div className="text-white/70 text-sm font-semibold mb-2 flex items-center gap-1.5">
                  <span>🎯</span> 这格的作用是（单选）
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {emphasisOptions.map(opt => (
                    <button
                      key={opt.key}
                      onClick={() => setIntentEmphasis(intentEmphasis === opt.key ? undefined : opt.key)}
                      className={`p-2.5 rounded-xl text-xs font-medium transition-all flex flex-col items-center gap-1 ${
                        intentEmphasis === opt.key
                          ? 'bg-manga-mint text-manga-ink'
                          : 'bg-white/5 text-white/70 hover:bg-white/10 border border-white/10'
                      }`}
                    >
                      <span className="text-lg">{opt.icon}</span>
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-5">
                <div className="text-white/70 text-sm font-semibold mb-2 flex items-center gap-1.5">
                  <span>✍️</span> 我的构思理由
                </div>
                <textarea
                  value={intentReason}
                  onChange={(e) => setIntentReason(e.target.value)}
                  placeholder="例如：把这格放最开头，是想一上来就让读者看到男女主相遇的瞬间，第一时间建立CP感..."
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:border-manga-neon resize-none"
                />
                <div className="text-white/40 text-[11px] mt-1.5 text-right">
                  这个理由会出现在你的分享摘要和评分评语里哦
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowIntentEditor(false)}
                  className="btn-secondary flex-1"
                >
                  取消
                </button>
                <button
                  onClick={handleSaveIntent}
                  className="btn-primary flex-1 flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> 保存构思
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showComparisonView && draftComparison && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => { setShowComparisonView(false); clearDraftComparison(); }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end"
          >
            <motion.div
              initial={{ y: 400 }}
              animate={{ y: 0 }}
              exit={{ y: 400 }}
              transition={{ type: 'spring', damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md mx-auto bg-gradient-card rounded-t-3xl p-5 border-t border-white/10 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-display text-2xl text-white title-display flex items-center gap-2">
                  <GitCompare className="w-5 h-5 text-manga-yellow" />
                  草稿对比
                </h3>
                <button
                  onClick={() => { setShowComparisonView(false); clearDraftComparison(); }}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
                >
                  <X className="w-4 h-4 text-white/80" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="p-3 rounded-2xl bg-manga-neon/15 border border-manga-neon/40">
                  <div className="text-[10px] text-manga-neon font-bold uppercase tracking-wider mb-1">方案 A（当前）</div>
                  <div className="text-white font-semibold text-sm truncate">{draftComparison.draftA.name}</div>
                  <div className="text-white/50 text-xs mt-1">{draftComparison.panelCountA}格 · 节奏{draftComparison.rhythmScoreDiff.scoreA}分</div>
                </div>
                <div className="p-3 rounded-2xl bg-manga-mint/15 border border-manga-mint/40">
                  <div className="text-[10px] text-manga-mint font-bold uppercase tracking-wider mb-1">方案 B</div>
                  <div className="text-white font-semibold text-sm truncate">{draftComparison.draftB.name}</div>
                  <div className="text-white/50 text-xs mt-1">{draftComparison.panelCountB}格 · 节奏{draftComparison.rhythmScoreDiff.scoreB}分</div>
                </div>
              </div>

              <div className="mb-5 p-4 rounded-2xl bg-white/5 border border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-white/70 text-sm font-semibold">📊 节奏评分变化</span>
                  <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                    draftComparison.rhythmScoreDiff.diff > 0
                      ? 'bg-manga-mint/20 text-manga-mint'
                      : draftComparison.rhythmScoreDiff.diff < 0
                      ? 'bg-manga-neon/20 text-manga-neon'
                      : 'bg-white/10 text-white/60'
                  }`}>
                    {draftComparison.rhythmScoreDiff.diff > 0 ? '↑' : draftComparison.rhythmScoreDiff.diff < 0 ? '↓' : '→'}
                    {draftComparison.rhythmScoreDiff.diff > 0 ? '+' : ''}{draftComparison.rhythmScoreDiff.diff}分
                  </div>
                </div>
                <div className="space-y-2">
                  {draftComparison.rhythmScoreDiff.metricDiffs.map(m => (
                    <div key={m.key} className="flex items-center gap-2">
                      <span className="text-white/60 text-xs w-14 shrink-0">{m.label}</span>
                      <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden flex">
                        <div
                          className="h-full bg-manga-neon/70"
                          style={{ width: `${Math.max(m.valueA, 5)}%` }}
                        />
                      </div>
                      <span className="text-white/40 text-xs w-6 text-right">{m.valueA}</span>
                      {m.diff > 0 ? (
                        <ArrowRight className="w-3 h-3 text-manga-mint" />
                      ) : m.diff < 0 ? (
                        <ArrowRight className="w-3 h-3 text-manga-neon" />
                      ) : (
                        <Minus className="w-3 h-3 text-white/40" />
                      )}
                      <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden flex">
                        <div
                          className="h-full bg-manga-mint/70"
                          style={{ width: `${Math.max(m.valueB, 5)}%` }}
                        />
                      </div>
                      <span className="text-white/60 text-xs w-6">{m.valueB}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mb-5 p-4 rounded-2xl bg-white/5 border border-white/10">
                <div className="text-white/70 text-sm font-semibold mb-3">🎨 装饰数量差异</div>
                <div className="space-y-2 text-sm">
                  {[
                    { key: 'pause', label: '停顿留白', a: draftComparison.decorationDiff.pauseA, b: draftComparison.decorationDiff.pauseB },
                    { key: 'bubble', label: '情绪气泡', a: draftComparison.decorationDiff.bubbleA, b: draftComparison.decorationDiff.bubbleB },
                    { key: 'title', label: '章节标题', a: draftComparison.decorationDiff.titleA, b: draftComparison.decorationDiff.titleB },
                  ].map(row => (
                    <div key={row.key} className="flex items-center gap-2">
                      <span className="text-white/60 text-xs w-16">{row.label}</span>
                      <div className="flex-1 text-center">
                        <span className="px-2 py-0.5 rounded bg-manga-neon/20 text-manga-neon text-xs font-bold">{row.a}个</span>
                      </div>
                      <span className="text-white/30 text-xs">→</span>
                      <div className="flex-1 text-center">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                          row.b > row.a ? 'bg-manga-mint/20 text-manga-mint' :
                          row.b < row.a ? 'bg-manga-yellow/20 text-manga-yellow' :
                          'bg-white/10 text-white/60'
                        }`}>{row.b}个</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mb-5">
                <div className="text-white/70 text-sm font-semibold mb-3">🔀 画格顺序差异（≥2格）</div>
                {draftComparison.orderDifferences.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-center text-white/40 text-sm">
                    🎯 两个方案的画格顺序完全一致
                  </div>
                ) : (
                  <div className="space-y-2">
                    {draftComparison.orderDifferences.slice(0, 5).map(diff => (
                      <div key={diff.panelId} className="p-3 rounded-xl bg-white/5 border border-white/10">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-1.5 py-0.5 rounded bg-manga-neon/20 text-manga-neon text-[10px] font-bold">A方案 第{diff.posA + 1}格</span>
                          <ArrowRight className="w-3 h-3 text-white/30" />
                          <span className="px-1.5 py-0.5 rounded bg-manga-mint/20 text-manga-mint text-[10px] font-bold">B方案 第{diff.posB + 1}格</span>
                          <span className={`ml-auto px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            Math.abs(diff.diff) >= 4 ? 'bg-manga-yellow/20 text-manga-yellow' : 'bg-white/10 text-white/60'
                          }`}>
                            {diff.diff > 0 ? '+' : ''}{diff.diff}格
                          </span>
                        </div>
                        <div className="text-white/60 text-xs truncate">{diff.description}</div>
                      </div>
                    ))}
                    {draftComparison.orderDifferences.length > 5 && (
                      <div className="text-center text-white/40 text-xs">
                        还有 {draftComparison.orderDifferences.length - 5} 处差异...
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  if (draftComparison.draftB.id !== 'current') {
                    loadDraft(draftComparison.draftB.id);
                  }
                  setShowComparisonView(false);
                  clearDraftComparison();
                }}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                <ArrowRight className="w-4 h-4" /> 切换到 B 方案
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
