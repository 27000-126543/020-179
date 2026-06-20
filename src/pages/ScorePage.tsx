import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Share2, Redo2, Sparkles, Trophy, Target,
  Lightbulb, Zap, Heart, Star, Quote
} from 'lucide-react';
import PageTransition from '../components/PageTransition';
import { useAppStore } from '../store';
import { THEME_PACKS } from '../data/themePacks';

interface ScoreBarProps {
  label: string;
  value: number;
  max: number;
  color: string;
  icon: any;
  delay: number;
}

function ScoreBar({ label, value, max, color, icon: Icon, delay }: ScoreBarProps) {
  const [displayVal, setDisplayVal] = useState(0);
  const pct = (value / max) * 100;

  useEffect(() => {
    const t = setTimeout(() => {
      const start = performance.now();
      const duration = 900;
      const animate = (now: number) => {
        const elapsed = now - start;
        const prog = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - prog, 3);
        setDisplayVal(Math.round(value * eased));
        if (prog < 1) requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
    }, delay);
    return () => clearTimeout(t);
  }, [value, delay]);

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: delay / 1000 + 0.2 }}
      className="space-y-2"
    >
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2 text-white/80">
          <Icon className={`w-4 h-4 ${color}`} />
          <span>{label}</span>
        </div>
        <span className={`font-bold font-display text-lg ${color}`}>
          {displayVal}<span className="text-xs text-white/40">/{max}</span>
        </span>
      </div>
      <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ delay: delay / 1000 + 0.3, duration: 0.8, ease: 'easeOut' }}
          className={`h-full rounded-full ${color.replace('text-', 'bg-')}`}
          style={{
            boxShadow: '0 0 12px currentColor',
          }}
        />
      </div>
    </motion.div>
  );
}

function RadarChart({ scores }: { scores: { label: string; value: number }[] }) {
  const size = 220;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 80;
  const sides = scores.length;

  const points = useMemo(() => scores.map((s, i) => {
    const angle = (Math.PI * 2 * i) / sides - Math.PI / 2;
    const r = (s.value / 100) * maxR;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
      labelX: cx + Math.cos(angle) * (maxR + 22),
      labelY: cy + Math.sin(angle) * (maxR + 22),
      axisEndX: cx + Math.cos(angle) * maxR,
      axisEndY: cy + Math.sin(angle) * maxR,
    };
  }), [scores]);

  const gridLevels = [0.25, 0.5, 0.75, 1];

  const polygonPoints = points.map(p => `${p.x},${p.y}`).join(' ');

  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <defs>
          <radialGradient id="radarGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF3D8A" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#FFE66D" stopOpacity="0.2" />
          </radialGradient>
        </defs>
        {gridLevels.map((lv, i) => (
          <polygon
            key={i}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
            points={scores.map((_, si) => {
              const angle = (Math.PI * 2 * si) / sides - Math.PI / 2;
              const r = lv * maxR;
              return `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`;
            }).join(' ')}
          />
        ))}
        {points.map((p, i) => (
          <line
            key={i}
            x1={cx} y1={cy}
            x2={p.axisEndX} y2={p.axisEndY}
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="1"
          />
        ))}
        <motion.polygon
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.8, type: 'spring', stiffness: 100 }}
          style={{ transformOrigin: `${cx}px ${cy}px` }}
          points={polygonPoints}
          fill="url(#radarGrad)"
          stroke="#FF3D8A"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {points.map((p, i) => (
          <motion.circle
            key={i}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 1 + i * 0.08 }}
            cx={p.x} cy={p.y} r="4"
            fill="#FFE66D"
            stroke="#1A1236"
            strokeWidth="2"
          />
        ))}
        {points.map((p, i) => (
          <text
            key={i}
            x={p.labelX} y={p.labelY}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="rgba(255,255,255,0.7)"
            fontSize="11"
            fontWeight="600"
          >
            {scores[i].label}
          </text>
        ))}
      </svg>
    </div>
  );
}

function Confetti() {
  const colors = ['#FF3D8A', '#FFE66D', '#4ECDC4', '#2D1B69', '#fff'];
  const pieces = useMemo(() =>
    Array.from({ length: 40 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      delay: Math.random() * 0.8,
      duration: 2.5 + Math.random() * 1.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 6 + Math.random() * 8,
      rotate: Math.random() * 360,
    })), []
  );
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {pieces.map(p => (
        <motion.div
          key={p.id}
          initial={{ y: -30, opacity: 0, rotate: 0 }}
          animate={{ y: '120vh', opacity: 1, rotate: p.rotate * 3 }}
          transition={{
            delay: p.delay,
            duration: p.duration,
            ease: 'linear',
            opacity: { duration: 0.2, delay: p.delay }
          }}
          className="absolute"
          style={{
            left: `${p.x}%`,
            top: 0,
            width: p.size,
            height: p.size,
            background: p.color,
            borderRadius: Math.random() > 0.5 ? '50%' : '2px',
          }}
        />
      ))}
    </div>
  );
}

