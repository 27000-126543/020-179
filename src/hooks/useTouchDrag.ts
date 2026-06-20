import { useState, useRef, useCallback, useEffect } from 'react';
import type { DecorationType } from '../types';

export type TouchDragSource =
  | { type: 'library'; panelId: string }
  | { type: 'timeline'; index: number }
  | { type: 'decoration'; decoType: DecorationType }
  | null;

interface UseTouchDragOptions {
  longPressDelay?: number;
  onDragStart?: (source: TouchDragSource, e: React.TouchEvent) => void;
  onDragMove?: (source: TouchDragSource, x: number, y: number) => void;
  onDragEnd?: (source: TouchDragSource, x: number, y: number) => void;
}

export function useTouchDrag(options: UseTouchDragOptions = {}) {
  const {
    longPressDelay = 400,
    onDragStart,
    onDragMove,
    onDragEnd,
  } = options;

  const [isDragging, setIsDragging] = useState(false);
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
  const [dragSource, setDragSource] = useState<TouchDragSource>(null);

  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartPos = useRef<{ x: number; y: number } | null>(null);
  const currentSource = useRef<TouchDragSource>(null);
  const hasMoved = useRef(false);

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);

  const startDrag = useCallback((source: TouchDragSource, e: React.TouchEvent) => {
    if (!source) return;
    const touch = e.touches[0] || e.changedTouches[0];
    const x = touch.clientX;
    const y = touch.clientY;

    currentSource.current = source;
    setDragSource(source);
    setDragPosition({ x, y });
    setIsDragging(true);
    hasMoved.current = false;

    // 添加震动反馈（如果设备支持）
    if (navigator.vibrate) {
      try { navigator.vibrate(30); } catch {}
    }

    onDragStart?.(source, e);
  }, [onDragStart]);

  const handleTouchStart = useCallback((source: TouchDragSource, e: React.TouchEvent) => {
    if (!source) return;
    const touch = e.touches[0];
    touchStartPos.current = { x: touch.clientX, y: touch.clientY };
    currentSource.current = source;

    clearLongPressTimer();
    longPressTimer.current = setTimeout(() => {
      startDrag(source, e);
    }, longPressDelay);
  }, [longPressDelay, clearLongPressTimer, startDrag]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!currentSource.current) return;
    const touch = e.touches[0];
    const x = touch.clientX;
    const y = touch.clientY;

    // 如果还没开始拖拽，检查是否移动了超过阈值，如果是则取消长按
    if (!isDragging && touchStartPos.current) {
      const dx = Math.abs(x - touchStartPos.current.x);
      const dy = Math.abs(y - touchStartPos.current.y);
      if (dx > 10 || dy > 10) {
        clearLongPressTimer();
      }
      return;
    }

    if (isDragging) {
      e.preventDefault();
      e.stopPropagation();
      setDragPosition({ x, y });
      hasMoved.current = true;
      onDragMove?.(currentSource.current, x, y);
    }
  }, [isDragging, clearLongPressTimer, onDragMove]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    clearLongPressTimer();

    if (isDragging && currentSource.current) {
      const touch = e.changedTouches[0];
      const x = touch.clientX;
      const y = touch.clientY;

      onDragEnd?.(currentSource.current, x, y);

      setIsDragging(false);
      setDragSource(null);
    }

    touchStartPos.current = null;
    currentSource.current = null;
    hasMoved.current = false;
  }, [isDragging, clearLongPressTimer, onDragEnd]);

  const handleTouchCancel = useCallback(() => {
    clearLongPressTimer();
    if (isDragging) {
      setIsDragging(false);
      setDragSource(null);
    }
    touchStartPos.current = null;
    currentSource.current = null;
    hasMoved.current = false;
  }, [isDragging, clearLongPressTimer]);

  useEffect(() => {
    const handleWindowTouchMove = (e: TouchEvent) => {
      if (isDragging) {
        e.preventDefault();
      }
    };

    if (isDragging) {
      window.addEventListener('touchmove', handleWindowTouchMove, { passive: false });
    }

    return () => {
      window.removeEventListener('touchmove', handleWindowTouchMove);
    };
  }, [isDragging]);

  useEffect(() => {
    return () => {
      clearLongPressTimer();
    };
  }, [clearLongPressTimer]);

  const getDragHandlers = useCallback((source: TouchDragSource) => {
    return {
      onTouchStart: (e: React.TouchEvent) => handleTouchStart(source, e),
      onTouchMove: handleTouchMove,
      onTouchEnd: handleTouchEnd,
      onTouchCancel: handleTouchCancel,
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd, handleTouchCancel]);

  return {
    isDragging,
    dragPosition,
    dragSource,
    getDragHandlers,
    startDrag,
  };
}
