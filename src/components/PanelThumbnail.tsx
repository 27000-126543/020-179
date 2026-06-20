import { motion } from 'framer-motion';
import type { Panel, Decoration, TimelineItem } from '../types';
import { DECORATION_META } from '../types';
import { useAppStore } from '../store';
import { THEME_PACKS } from '../data/themePacks';

interface PanelProps {
  panel: Panel;
  small?: boolean;
  showIndex?: boolean;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>) => void;
  onTouchStart?: (e: React.TouchEvent<HTMLDivElement>) => void;
  className?: string;
  draggable?: boolean;
  hasIntent?: boolean;
}

export function PanelThumbnail({
  panel,
  small = false,
  showIndex = false,
  onDragStart,
  onTouchStart,
  className = '',
  draggable = true,
  hasIntent = false,
}: PanelProps) {
  const sizeClasses = small
    ? 'w-20 h-28'
    : 'w-full aspect-[3/4]';

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onTouchStart={onTouchStart}
      className={`panel-frame ${sizeClasses} relative select-none transition-transform duration-200 ${className} ${draggable ? 'cursor-grab active:cursor-grabbing hover:scale-[1.02] hover:-rotate-1 active:scale-[0.98]' : ''}`}
    >
      <img
        src={panel.imageUrl}
        alt={panel.description}
        className="w-full h-full object-cover"
        draggable={false}
        loading="lazy"
      />
      {showIndex && (
        <div className="absolute top-1 left-1 w-6 h-6 rounded-full bg-manga-neon text-white text-xs font-bold flex items-center justify-center shadow-md">
          {panel.index}
        </div>
      )}
      {panel.isKeyFrame && (
        <div className={`absolute ${hasIntent ? 'top-1 right-7' : 'top-1 right-1'} w-5 h-5 rounded-full bg-manga-yellow text-manga-ink text-xs flex items-center justify-center shadow-md`}>
          ★
        </div>
      )}
      {hasIntent && (
        <div className="absolute top-1 right-1 w-5 h-5 rounded-full bg-manga-mint text-manga-ink text-xs flex items-center justify-center shadow-md animate-pulse">
          ✎
        </div>
      )}
    </div>
  );
}

interface DecorationViewProps {
  decoration: Decoration;
  small?: boolean;
}

export function DecorationView({ decoration, small = false }: DecorationViewProps) {
  const meta = DECORATION_META.find((m) => m.type === decoration.type);
  if (!meta) return null;

  if (meta.category === 'pause') {
    const height = small ? 30 : meta.height || 60;
    return (
      <div
        className="w-full flex flex-col items-center justify-center gap-1 py-3"
        style={{ minHeight: height }}
      >
        <div className="w-1/2 h-px bg-dashed border-t-2 border-dashed border-manga-neon/50" />
        <span className="text-manga-neon/70 text-xs font-medium">
          {meta.label}
        </span>
        <div className="w-1/2 h-px bg-dashed border-t-2 border-dashed border-manga-neon/50" />
      </div>
    );
  }

  if (meta.category === 'bubble') {
    const colors: Record<string, string> = {
      'bubble-1': 'bg-manga-yellow text-manga-ink border-manga-ink',
      'bubble-2': 'bg-manga-neon text-white border-manga-ink',
      'bubble-3': 'bg-manga-mint text-manga-ink border-manga-ink',
    };
    const size = small ? 'w-10 h-10 text-lg' : 'w-16 h-16 text-2xl';
    return (
      <div className="w-full flex items-center justify-center py-2">
        <motion.div
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 300 }}
          className={`${size} ${colors[decoration.type]} rounded-full border-4 flex items-center justify-center font-black shadow-sticker`}
          style={{ transform: 'rotate(-8deg)' }}
        >
          {meta.icon}
        </motion.div>
      </div>
    );
  }

  // chapter-title
  return (
    <div className="w-full py-6 flex items-center justify-center bg-gradient-to-r from-transparent via-manga-neon/20 to-transparent">
      <div className="text-center">
        <div className="text-xs text-manga-neon/70 tracking-widest mb-1">— 章节标题 —</div>
        <div className="font-display text-2xl text-white title-display px-4 py-2">
          {decoration.content || '点击编辑标题'}
        </div>
      </div>
    </div>
  );
}

interface TimelineItemViewProps {
  item: TimelineItem;
  index: number;
  onRemove?: () => void;
  onDragStart?: (e: React.DragEvent, index: number) => void;
  onDragOver?: (e: React.DragEvent, index: number) => void;
  onDrop?: (e: React.DragEvent, index: number) => void;
  onClick?: () => void;
  dragOverIndex?: number;
  hasIntent?: boolean;
}

export function TimelineItemCard({
  item,
  index,
  onRemove,
  onDragStart,
  onDragOver,
  onDrop,
  onClick,
  dragOverIndex,
  hasIntent = false,
}: TimelineItemViewProps) {
  const theme = useAppStore((s) => s.theme);
  const panels = theme ? THEME_PACKS[theme].panels : [];

  const isDragOver = dragOverIndex === index;

  return (
    <div
      className={`timeline-slot relative p-2 ${isDragOver ? 'drag-over' : ''} ${onClick ? 'cursor-pointer hover:ring-2 hover:ring-manga-mint/50 rounded-2xl' : ''}`}
      draggable
      onDragStart={(e) => onDragStart?.(e, index)}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver?.(e, index);
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop?.(e, index);
      }}
      onClick={onClick}
    >
      <div className="absolute top-2 left-2 w-6 h-6 rounded-full bg-manga-deepLight border border-manga-neon/40 text-white text-xs font-bold flex items-center justify-center z-10">
        {index + 1}
      </div>
      {onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-manga-neon/90 text-white text-sm font-bold flex items-center justify-center hover:bg-manga-neon transition-colors z-10 opacity-70 hover:opacity-100"
        >
          ×
        </button>
      )}
      {hasIntent && (
        <div className="absolute bottom-3 left-3 px-2 py-0.5 rounded-full bg-manga-mint text-manga-ink text-[10px] font-bold flex items-center gap-1 z-10 shadow-md">
          ✎ 有构思
        </div>
      )}
      <div className="w-full h-full min-h-[100px]">
        {item.kind === 'panel' ? (
          (() => {
            const p = panels.find((x: Panel) => x.id === item.panelId);
            if (!p) return null;
            return <PanelThumbnail panel={p} draggable={false} className="!w-full !h-full !aspect-auto" hasIntent={hasIntent} />;
          })()
        ) : (
          <DecorationView decoration={item.decoration} />
        )}
      </div>
    </div>
  );
}
