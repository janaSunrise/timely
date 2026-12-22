import { useState, type PointerEvent } from "react";

import { clamp, pointInWeek, type Point } from "./geometry";

type Drag = { grip: Point; position: Point };

type CardDragOptions = {
  /** Where the card rests, as fractions of the grid. */
  rest: Point;
  /** The furthest the card's top left corner can go. */
  limit: Point;
  onMove: (position: Point) => void;
};

/** Carries a card freely over the grid it sits in, then lets it settle. */
export function useCardDrag({ rest, limit, onMove }: CardDragOptions) {
  const [drag, setDrag] = useState<Drag | null>(null);

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const pointer = pointInWeek(event);
    setDrag({
      grip: { x: pointer.x - rest.x, y: pointer.y - rest.y },
      position: rest,
    });
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (!drag) return;
    const pointer = pointInWeek(event);
    const position = {
      x: clamp(pointer.x - drag.grip.x, 0, limit.x),
      y: clamp(pointer.y - drag.grip.y, 0, limit.y),
    };
    setDrag({ ...drag, position });
    onMove(position);
  }

  const release = () => setDrag(null);

  return {
    isDragging: drag !== null,
    position: drag?.position ?? rest,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: release,
      onPointerCancel: release,
    },
  };
}