export default function ScorePage() {
  const navigate = useNavigate();
  const { score, theme, nickname, generateScore } = useAppStore();
  const [showTitle, setShowTitle] = useState(false);
  const [totalDisplay, setTotalDisplay] = useState(0);

  useEffect(() => {
    if (!theme) navigate('/');
    if (score && score.totalScore >= 80) {
      setTimeout(() => setShowTitle(true), 1000);
    }
  }, [theme, navigate, score]);

  useEffect(() => {
    if (!score) return;
    const start = performance.now();
    const duration = 1500;
    const animate = (now: number) => {
      const elapsed = now - start;
      const prog = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - prog, 4);
      setTotalDisplay(Math.round(score.totalScore * eased));
      if (prog < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [score]);

  if (!score || !theme) return null;
  const pack = THEME_PACKS[theme];

  const radarScores = [
    { label: '顺序', value: (score.orderScore / 40) * 100 },
    { label: '节奏', value: (score.rhythmScore / 30) * 100 },
    { label: '创意', value: (score.creativityScore / 10) * 100 },
    { label: '结尾', value: (score.endingScore / 20) * 100 },
  ];

  return (
    <PageTransition className="min-h-screen w-full relative overflow-hidden">
      {score.totalScore >= 80 && <Confetti />}
      <div className="absolute inset-0 halftone-bg opacity-30 pointer-events-none" />
      <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-manga-neon/10 blur-[100px] pointer-events-none" />

      <div className="relative max-w-md mx-auto px-5 pt-6 pb-12">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/edit')}
            className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <div className="text-center">
            <div className="text-white/50 text-xs">{nickname}</div>
            <div className="font-display text-xl text-white title-display">{pack.name} · 排版报告</div>
          </div>
          <button
            onClick={() => navigate('/share')}
            className="w-10 h-10 rounded-full bg-manga-neon flex items-center justify-center shadow-neon"
          >
            <Share2 className="w-5 h-5 text-white" />
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, type: 'spring' }}
          className="glass-panel p-6 mb-5 text-center relative overflow-hidden"
        >
          <div className="absolute top-4 right-4 flex items-center gap-1 text-manga-yellow">
            <Star className="w-4 h-4 fill-current" />
            <Star className="w-4 h-4 fill-current" />
            <Star className="w-4 h-4 fill-current" />
          </div>
          <div className="text-white/60 text-sm mb-2 flex items-center justify-center gap-2">
            <Trophy className="w-4 h-4 text-manga-yellow" />
            排版总分
          </div>
          <div className="flex items-end justify-center gap-2 mb-1">
            <span className="font-display text-7xl title-display bg-gradient-neon bg-clip-text text-transparent leading-none">
              {totalDisplay}
            </span>
            <span className="text-white/40 font-display text-2xl mb-2">/100</span>
          </div>
          {showTitle && (
            <motion.div
              initial={{ scale: 3, opacity: 0, rotate: -30 }}
              animate={{ scale: 1, opacity: 1, rotate: -6 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="inline-block mt-4 px-6 py-2 rounded-full bg-manga-neon text-white font-display text-xl shadow-neon"
              style={{ boxShadow: '0 0 30px rgba(255,61,138,0.5)' }}
            >
              🏆 {score.title}
            </motion.div>
          )}
          {!showTitle && score.totalScore < 80 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="mt-4 inline-block px-5 py-2 rounded-full bg-white/10 text-white/90 font-display text-lg"
            >
              ✨ {score.title}
            </motion.div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-panel p-5 mb-5"
        >
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-manga-neon" />
            <h3 className="font-display text-lg text-white title-display">能力雷达</h3>
          </div>
          <RadarChart scores={radarScores} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-panel p-5 mb-5 space-y-4"
        >
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-4 h-4 text-manga-yellow" />
            <h3 className="font-display text-lg text-white title-display">详细评分</h3>
          </div>
          <ScoreBar label="顺序相似度" value={score.orderScore} max={40} color="text-manga-neon" icon={Zap} delay={0} />
          <ScoreBar label="节奏留白" value={score.rhythmScore} max={30} color="text-manga-yellow" icon={Heart} delay={150} />
          <ScoreBar label="结尾冲击" value={score.endingScore} max={20} color="text-manga-mint" icon={Lightbulb} delay={300} />
          <ScoreBar label="创意加分" value={score.creativityScore} max={10} color="text-purple-300" icon={Sparkles} delay={450} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mb-5 relative"
        >
          <div className="card-comic p-6" style={{ background: '#F5F0E8' }}>
            <Quote className="w-8 h-8 text-manga-neon/30 mb-2" />
            <p className="text-manga-ink text-lg font-display leading-relaxed mb-4">
              "{score.comment}"
            </p>
            <div className="flex items-center justify-between pt-4 border-t-2 border-dashed border-manga-ink/20">
              <div>
                <div className="text-manga-ink/60 text-xs">作者留言</div>
                <div className="text-manga-ink text-sm font-medium">{score.authorComment}</div>
              </div>
              <div className="text-right">
                <div className="font-display text-manga-ink">{pack.workAuthor}</div>
                <div className="text-manga-ink/50 text-xs">原作·{pack.workTitle}</div>
              </div>
            </div>
          </div>
          <div className="absolute -top-2 -right-2 w-10 h-10 rounded-full bg-manga-neon text-white font-display flex items-center justify-center shadow-neon rotate-12">
            TOP
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="flex gap-3"
        >
          <button
            onClick={() => { generateScore(); }}
            className="btn-secondary flex-1 flex items-center justify-center gap-2"
          >
            <Redo2 className="w-4 h-4" /> 再排一次
          </button>
          <button
            onClick={() => navigate('/share')}
            className="btn-primary flex-1 flex items-center justify-center gap-2"
          >
            <Share2 className="w-4 h-4" /> 生成海报
          </button>
        </motion.div>
      </div>
    </PageTransition>
  );
}
