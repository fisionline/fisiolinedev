import React from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

interface DragDropSectionOrderProps {
    items: string[];
    onReorder: (newOrder: string[]) => void;
}

const SECTION_LABELS: Record<string, string> = {
    'header': 'Topo da Página (Menu)',
    'hero': 'Slider topo',
    'specialties': 'Especialidades',
    'professionals': 'Profissionais',
    'hours': 'Horários de Atendimento',
    'map': 'Mapa de Localização',
    'contact': 'Fale Conosco',
    'social': 'Redes Sociais e Rodapé',
    'stats': 'Indicadores',
    'video': 'Vídeo Institucional',
};

const SortableItem = ({ id }: { id: string, key?: any }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`
                flex items-center gap-4 p-4 bg-white border rounded-xl shadow-sm 
                ${isDragging ? 'border-indigo-500 shadow-xl opacity-90 scale-105' : 'border-slate-200 hover:border-indigo-300'}
                cursor-grab active:cursor-grabbing transition-colors select-none touch-none
            `}
        >
            <div
                {...attributes}
                {...listeners}
                className="text-slate-300 hover:text-indigo-600 focus:outline-none cursor-grab p-1"
            >
                <GripVertical size={20} />
            </div>

            <div className="flex-1">
                <span className="font-bold text-slate-700">{SECTION_LABELS[id] || id}</span>
            </div>

            <div className="hidden sm:block text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded border border-slate-100 uppercase tracking-wider">
                Arraste
            </div>
        </div>
    );
};

export const DragDropSectionOrder: React.FC<DragDropSectionOrderProps> = ({ items, onReorder }) => {
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = (event: any) => {
        const { active, over } = event;

        if (active.id !== over.id) {
            const oldIndex = items.indexOf(active.id);
            const newIndex = items.indexOf(over.id);
            const newOrder = arrayMove(items, oldIndex, newIndex);
            onReorder(newOrder);
        }
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
            <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
                <div className="mb-6 flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                        <GripVertical size={20} />
                    </div>
                    <div>
                        <h4 className="text-base font-bold text-slate-800">Ordem das Seções</h4>
                        <p className="text-xs text-slate-500">Arraste os itens abaixo para reorganizar sua página.</p>
                    </div>
                </div>

                <SortableContext
                    items={items}
                    strategy={verticalListSortingStrategy}
                >
                    <div className="space-y-3">
                        {items.map((id) => (
                            <SortableItem key={id} id={id} />
                        ))}
                    </div>
                </SortableContext>
            </div>
        </DndContext>
    );
};
