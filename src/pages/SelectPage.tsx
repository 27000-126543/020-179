import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Info, Sparkles, Flame, BookOpen, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import PageTransition from '../components/PageTransition';
import { THEME_PACKS, HOT_WORKS } from '../data/themePacks';
import { useAppStore } from '../store';
import type { ThemeType } from '../types';

export default function SelectPage() {
  const navigate = useNavigate();
  const selectTheme = useAppStore((s) => s.selectTheme);
  const [showInfo, setShowInfo] = useState(false);

  const handleSelect = (theme: ThemeType) => {
    selectTheme(theme);
    navigate('/edit');
  };

  return (
    <PageTransition className="min-h-screen w-full relative overflow-hidden">
      <div className="absolute inset-0 halftone-bg opacity-40 pointer-events-none" />
      <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-manga-neon/20 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] rounded-full bg-manga-mint/20 blur-[100px] pointer-events-none" />

      <div className="relative max-w-md mx-auto px-5 pt-8 pb-20">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-manga-neon flex items-center justify-center shadow-neon animate-pulseGlow">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm text-white/60">条漫互动活动</span>
          </div>
          <button
            onClick={() => setShowInfo(true)}
            className="w-10 h-10 rounded-full bg-white/10 backdrop-blur flex items-center justify-center hover:bg-white/20 transition-colors"
          >
            <Info className="w-5 h-5 text-white/80" />
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <h1 className="font-display text-4xl md:text-5xl title-display text-white mb-3 leading-tight">
            你来当<span className="text-manga-neon">漫画家</span>
          </h1>
          <p className="text-white/70 text-base leading-relaxed">
            选择故事题材，亲手重排画格顺序，体验作者如何用节奏调动情绪！
          </p>
          <div className="mt-4 flex items-center gap-2 text-xs text-manga-yellow">
            <Sparkles className="w-4 h-4" />
            <span>一键生成你的专属排版海报，分享给好友吧！</span>
          </div>
        </motion.div>

        <div className="mb-4 flex items-center gap-2">
          <span className="sticker" style={{ transform: 'rotate(-1deg)' }}>
            <Flame className="w-4 h-4 inline mr-1 text-manga-neon" />
            选择题材开始创作
          </span>
        </div>

        <div className="space-y-4 mb-10">
          {Object.values(THEME_PACKS).map((pack, i) => (
            <motion.button
              key={pack.type}
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + i * 0.1, type: 'spring', stiffness: 120 }}
              whileHover={{ scale: 1.02, x: 5 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleSelect(pack.type)}
              className={`w-full text-left rounded-3xl overflow-hidden relative group bg-gradient-to-br ${pack.coverColor} shadow-card-3d`}
            >
              <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
              <div className="relative p-5 flex items-center gap-4">
                <div className="w-20 h-24 rounded-2xl bg-white/20 backdrop-blur-sm border-2 border-white/40 flex items-center justify-center text-5xl shadow-inner shrink-0">
                  {pack.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-display text-2xl text-white text-stroke">{pack.name}</h3>
                    <span className="px-2 py-0.5 rounded-full bg-white/30 text-white text-xs font-bold backdrop-blur">
                      {pack.panelCount}格
                    </span>
                  </div>
                  <p className="text-white/90 text-sm mb-2 font-medium">{pack.tagline}</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {pack.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-full bg-black/25 text-white/90 text-xs backdrop-blur-sm"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
                <ChevronRight className="w-6 h-6 text-white/80 group-hover:translate-x-1 transition-transform shrink-0" />
              </div>
              <div className="relative px-5 pb-4">
                <div className="text-white/70 text-xs">
                  原作：<span className="text-white font-medium">{pack.workTitle}</span> · {pack.workAuthor}
                </div>
              </div>
            </motion.button>
          ))}
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <span className="text-white/80 font-semibold text-sm">🔥 热门作品推荐</span>
            <span className="text-white/50 text-xs">更多 ›</span>
          </div>
          <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-2 -mx-5 px-5">
            {HOT_WORKS.map((work, i) => (
              <motion.div
                key={work.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 + i * 0.08 }}
                className="shrink-0 w-28 rounded-xl overflow-hidden glass-panel p-2 cursor-pointer hover:bg-white/20 transition-colors"
              >
                <div className="w-full aspect-[3/4] rounded-lg bg-gradient-to-br from-manga-deepLight to-manga-deep flex items-center justify-center text-4xl mb-2">
                  {work.cover}
                </div>
                <div className="text-white text-xs font-semibold truncate">{work.title}</div>
                <div className="text-white/50 text-[10px] truncate">作者·{work.author}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {showInfo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => setShowInfo(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4"
        >
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-gradient-card rounded-3xl p-6 border border-white/10"
          >
            <h3 className="font-display text-2xl text-white title-display mb-4">🎮 怎么玩？</h3>
            <ul className="space-y-3 text-white/80 text-sm mb-6">
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-manga-neon text-white text-xs font-bold flex items-center justify-center shrink-0">1</span>
                选择恋爱/悬疑/搞笑题材的短篇素材包
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-manga-neon text-white text-xs font-bold flex items-center justify-center shrink-0">2</span>
                把画格拖到时间线上排序，可添加停顿、气泡、标题
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-manga-neon text-white text-xs font-bold flex items-center justify-center shrink-0">3</span>
                一键试玩，像看条漫一样滑动阅读，系统会提示你节奏
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-manga-neon text-white text-xs font-bold flex items-center justify-center shrink-0">4</span>
                查看趣味评分和专属称号，生成分享海报！
              </li>
            </ul>
            <button onClick={() => setShowInfo(false)} className="btn-primary w-full">
              懂了，开始创作！
            </button>
          </motion.div>
        </motion.div>
      )}
    </PageTransition>
  );
}
