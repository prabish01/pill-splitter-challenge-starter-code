import { useState, useRef, useCallback } from "react";

type PillDraw = {
  startX: number;
  startY: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  id: number;

  borderRadius?: {
    tl: number;
    tr: number;
    bl: number;
    br: number;
  };
};

type DragInfo = {
  pillId: number;
  offsetX: number;
  offsetY: number;
};

const PillSplitter = () => {
  const [pills, setPills] = useState<PillDraw[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [dragInfo, setDragInfo] = useState<DragInfo | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [currentDraw, setCurrentDraw] = useState<PillDraw | null>(null);
  const [justFinishedDrawing, setJustFinishedDrawing] = useState(false);
  const [hasDragged, setHasDragged] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [drawStartPos, setDrawStartPos] = useState<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  const getRandomColor = () => {
    const colors = ["bg-red-400/50", "bg-blue-400/50", "bg-green-400/50", "bg-yellow-400/50", "bg-purple-400/50", "bg-pink-400/50", "bg-indigo-400/50", "bg-teal-400/50", "bg-orange-400/50", "bg-cyan-400/50", "bg-lime-400/50", "bg-rose-400/50"];

    return colors[Math.floor(Math.random() * colors.length)];
  };

  const getBorderRadius = (pill: PillDraw) => {
    const radius = pill.borderRadius || { tl: 20, tr: 20, bl: 20, br: 20 };
    return `${radius.tl}px ${radius.tr}px ${radius.br}px ${radius.bl}px`;
  };

  const ensureBorderRadius = (pill: PillDraw) => {
    return {
      ...pill,
      borderRadius: pill.borderRadius || { tl: 20, tr: 20, bl: 20, br: 20 },
    };
  };

  const getMousePosition = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    if (!containerRef.current) {
      return { x: 0, y: 0 };
    }
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
      const pos = getMousePosition(e);
      setMousePos(pos);

      if (drawStartPos && !isDrawing) {
        const distance = Math.sqrt(Math.pow(pos.x - drawStartPos.x, 2) + Math.pow(pos.y - drawStartPos.y, 2));
        if (distance > 5) {
          setIsDrawing(true);
          setHasDrawn(true);
          setCurrentDraw({
            startX: drawStartPos.x,
            startY: drawStartPos.y,
            x: Math.min(pos.x, drawStartPos.x),
            y: Math.min(pos.y, drawStartPos.y),
            width: Math.max(40, Math.abs(pos.x - drawStartPos.x)),
            height: Math.max(40, Math.abs(pos.y - drawStartPos.y)),
            color: getRandomColor(),
            id: nextId.current++,
          });
        }
      }

      if (isDrawing && currentDraw) {
        const width = Math.max(40, Math.abs(pos.x - currentDraw.startX));
        const height = Math.max(40, Math.abs(pos.y - currentDraw.startY));
        const x = Math.min(pos.x, currentDraw.startX);
        const y = Math.min(pos.y, currentDraw.startY);

        setCurrentDraw({
          ...currentDraw,
          x,
          y,
          width,
          height,
        });
      }

      if (dragInfo) {
        setHasDragged(true);
        setPills((prev) =>
          prev.map((pill) =>
            pill.id === dragInfo.pillId
              ? {
                  ...pill,
                  x: pos.x - dragInfo.offsetX,
                  y: pos.y - dragInfo.offsetY,
                }
              : pill
          )
        );
      }
    },
    [isDrawing, currentDraw, dragInfo, drawStartPos]
  );

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    const pos = getMousePosition(e);

    const clickedPill = pills.find((pill) => pos.x >= pill.x && pos.x <= pill.x + pill.width && pos.y >= pill.y && pos.y <= pill.y + pill.height);

    if (clickedPill) {
      setHasDragged(false);
      setDragInfo({
        pillId: clickedPill.id,
        offsetX: pos.x - clickedPill.x,
        offsetY: pos.y - clickedPill.y,
      });
    } else {
      setDrawStartPos(pos);
      setHasDrawn(false);
    }
  };

  const handleMouseUp = () => {
    const justDragged = hasDragged;

    if (isDrawing && currentDraw && hasDrawn) {
      setPills((prev) => [...prev, currentDraw]);
      setJustFinishedDrawing(true);
      setTimeout(() => setJustFinishedDrawing(false), 100);
    }
    setIsDrawing(false);
    setCurrentDraw(null);
    setHasDrawn(false);
    setDrawStartPos(null);
    setDragInfo(null);
    if (justDragged) {
      setTimeout(() => setHasDragged(false), 200);
    } else {
      setHasDragged(false);
    }
  };
  const intersectsLines = (pill: PillDraw, mouseX: number, mouseY: number) => {
    const intersectsVertical = mouseX >= pill.x && mouseX <= pill.x + pill.width;
    const intersectsHorizontal = mouseY >= pill.y && mouseY <= pill.y + pill.height;
    return intersectsVertical || intersectsHorizontal;
  };

  const splitPills = () => {
    setPills((prev) => {
      const newPills = [];
      prev.forEach((pill) => {
        pill = ensureBorderRadius(pill);
        if (!intersectsLines(pill, mousePos.x, mousePos.y)) {
          newPills.push(pill);
          return;
        }
        const intersectsVertical = mousePos.x >= pill.x && mousePos.x <= pill.x + pill.width;
        const intersectsHorizontal = mousePos.y >= pill.y && mousePos.y <= pill.y + pill.height;
        if (intersectsVertical && intersectsHorizontal) {
          const leftWidth = mousePos.x - pill.x;
          const rightWidth = pill.width - leftWidth;
          const topHeight = mousePos.y - pill.y;
          const bottomHeight = pill.height - topHeight;
          const pieces = [
            { x: pill.x, y: pill.y, width: leftWidth, height: topHeight, borderRadius: { tl: pill.borderRadius?.tl ?? 20, tr: 0, bl: 0, br: 0 } },
            { x: mousePos.x, y: pill.y, width: rightWidth, height: topHeight, borderRadius: { tl: 0, tr: pill.borderRadius?.tr ?? 20, bl: 0, br: 0 } },
            { x: pill.x, y: mousePos.y, width: leftWidth, height: bottomHeight, borderRadius: { tl: 0, tr: 0, bl: pill.borderRadius?.bl ?? 20, br: 0 } },
            { x: mousePos.x, y: mousePos.y, width: rightWidth, height: bottomHeight, borderRadius: { tl: 0, tr: 0, bl: 0, br: pill.borderRadius?.br ?? 20 } },
          ];
          pieces.forEach((piece) => {
            if (piece.width >= 20 && piece.height >= 20) {
              newPills.push({
                ...piece,
                id: nextId.current++,
                color: pill.color,
              });
            } else {
              const moveX = piece.width < 20 ? (piece.x < mousePos.x ? -10 : 10) : 0;
              const moveY = piece.height < 20 ? (piece.y < mousePos.y ? -10 : 10) : 0;
              newPills.push({
                ...piece,
                x: piece.x + moveX,
                y: piece.y + moveY,
                width: Math.max(20, piece.width),
                height: Math.max(20, piece.height),
                id: nextId.current++,
                color: pill.color,
              });
            }
          });
        } else if (intersectsVertical) {
          const leftWidth = mousePos.x - pill.x;
          const rightWidth = pill.width - leftWidth;
          if (leftWidth >= 20 && rightWidth >= 20) {
            newPills.push({
              ...pill,
              width: leftWidth,
              id: nextId.current++,
              borderRadius: {
                tl: pill.borderRadius?.tl ?? 20,
                tr: 0,
                bl: pill.borderRadius?.bl ?? 20,
                br: 0,
              },
            });
            newPills.push({
              ...pill,
              x: mousePos.x,
              width: rightWidth,
              id: nextId.current++,
              borderRadius: {
                tl: 0,
                tr: pill.borderRadius?.tr ?? 20,
                bl: 0,
                br: pill.borderRadius?.br ?? 20,
              },
            });
          } else {
            const moveX = leftWidth < 20 ? -10 : 10;
            newPills.push({
              ...pill,
              x: pill.x + moveX,
              id: nextId.current++,
            });
          }
        } else if (intersectsHorizontal) {
          const topHeight = mousePos.y - pill.y;
          const bottomHeight = pill.height - topHeight;

          if (topHeight >= 20 && bottomHeight >= 20) {
            newPills.push({
              ...pill,
              height: topHeight,
              id: nextId.current++,
              borderRadius: {
                tl: pill.borderRadius?.tl ?? 20,
                tr: pill.borderRadius?.tr ?? 20,
                bl: 0,
                br: 0,
              },
            });
            newPills.push({
              ...pill,
              y: mousePos.y,
              height: bottomHeight,
              id: nextId.current++,
              borderRadius: {
                tl: 0,
                tr: 0,
                bl: pill.borderRadius?.bl ?? 20,
                br: pill.borderRadius?.br ?? 20,
              },
            });
          } else {
            const moveY = topHeight < 20 ? -10 : 10;
            newPills.push({
              ...pill,
              y: pill.y + moveY,
              id: nextId.current++,
            });
          }
        }
      });
      return newPills;
    });
  };
  const handleClick = () => {
    if (isDrawing || dragInfo || justFinishedDrawing || hasDragged || hasDrawn) {
      return;
    }
    splitPills();
  };
  return (
    <div className="w-full h-screen bg-gray-100 relative overflow-hidden ">
      <div ref={containerRef} className="w-full h-full cursor-crosshair relative" onMouseMove={handleMouseMove} onMouseDown={handleMouseDown} onMouseUp={handleMouseUp} onClick={handleClick}>
        <div
          className="absolute bg-red-500 opacity-50 pointer-events-none z-20"
          style={{
            left: mousePos.x,
            top: 0,
            width: "2px",
            height: "100%",
          }}
        />
        <div
          className="absolute bg-red-500 opacity-50 pointer-events-none z-20"
          style={{
            left: 0,
            top: mousePos.y,
            width: "100%",
            height: "2px",
          }}
        />

        {pills.map((pill) => (
          <div
            key={pill.id}
            className={`absolute ${pill.color} border-2 border-gray-600 cursor-move`}
            style={{
              left: pill.x,
              top: pill.y,
              width: pill.width,
              height: pill.height,
              borderRadius: getBorderRadius(pill),
            }}
          />
        ))}

        {currentDraw && (
          <div
            className={`absolute ${currentDraw.color} border-2 border-gray-600 opacity-70`}
            style={{
              left: currentDraw.x,
              top: currentDraw.y,
              width: currentDraw.width,
              height: currentDraw.height,
              borderRadius: getBorderRadius(currentDraw),
            }}
          />
        )}
      </div>
    </div>
  );
};

export default PillSplitter;
