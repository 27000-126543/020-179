import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronUp, Award, ArrowLeft, Lightbulb, AlertTriangle } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import { DecorationView } from '../components/PanelThumbnail';
import { useAppStore } from '../store';
import { THEME_PACKS } from '../data/themePacks';

export default function PreviewPage() {
  const navigate = useNavigate();
  const { theme, timeline, generateScore } = useAppStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showTips, setShowTips] = useState<Record<number, boolean>>({});
  const [progress, setProgress] = useState(0);
  const [showEmptyAlert, setShowEmptyAlert] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef<number | null>(null);
  const isTransitioning = useRef(false);

  const pack = theme ? THEME_PACKS[theme] : null;
  const panelCount = timeline.filter(t => t.kind === 'panel').length;
  const hasReadableContent = panelCount >= 1;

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
    setProgress(timeline.length ? ((currentIndex + 1) / timeline.length) * 100 : 0);
  }, [currentIndex, timeline.length]);

  const getPanel = (item: any) => {
    if (item.kind === 'panel') {
      return pack?.panels.find((p: any) => p.id === item.panelId);
    }
    return null;
  };

  const goTo = (nextIdx: number) => {
    if (isTransitioning.current) return;
    if (nextIdx < 0 || nextIdx >= timeline.length) return;
    isTransitioning.current = true;
    setCurrentIndex(nextIdx);
    const item = timeline[nextIdx];
    const panel = getPanel(item);
    if (panel?.isKeyFrame && panel?.rhythmTip) {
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

  const handleScore = () => {
    if (panelCount < 3) {
      alert('至少需要3个画格才能评分哦，先返回去完善排版吧～');
      return;
    }
    generateScore();
    navigate('/score');
  };

  if (!pack) return null;

  const currentItem = timeline[currentIndex];
  const currentPanel = getPanel(currentItem);
  const isLast = currentIndex >= timeline.length - 1;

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

      <div className="absolute top-4 left-0 right-0 z-40 flex items-center justify-between px-5">
        <button
          onClick={() => navigate('/edit')}
          className="w-10 h-10 rounded-full bg-black/40 backdrop-blur flex items-center justify-center hover:bg-black/60"
        >
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <div className="px-4 py-1.5 rounded-full bg-black/40 backdrop-blur text-white text-sm font-medium">
          {currentIndex + 1} / {timeline.length}
        </div>
        <button
          onClick={handleScore}
          className="px-4 h-10 rounded-full bg-manga-neon text-white text-sm font-bold flex items-center gap-1 shadow-neon"
        >
          <Award className="w-4 h-4" /> 评分
        </button>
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
                <div className="panel-frame aspect-[3/4] w-full">
                  <img
                    src={currentPanel.imageUrl}
                    alt={currentPanel.description}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="mt-4 text-center">
                  <p className="text-white/60 text-xs mb-1">第{currentIndex + 1}格</p>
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
            {timeline.slice(Math.max(0, currentIndex - 4), currentIndex + 5).map((item, i) => {
              const realIdx = Math.max(0, currentIndex - 4) + i;
              return (
                <button
                  key={realIdx}
                  onClick={(e) => { e.stopPropagation(); goTo(realIdx); }}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    realIdx === currentIndex
                      ? 'w-6 bg-manga-neon shadow-neon'
                      : realIdx < currentIndex
                      ? 'w-1.5 bg-white/50'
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
    </PageTransition>
  );
}
