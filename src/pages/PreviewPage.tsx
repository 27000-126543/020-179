import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronUp, Award, ArrowLeft, Lightbulb, AlertTriangle, BookOpen, User, MessageSquareText, Heart, Sparkles } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import { DecorationView } from '../components/PanelThumbnail';
import { useAppStore } from '../store';
import { THEME_PACKS } from '../data/themePacks';
import { calculatePanelDiffs } from '../utils/scoring';
import type { PanelDiff, ReaderFeedback } from '../types';

export default function PreviewPage() {
  const navigate = useNavigate();
  const { theme, timeline, generateScore, getAuthorTimeline, showCompareMode, setShowCompareMode, readerFeedback, generateReaderFeedback, clearReaderFeedback } = useAppStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showTips, setShowTips] = useState<Record<number, boolean>>({});
  const [progress, setProgress] = useState(0);
  const [showEmptyAlert, setShowEmptyAlert] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef<number | null>(null);
  const isTransitioning = useRef(false);
  const hasTriggeredFeedback = useRef(false);

  const pack = theme ? THEME_PACKS[theme] : null;
  const authorTimeline = useMemo(() => getAuthorTimeline(), [getAuthorTimeline]);
  const displayTimeline = showCompareMode ? authorTimeline : timeline;
  const panelCount = displayTimeline.filter(t => t.kind === 'panel').length;
  const hasReadableContent = panelCount >= 1;

  const panelDiffs = useMemo<Record<string, PanelDiff>>(() => {
    if (!theme) return {};
    const diffs = calculatePanelDiffs(timeline, theme);
    const map: Record<string, PanelDiff> = {};
    diffs.forEach(d => { map[d.panelId] = d; });
    return map;
  }, [timeline, theme]);

  useEffect(() => {
    if (!theme) {
      navigate('/');
      return;
    }
    if (!hasReadableContent) {
      setShowEmptyAlert(true);
    }
  }, [theme, navigate, hasReadableContent]);

  useEffect(() => {
    setProgress(displayTimeline.length ? ((currentIndex + 1) / displayTimeline.length) * 100 : 0);
  }, [currentIndex, displayTimeline.length]);

  useEffect(() => {
    setCurrentIndex(0);
  }, [showCompareMode]);

  const getPanel = (item: any) => {
    if (item.kind === 'panel') {
      return pack?.panels.find((p: any) => p.id === item.panelId);
    }
    return null;
  };

  const goTo = (nextIdx: number) => {
    if (isTransitioning.current) return;
    if (nextIdx < 0 || nextIdx >= displayTimeline.length) return;
    isTransitioning.current = true;
    setCurrentIndex(nextIdx);
    const item = displayTimeline[nextIdx];
    const panel = getPanel(item);
    if (!showCompareMode && panel?.isKeyFrame && panel?.rhythmTip) {
      setShowTips(prev => ({ ...prev, [nextIdx]: true }));
      setTimeout(() => {
        setShowTips(prev => {
          const n = { ...prev };
          delete n[nextIdx];
          return n;
        });
      }, 3500);
    }
    setTimeout(() => { isTransitioning.current = false; }, 400);
  };

  const handleToggleCompare = () => {
    setShowCompareMode(!showCompareMode);
  };

  const getDiffInfo = (panelId: string) => {
    const diff = panelDiffs[panelId];
    if (!diff) return null;
    if (!diff.isSignificant) return null;
    return diff;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    startYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (startYRef.current === null) return;
    const delta = startYRef.current - e.changedTouches[0].clientY;
    if (Math.abs(delta) > 30) {
      if (delta > 0) goTo(currentIndex + 1);
      else goTo(currentIndex - 1);
    }
    startYRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) < 20) return;
    e.deltaY > 0 ? goTo(currentIndex + 1) : goTo(currentIndex - 1);
  };

  const getEmotionIcon = (emotion: ReaderFeedback['emotion']) => {
    switch (emotion) {
      case 'love': return <Heart className="w-3 h-3 text-manga-neon" />;
      case 'wow': return <Sparkles className="w-3 h-3 text-manga-yellow" />;
      case 'think': return <MessageSquareText className="w-3 h-3 text-manga-mint" />;
      case 'cry': return <Heart className="w-3 h-3 text-blue-400" />;
      case 'fun': return <Sparkles className="w-3 h-3 text-manga-neon" />;
      default: return <Heart className="w-3 h-3" />;
    }
  };

  const isLast = currentIndex >= displayTimeline.length - 1;

  useEffect(() => {
    if (isLast && !hasTriggeredFeedback.current && !showCompareMode && hasReadableContent) {
      hasTriggeredFeedback.current = true;
      setTimeout(() => {
        generateReaderFeedback();
        setShowFeedback(true);
      }, 800);
    }
  }, [isLast, showCompareMode, generateReaderFeedback, hasReadableContent]);

  const handleScore = () => {
    if (panelCount < 3) {
      alert('至少需要3个画格才能评分哦，先返回去完善排版吧～');
      return;
    }
    generateScore();
    navigate('/score');
  };

  const handleCloseFeedback = () => {
    setShowFeedback(false);
    clearReaderFeedback();
  };

  if (!pack) return null;

  const currentItem = displayTimeline[currentIndex];
  const currentPanel = getPanel(currentItem);
  const currentDiff = currentItem.kind === 'panel' ? getDiffInfo(currentItem.panelId) : null;

  if (!hasReadableContent) {
    return (
      <PageTransition className="fixed inset-0 z-50 bg-black flex items-center justify-center p-6">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-full max-w-sm glass-panel p-6 text-center"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-manga-yellow/20 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-manga-yellow" />
          </div>
          <h3 className="font-display text-2xl text-white title-display mb-3">还没有可阅读内容</h3>
          <p className="text-white/70 text-sm mb-6">
            请先在排版页至少加入至少1个画格才能开始试读哦～
          </p>
          <p className="text-white/50 text-xs mb-6">
            返回排版页，把画格拖入时间轴就可以啦
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => navigate('/edit')}
              className="btn-secondary flex-1 flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              返回排版
            </button>
            <button
              onClick={() => {
                setShowEmptyAlert(false);
                navigate('/edit');
              }}
              className="btn-primary flex-1"
            >
              去添加画格
            </button>
          </div>
        </motion.div>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="fixed inset-0 z-50 bg-black">
      <div className="absolute top-0 left-0 right-0 h-1 z-50 bg-white/10">
        <motion.div
          className="h-full bg-gradient-neon"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      <div className="absolute top-4 left-0 right-0 z-40 flex flex-col gap-2 px-5">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/edit')}
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur flex items-center justify-center hover:bg-black/60"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <div className="px-4 py-1.5 rounded-full bg-black/40 backdrop-blur text-white text-sm font-medium">
            {currentIndex + 1} / {displayTimeline.length}
          </div>
          <button
            onClick={handleScore}
            className="px-4 h-10 rounded-full bg-manga-neon text-white text-sm font-bold flex items-center gap-1 shadow-neon"
          >
            <Award className="w-4 h-4" /> 评分
          </button>
        </div>

        <div className="flex justify-center">
          <div className="inline-flex rounded-full bg-black/40 backdrop-blur p-1">
            <button
              onClick={() => setShowCompareMode(false)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1 ${
                !showCompareMode
                  ? 'bg-manga-neon text-white shadow-neon'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" /> 我的排版
            </button>
            <button
              onClick={handleToggleCompare}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1 ${
                showCompareMode
                  ? 'bg-manga-mint text-white shadow-neon'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> 作者推荐
            </button>
          </div>
        </div>
      </div>


      <div
        ref={containerRef}
        className="absolute inset-0 touch-none overflow-hidden select-none"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
        onClick={() => goTo(currentIndex + 1)}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '-30%', opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 flex flex-col items-center justify-center p-4 pb-24"
          >
            {currentItem.kind === 'panel' && currentPanel ? (
              <div className="w-full max-w-md">
                <div className={`panel-frame aspect-[3/4] w-full relative transition-all duration-300 ${
                  currentDiff ? 'ring-4 ring-manga-yellow ring-offset-2 ring-offset-black shadow-[0_0_30px_rgba(255,230,109,0.5)]' : ''
                }`}>
                  <img
                    src={currentPanel.imageUrl}
                    alt={currentPanel.description}
                    className="w-full h-full object-cover"
                  />
                  {currentDiff && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-manga-yellow text-manga-ink text-xs font-bold shadow-xl">
                      ⚠️ 位置差异 {currentDiff.diff > 0 ? `+${currentDiff.diff}` : currentDiff.diff}
                    </div>
                  )}
                  {showCompareMode && currentDiff && (
                    <div className="absolute bottom-3 left-3 right-3 px-3 py-2 rounded-xl bg-black/80 backdrop-blur text-xs text-white/90">
                      你的位置：第{currentDiff.userPosition + 1}格 · 作者位置：第{currentDiff.correctPosition + 1}格
                    </div>
                  )}
                </div>
                <div className="mt-4 text-center">
                  <p className="text-white/60 text-xs mb-1">
                    第{currentIndex + 1}格
                    {currentDiff && <span className="ml-2 text-manga-yellow">位置差异较大</span>}
                  </p>
                  <p className="text-white/80 text-sm">{currentPanel.description}</p>
                </div>
              </div>
            ) : currentItem.kind === 'decoration' ? (
              <div className="w-full max-w-md glass-panel p-6">
                <DecorationView decoration={currentItem.decoration} />
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {showTips[currentIndex] && currentPanel?.rhythmTip && (
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              className="absolute left-1/2 bottom-32 -translate-x-1/2 z-40 w-[85%] max-w-sm"
            >
              <div className="relative bg-manga-yellow text-manga-ink px-5 py-4 rounded-2xl shadow-2xl">
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-5 h-5 bg-manga-yellow rotate-45" />
                <div className="absolute -bottom-10 left-1/2 -translate-x-1/2">
                  <motion.div
                    animate={{ y: [0, 10, 0] }}
                    transition={{ repeat: Infinity, duration: 1.2 }}
                    className="text-manga-yellow text-2xl"
                  >
                    👆
                  </motion.div>
                </div>
                <div className="flex items-start gap-3 relative z-10">
                  <div className="w-8 h-8 rounded-full bg-manga-ink text-manga-yellow flex items-center justify-center shrink-0">
                    <Lightbulb className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-sm mb-1">作者小提示</div>
                    <div className="text-sm">{currentPanel.rhythmTip}</div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowTips(prev => { const n = { ...prev }; delete n[currentIndex]; return n; });
                    }}
                    className="w-6 h-6 rounded-full bg-manga-ink/20 flex items-center justify-center shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="absolute bottom-0 left-0 right-0 z-40 px-6 pb-10 pt-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
        <div className="max-w-md mx-auto">
          <motion.div
            animate={!isLast ? { y: [0, 8, 0] } : {}}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="flex flex-col items-center text-white/60 mb-6"
          >
            <ChevronUp className="w-6 h-6 mb-1" />
            <span className="text-xs">{isLast ? '已经是最后一格啦' : '上滑继续阅读'}</span>
          </motion.div>

          <div className="flex gap-1.5 justify-center mb-4">
            {displayTimeline.slice(Math.max(0, currentIndex - 4), currentIndex + 5).map((item, i) => {
              const realIdx = Math.max(0, currentIndex - 4) + i;
              const isPanel = item.kind === 'panel';
              const diff = isPanel ? getDiffInfo(item.panelId) : null;
              return (
                <button
                  key={realIdx}
                  onClick={(e) => { e.stopPropagation(); goTo(realIdx); }}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    realIdx === currentIndex
                      ? diff
                        ? 'w-6 bg-manga-yellow shadow-[0_0_10px_rgba(255,230,109,0.8)]'
                        : 'w-6 bg-manga-neon shadow-neon'
                      : realIdx < currentIndex
                      ? diff
                        ? 'w-1.5 bg-manga-yellow/70'
                        : 'w-1.5 bg-white/50'
                      : diff
                      ? 'w-1.5 bg-manga-yellow/40'
                      : 'w-1.5 bg-white/20'
                  }`}
                />
              );
            })}
          </div>

          {isLast && (
            <motion.button
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={(e) => { e.stopPropagation(); handleScore(); }}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              <Award className="w-5 h-5" />
              阅读完毕，查看评分！
            </motion.button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showEmptyAlert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="w-full max-w-sm glass-panel p-6 text-center"
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-manga-yellow/20 flex items-center justify-center">
                <AlertTriangle className="w-8 h-8 text-manga-yellow" />
              </div>
              <h3 className="font-display text-2xl text-white title-display mb-3">时间轴还是空的哦</h3>
              <p className="text-white/70 text-sm mb-6">
                返回排版页，把画格拖入时间轴<br />至少1个画格就可以开始试读啦～
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => navigate('/edit')}
                  className="btn-secondary flex-1 flex items-center justify-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  返回排版
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showFeedback && readerFeedback.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleCloseFeedback}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end"
          >
            <motion.div
              initial={{ y: 500 }}
              animate={{ y: 0 }}
              exit={{ y: 500 }}
              transition={{ type: 'spring', damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md mx-auto bg-gradient-card rounded-t-3xl p-5 border-t border-white/10 max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-2xl text-white title-display flex items-center gap-2">
                    <MessageSquareText className="w-5 h-5 text-manga-mint" />
                    读者热评
                  </h3>
                  <p className="text-white/50 text-xs mt-1">看完你的排版，读者们说...</p>
                </div>
                <button onClick={handleCloseFeedback} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                  <X className="w-4 h-4 text-white/80" />
                </button>
              </div>

              <div className="space-y-3 mb-5">
                {readerFeedback.map((fb, idx) => (
                  <motion.div
                    key={fb.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.08 }}
                    className="p-3 rounded-2xl bg-white/5 border border-white/10"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-manga-deep flex items-center justify-center text-xl shrink-0">
                        {fb.avatar}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-white font-semibold text-sm">{fb.nickname}</span>
                          <span className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center">
                            {getEmotionIcon(fb.emotion)}
                          </span>
                        </div>
                        <p className="text-white/80 text-sm leading-relaxed">{fb.content}</p>
                        {fb.relatedPanelIndex !== undefined && (
                          <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-manga-neon/15 border border-manga-neon/30">
                            <span className="text-manga-neon text-[10px] font-bold">第{fb.relatedPanelIndex + 1}格</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => { handleCloseFeedback(); navigate('/edit'); }}
                  className="btn-secondary flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" /> 回去调整
                </button>
                <button
                  onClick={() => { handleCloseFeedback(); handleScore(); }}
                  className="btn-primary flex items-center justify-center gap-1.5"
                >
                  <Award className="w-4 h-4" /> 查看评分
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
