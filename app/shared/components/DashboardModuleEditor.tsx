'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { GripVertical, Eye, EyeOff, RotateCcw, Pencil } from 'lucide-react';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Button, Checkbox } from '@/shared/ui';
import {
  useDashboardModules,
  DASHBOARD_MODULES,
  type DashboardModuleId,
  type DashboardModuleConfig,
} from '@/lib/hooks/useDashboardModules';
import { cn } from '@/lib/utils/cn';

interface SortableModuleItemProps {
  module: DashboardModuleConfig;
  onToggleVisibility: (id: DashboardModuleId) => void;
}

function SortableModuleItem({ module, onToggleVisibility }: SortableModuleItemProps) {
  const moduleInfo = DASHBOARD_MODULES[module.id];
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: module.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center gap-2 px-2 py-2 rounded-lg transition-colors',
        'hover:bg-base-200/50',
        isDragging && 'z-50 shadow-lg bg-base-100 ring-2 ring-primary/30'
      )}
    >
      {/* Drag handle */}
      <button
        type="button"
        {...attributes}
        {...listeners}
        className={cn(
          'flex items-center justify-center p-1 touch-none cursor-grab active:cursor-grabbing',
          'text-base-content/40 hover:text-base-content/70 transition-colors rounded',
          'hover:bg-base-300'
        )}
        aria-label={`Drag to reorder ${moduleInfo.name}`}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {/* Visibility toggle */}
      <Checkbox
        checked={module.visible}
        onChange={() => onToggleVisibility(module.id)}
        aria-label={`Toggle ${moduleInfo.name} visibility`}
        className="checkbox-sm"
      />

      {/* Module info */}
      <div className="flex-1 min-w-0">
        <p className={cn(
          'text-sm font-medium leading-tight',
          !module.visible && 'text-base-content/50'
        )}>
          {moduleInfo.name}
        </p>
      </div>

      {/* Visibility indicator */}
      <div className={cn(
        'shrink-0',
        module.visible ? 'text-success/70' : 'text-base-content/30'
      )}>
        {module.visible ? (
          <Eye className="h-3.5 w-3.5" />
        ) : (
          <EyeOff className="h-3.5 w-3.5" />
        )}
      </div>
    </div>
  );
}

export function DashboardModuleEditor() {
  const { preferences, updateModules, resetToDefaults } = useDashboardModules();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Configure sensors for both mouse/touch with activation constraints
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 150,
        tolerance: 5,
      },
    })
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Auto-save: toggle visibility and persist immediately
  const handleToggleVisibility = useCallback((moduleId: DashboardModuleId) => {
    const updated = preferences.modules.map(m => {
      if (m.id === moduleId) {
        return { ...m, visible: !m.visible };
      }
      // Mirror groupDibsCarousel visibility to activityCarousel
      if (moduleId === 'groupDibsCarousel' && m.id === 'activityCarousel') {
        const groupDibsModule = preferences.modules.find(mod => mod.id === 'groupDibsCarousel');
        return { ...m, visible: groupDibsModule ? !groupDibsModule.visible : m.visible };
      }
      return m;
    });
    updateModules(updated);
  }, [preferences.modules, updateModules]);

  // Auto-save: reorder and persist immediately
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = preferences.modules.findIndex(m => m.id === active.id);
      const newIndex = preferences.modules.findIndex(m => m.id === over.id);

      if (oldIndex === -1 || newIndex === -1) return;

      const updated = [...preferences.modules];
      const [moved] = updated.splice(oldIndex, 1);
      updated.splice(newIndex, 0, moved);
      updateModules(updated);
    }
  }, [preferences.modules, updateModules]);

  const handleReset = () => {
    resetToDefaults();
  };

  return (
    <div ref={dropdownRef} className="relative">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="shrink-0"
        aria-label="Customize dashboard"
        aria-expanded={isOpen}
      >
        <Pencil className="h-4 w-4" />
      </Button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 z-50 w-72 bg-base-100 rounded-xl border border-base-300 shadow-xl">
          {/* Header */}
          <div className="px-4 py-3 border-b border-base-300">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Customize Dashboard</h3>
              <button
                onClick={handleReset}
                className="text-xs text-base-content/60 hover:text-base-content flex items-center gap-1"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
            <p className="text-xs text-base-content/50 mt-1">
              Drag to reorder, toggle visibility
            </p>
          </div>

          {/* Module list with drag and drop */}
          <div className="p-2">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={preferences.modules.map(m => m.id)}
                strategy={verticalListSortingStrategy}
              >
                {preferences.modules.map((module) => {
                  // Hide activityCarousel from UI since it's a fallback for groupDibsCarousel
                  if (module.id === 'activityCarousel') return null;

                  return (
                    <SortableModuleItem
                      key={module.id}
                      module={module}
                      onToggleVisibility={handleToggleVisibility}
                    />
                  );
                })}
              </SortableContext>
            </DndContext>
          </div>
        </div>
      )}
    </div>
  );
}
