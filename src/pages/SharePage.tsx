import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Download, Copy, Share2, Redo2, Home,
  Check, Sparkles, Crown, QrCode, FileText, MessageSquare,
  Mic, Megaphone, Swords
} from 'lucide-react';
import html2canvas from 'html2canvas';
import PageTransition from '../components/PageTransition';
import { useAppStore } from '../store';
import { THEME_PACKS } from '../data/themePacks';

import type { SummaryTone } from '../types';

export default function SharePage() {
  const navigate = useNavigate();
  const { posterInfo, theme, score, nickname, clearAll, generateScore, generatePosterInfo, layoutSummary, timeline, summaryTone, setSummaryTone } = useAppStore();
  const posterRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [showQR, setShowQR] = useState(false);

  useEffect(() => {
    if (!theme) navigate('/');
    if (!posterInfo && score) generatePosterInfo();
    if (!layoutSummary && score) {
      // generateLayoutSummary is called when generating score
    }
  }, [theme, navigate, posterInfo, score, layoutSummary, generatePosterInfo]);

  const handleCopySummary = async () => {
    if (!layoutSummary) return;
    try {
      await navigator.clipboard.writeText(layoutSummary.fullText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      alert('复制失败，请手动复制文案～');
    }
  };

  const handleSave = async () => {
    if (!posterRef.current || saving) return;
    setSaving(true);
    try {
      const canvas = await html2canvas(posterRef.current, {
        backgroundColor: null,
        scale: 2,
        useCORS: true,
        allowTaint: true,
      });
      const link = document.createElement('a');
      link.download = `${posterInfo?.workTitle || '条漫排版'}-${posterInfo?.layoutTitle || ''}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      console.error('保存失败', e);
      alert('保存失败，请长按海报手动保存～');
    }
    setSaving(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert('复制链接失败，请手动复制～');
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: `我在条漫排版活动中获得了【${posterInfo?.layoutTitle}】称号！`,
        text: `${posterInfo?.nickname} 排的《${posterInfo?.workTitle}》得分 ${posterInfo?.totalScore}！快来挑战我吧～`,
        url: window.location.href,
      });
    } catch { /* user cancelled */ }
  };

  if (!posterInfo || !theme) return null;
  const pack = THEME_PACKS[theme];

  return (
    <PageTransition className="min-h-screen w-full relative overflow-hidden pb-24">
      <div className="absolute inset-0 halftone-bg opacity-30 pointer-events-none" />
      <div className="absolute top-[20%] right-[-15%] w-[400px] h-[400px] rounded-full bg-manga-neon/15 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[10%] left-[-15%] w-[400px] h-[400px] rounded-full bg-manga-mint/15 blur-[100px] pointer-events-none" />

      <div className="relative max-w-md mx-auto px-5 pt-6">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/score')}
            className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <div>
            <div className="font-display text-xl text-white title-display text-center">🎬 分享海报</div>
            <div className="text-white/50 text-xs text-center">保存海报，晒出你的排版天赋</div>
          </div>
          <button
            onClick={() => { clearAll(); navigate('/'); }}
            className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20"
          >
            <Home className="w-5 h-5 text-white" />
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9, rotate: -3 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 0.5, type: 'spring', stiffness: 120 }}
          className="flex justify-center mb-6"
        >
          <div
            ref={posterRef}
            className="w-full max-w-[340px] rounded-3xl overflow-hidden relative"
            style={{
              background: 'linear-gradient(160deg, #2D1B69 0%, #1A1236 50%, #2D1B69 100%)',
              boxShadow: '0 25px 80px rgba(0,0,0,0.6), 0 0 60px rgba(255,61,138,0.2)',
            }}
          >
            <div
              className="absolute inset-0 opacity-40 pointer-events-none"
              style={{
                backgroundImage: 'radial-gradient(circle, rgba(255,61,138,0.2) 1px, transparent 1px)',
                backgroundSize: '10px 10px',
              }}
            />

            <div className="relative p-5 pb-4">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-manga-neon/20 border border-manga-neon/40 text-manga-neon text-xs font-bold mb-2">
                    <Sparkles className="w-3 h-3" />
                    漫画排版挑战
                  </div>
                  <h2 className="font-display text-2xl title-display text-white leading-tight">
                    {pack.emoji} {posterInfo.workTitle}
                  </h2>
                  <div className="text-white/60 text-sm mt-1">题材：{posterInfo.themeName}</div>
                </div>
                <div className="text-center">
                  <div
                    className="w-16 h-16 rounded-2xl flex flex-col items-center justify-center text-white relative overflow-hidden"
                    style={{
                      background: 'linear-gradient(135deg, #FF3D8A 0%, #FFE66D 100%)',
                      boxShadow: '0 8px 24px rgba(255,61,138,0.4)',
                    }}
                  >
                    <Crown className="w-4 h-4 absolute top-1 text-manga-ink/50" />
                    <div className="font-display text-2xl leading-none mt-1">{posterInfo.totalScore}</div>
                    <div className="text-[9px] opacity-80">分</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-4">
                {posterInfo.panels.map((url, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + i * 0.1 }}
                    className="relative"
                  >
                    <div
                      className="aspect-[3/4] rounded-xl overflow-hidden border-2"
                      style={{
                        borderColor: i === 1 ? '#FF3D8A' : 'rgba(255,255,255,0.15)',
                        boxShadow: i === 1 ? '0 0 20px rgba(255,61,138,0.5)' : 'none',
                        transform: i === 1 ? 'scale(1.05)' : 'scale(1)',
                        zIndex: i === 1 ? 2 : 1,
                      }}
                    >
                      <img src={url} alt={`画格${i + 1}`} className="w-full h-full object-cover" />
                    </div>
                    <div className="absolute top-1 left-1 w-5 h-5 rounded-full bg-black/60 backdrop-blur text-white text-[10px] font-bold flex items-center justify-center">
                      {['开', '转', '结'][i]}
                    </div>
                  </motion.div>
                ))}
              </div>

              <div
                className="rounded-2xl p-4 mb-4 text-center"
                style={{
                  background: 'linear-gradient(135deg, rgba(255,61,138,0.15), rgba(255,230,109,0.1))',
                  border: '1px solid rgba(255,61,138,0.3)',
                }}
              >
                <div className="text-manga-yellow text-[10px] tracking-widest mb-1">★ 排版称号 ★</div>
                <div className="font-display text-2xl title-display text-white mb-1">
                  「{posterInfo.layoutTitle}」
                </div>
                <div className="text-white/60 text-xs">—— {posterInfo.nickname}</div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                <div>
                  <div className="text-white/40 text-[10px]">原作</div>
                  <div className="text-white text-xs font-medium">{pack.workTitle} · {pack.workAuthor}</div>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="w-12 h-12 rounded-lg bg-white flex items-center justify-center text-manga-ink"
                    style={{
                      backgroundImage: 'linear-gradient(45deg, #ccc 25%, transparent 25%, transparent 75%, #ccc 75%), linear-gradient(45deg, #ccc 25%, white 25%, white 75%, #ccc 75%)',
                      backgroundSize: '6px 6px',
                      backgroundPosition: '0 0, 3px 3px',
                    }}
                  >
                    <QrCode className="w-8 h-8 text-manga-ink/80" />
                  </div>
                  <div>
                    <div className="text-white/70 text-[10px] leading-tight">扫码挑战<br />同款排版</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="h-1.5 bg-gradient-neon" />
          </div>
        </motion.div>

        <AnimatePresence>
          {layoutSummary && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
              className="glass-panel p-4 mb-5"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-manga-neon" />
                  <h3 className="font-display text-lg text-white title-display">📝 排版回放摘要</h3>
                </div>
                <button
                  onClick={handleCopySummary}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    copiedSummary
                      ? 'bg-manga-mint text-manga-ink'
                      : 'bg-manga-neon/20 border border-manga-neon/50 text-manga-neon hover:bg-manga-neon/30'
                  }`}
                >
                  {copiedSummary ? (
                    <><Check className="w-3.5 h-3.5" /> 已复制</>
                  ) : (
                    <><MessageSquare className="w-3.5 h-3.5" /> 复制文案</>
                  )}
                </button>
              </div>

              <div className="mb-3">
                <div className="text-white/60 text-[11px] mb-2">🎨 选择文案口吻</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'interview' as SummaryTone, label: '作者访谈', icon: Mic, color: 'manga-neon' },
                    { key: '安利' as SummaryTone, label: '评论区安利', icon: Megaphone, color: 'manga-yellow' },
                    { key: 'challenge' as SummaryTone, label: '挑战宣言', icon: Swords, color: 'manga-mint' },
                  ].map(tone => {
                    const Icon = tone.icon;
                    const isActive = summaryTone === tone.key;
                    return (
                      <button
                        key={tone.key}
                        onClick={() => setSummaryTone(tone.key)}
                        className={`p-2.5 rounded-xl text-xs font-medium transition-all flex flex-col items-center gap-1 ${
                          isActive
                            ? tone.color === 'manga-neon'
                              ? 'bg-manga-neon/25 border-2 border-manga-neon text-manga-neon'
                              : tone.color === 'manga-yellow'
                                ? 'bg-manga-yellow/25 border-2 border-manga-yellow text-manga-yellow'
                                : 'bg-manga-mint/25 border-2 border-manga-mint text-manga-mint'
                            : 'bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white/80'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{tone.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white/5 rounded-xl p-4 border border-white/10 whitespace-pre-wrap text-white/80 text-sm leading-relaxed">
                {layoutSummary.fullText}
              </div>
              <div className="mt-3 text-white/50 text-[11px]">
                💡 复制文案后可以直接粘贴到评论区、微博、小红书等平台分享哦～如果填写了分镜构思，也会自动加入文案中
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="glass-panel p-4 mb-5"
        >
          <div className="flex items-center gap-2 mb-3">
            <Share2 className="w-4 h-4 text-manga-yellow" />
            <h3 className="font-display text-lg text-white title-display">分享你的作品</h3>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {[
              { icon: Download, label: '保存图片', action: handleSave, active: saved, activeLabel: '已保存' },
              { icon: Copy, label: '复制链接', action: handleCopy, active: copied, activeLabel: '已复制' },
              { icon: Share2, label: '系统分享', action: handleNativeShare },
              { icon: () => <span>💬</span>, label: '分享好友', action: () => alert('请使用系统分享或保存图片后手动发送～') },
            ].map((item, i) => {
              const Icon = item.icon;
              const isActive = item.active;
              return (
                <motion.button
                  key={i}
                  whileTap={{ scale: 0.92 }}
                  onClick={item.action}
                  className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                >
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${
                      isActive
                        ? 'bg-manga-mint text-manga-ink'
                        : 'bg-gradient-to-br from-manga-neon/30 to-manga-yellow/20 text-white'
                    }`}
                  >
                    {isActive ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                  </div>
                  <span className="text-white/80 text-[11px] font-medium">
                    {isActive ? item.activeLabel : item.label}
                  </span>
                </motion.button>
              );
            })}
          </div>
          {saving && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 py-3 rounded-xl bg-manga-neon/20 text-manga-neon text-sm text-center font-medium"
            >
              🎨 正在生成高清海报...
            </motion.div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65 }}
          className="glass-panel p-5 mb-6"
        >
          <div className="text-center">
            <div className="text-white/60 text-xs mb-2">💡 分享海报到社交平台</div>
            <p className="text-white/90 text-sm mb-4 leading-relaxed">
              将海报分享到微博、小红书、朋友圈，<br />
              带上话题 <span className="text-manga-neon font-medium">#条漫排版挑战</span>，<br />
              有机会获得原作作者签名周边哦！
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => { generateScore(); navigate('/edit'); }}
                className="btn-secondary flex-1 flex items-center justify-center gap-2 text-sm"
              >
                <Redo2 className="w-4 h-4" /> 重新排版
              </button>
              <button
                onClick={() => { clearAll(); navigate('/'); }}
                className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm"
              >
                <Sparkles className="w-4 h-4" /> 换个题材
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {showQR && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowQR(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur z-50 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.8 }}
              className="bg-white rounded-3xl p-6 max-w-xs w-full"
            >
              <div className="aspect-square rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
                <div className="text-center text-gray-500">
                  <QrCode className="w-24 h-24 mx-auto mb-2 opacity-50" />
                  <div className="text-sm">扫码参与挑战</div>
                </div>
              </div>
              <button onClick={() => setShowQR(false)} className="btn-secondary w-full">
                关闭
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
