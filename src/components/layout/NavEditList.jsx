import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

// Menu arranging mode: drag items to a new place.
export default function NavEditList({ items, onReorder }) {
  const end = (r) => { if (r.destination && r.destination.index !== r.source.index) onReorder(r.source.index, r.destination.index); };
  return (
    <DragDropContext onDragEnd={end}>
      <Droppable droppableId="nav">
        {(p) => (
          <div ref={p.innerRef} {...p.droppableProps} className="space-y-1">
            {items.map((item, i) => (
              <Draggable key={item.path} draggableId={item.path} index={i}>
                {(d, s) => (
                  <div ref={d.innerRef} {...d.draggableProps} {...d.dragHandleProps}
                    className={cn("flex items-center gap-2 px-3 py-2 rounded-lg text-sm bg-sidebar-accent/40 cursor-grab active:cursor-grabbing select-none", s.isDragging && "bg-sidebar-accent shadow-lg ring-1 ring-primary")}>
                    <GripVertical className="w-4 h-4 shrink-0 opacity-50" />
                    <item.icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1 truncate">{item.label}</span>
                  </div>
                )}
              </Draggable>
            ))}
            {p.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
}