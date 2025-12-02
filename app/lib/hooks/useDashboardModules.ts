'use client';

import { useState, useEffect, useCallback } from 'react';

// Define all available dashboard modules
export const DASHBOARD_MODULES = {
  recentPages: {
    id: 'recentPages',
    name: 'Recent Pages',
    description: 'Recently visited and pinned pages',
  },
  quickLinks: {
    id: 'quickLinks',
    name: 'Unpublished Drafts',
    description: 'Items saved as drafts that need publishing',
  },
  groupDibsCarousel: {
    id: 'groupDibsCarousel',
    name: 'Activity Feed',
    description: 'Group dib opportunities and activity from your groups',
  },
  activityCarousel: {
    id: 'activityCarousel',
    name: 'Activity Feed (Fallback)',
    description: 'See what your groups have been up to',
  },
  dibsChecklist: {
    id: 'dibsChecklist',
    name: 'My Dibs',
    description: 'Track items you\'ve dibbed',
  },
} as const;

export type DashboardModuleId = keyof typeof DASHBOARD_MODULES;

// Default order and visibility
export const DEFAULT_MODULE_ORDER: DashboardModuleId[] = [
  'recentPages',
  'quickLinks',
  'activityCarousel',
  'groupDibsCarousel',
  'dibsChecklist',
];

export interface DashboardModuleConfig {
  id: DashboardModuleId;
  visible: boolean;
}

export interface DashboardModulesPreference {
  modules: DashboardModuleConfig[];
  version: number; // For handling new modules added in future updates
}

export const DASHBOARD_MODULES_STORAGE_KEY = 'dashboard-modules';
export const CURRENT_MODULES_VERSION = 4; // v4: force recentPages to top (non-reorderable)

/**
 * Get the default configuration with all modules visible in default order
 */
export function getDefaultModulesConfig(): DashboardModulesPreference {
  return {
    modules: DEFAULT_MODULE_ORDER.map(id => ({ id, visible: true })),
    version: CURRENT_MODULES_VERSION,
  };
}

/**
 * Migrate preferences to handle new modules added in future updates
 * New modules are added at the end and enabled by default
 * recentPages is always forced to the top (non-reorderable)
 */
function migratePreferences(prefs: DashboardModulesPreference): DashboardModulesPreference {
  const existingIds = new Set(prefs.modules.map(m => m.id));
  const newModules: DashboardModuleConfig[] = [];

  // Check for any modules that exist in DASHBOARD_MODULES but not in user's prefs
  for (const moduleId of DEFAULT_MODULE_ORDER) {
    if (!existingIds.has(moduleId)) {
      // New module - add it at the end, enabled by default
      newModules.push({ id: moduleId, visible: true });
    }
  }

  // Also filter out any modules that no longer exist
  const validModules = prefs.modules.filter(m => m.id in DASHBOARD_MODULES);
  const allModules = [...validModules, ...newModules];

  // Force recentPages to be first (v4 migration)
  const recentPagesModule = allModules.find(m => m.id === 'recentPages');
  const otherModules = allModules.filter(m => m.id !== 'recentPages');
  const orderedModules = recentPagesModule
    ? [recentPagesModule, ...otherModules]
    : allModules;

  return {
    modules: orderedModules,
    version: CURRENT_MODULES_VERSION,
  };
}

/**
 * Hook to manage dashboard module preferences in localStorage.
 * Provides functions to reorder, toggle visibility, and reset modules.
 */
export function useDashboardModules() {
  const [preferences, setPreferences] = useState<DashboardModulesPreference>(getDefaultModulesConfig);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount and listen for changes
  useEffect(() => {
    const loadPreferences = () => {
      try {
        const stored = localStorage.getItem(DASHBOARD_MODULES_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as DashboardModulesPreference;
          // Migrate to handle new modules
          const migrated = migratePreferences(parsed);
          setPreferences(migrated);

          // Save migrated version if it changed
          if (migrated.version !== parsed.version || migrated.modules.length !== parsed.modules.length) {
            localStorage.setItem(DASHBOARD_MODULES_STORAGE_KEY, JSON.stringify(migrated));
          }
        }
      } catch {
        // Ignore parse errors, use defaults
      }
      setIsLoaded(true);
    };

    loadPreferences();

    // Listen for updates from other components
    const handleUpdate = () => {
      loadPreferences();
    };

    window.addEventListener('dashboard-modules-updated', handleUpdate);
    return () => {
      window.removeEventListener('dashboard-modules-updated', handleUpdate);
    };
  }, []);

  // Save to localStorage whenever preferences change (after initial load)
  const savePreferences = useCallback((newPrefs: DashboardModulesPreference) => {
    setPreferences(newPrefs);
    try {
      localStorage.setItem(DASHBOARD_MODULES_STORAGE_KEY, JSON.stringify(newPrefs));
      // Defer event dispatch to avoid updating other components during render
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('dashboard-modules-updated'));
      }, 0);
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Toggle module visibility
  const toggleModule = useCallback((moduleId: DashboardModuleId) => {
    setPreferences(prev => {
      const updated = {
        ...prev,
        modules: prev.modules.map(m =>
          m.id === moduleId ? { ...m, visible: !m.visible } : m
        ),
      };
      savePreferences(updated);
      return updated;
    });
  }, [savePreferences]);

  // Set module visibility directly
  const setModuleVisible = useCallback((moduleId: DashboardModuleId, visible: boolean) => {
    setPreferences(prev => {
      const updated = {
        ...prev,
        modules: prev.modules.map(m =>
          m.id === moduleId ? { ...m, visible } : m
        ),
      };
      savePreferences(updated);
      return updated;
    });
  }, [savePreferences]);

  // Reorder modules
  const reorderModules = useCallback((newOrder: DashboardModuleId[]) => {
    setPreferences(prev => {
      // Create a map of existing visibility settings
      const visibilityMap = new Map(prev.modules.map(m => [m.id, m.visible]));

      const updated = {
        ...prev,
        modules: newOrder.map(id => ({
          id,
          visible: visibilityMap.get(id) ?? true,
        })),
      };
      savePreferences(updated);
      return updated;
    });
  }, [savePreferences]);

  // Move a module up or down
  const moveModule = useCallback((moduleId: DashboardModuleId, direction: 'up' | 'down') => {
    setPreferences(prev => {
      const currentIndex = prev.modules.findIndex(m => m.id === moduleId);
      if (currentIndex === -1) return prev;

      const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
      if (newIndex < 0 || newIndex >= prev.modules.length) return prev;

      const newModules = [...prev.modules];
      [newModules[currentIndex], newModules[newIndex]] = [newModules[newIndex], newModules[currentIndex]];

      const updated = { ...prev, modules: newModules };
      savePreferences(updated);
      return updated;
    });
  }, [savePreferences]);

  // Reset to defaults
  const resetToDefaults = useCallback(() => {
    const defaults = getDefaultModulesConfig();
    savePreferences(defaults);
  }, [savePreferences]);

  // Update all modules at once (for the editor)
  const updateModules = useCallback((modules: DashboardModuleConfig[]) => {
    setPreferences(prev => {
      const updated = { ...prev, modules };
      try {
        localStorage.setItem(DASHBOARD_MODULES_STORAGE_KEY, JSON.stringify(updated));
        // Defer event dispatch to avoid updating other components during render
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('dashboard-modules-updated'));
        }, 0);
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, []);

  // Get visible modules in order
  const visibleModules = preferences.modules.filter(m => m.visible);

  // Check if a module is visible
  const isModuleVisible = useCallback((moduleId: DashboardModuleId) => {
    return preferences.modules.find(m => m.id === moduleId)?.visible ?? true;
  }, [preferences]);

  return {
    preferences,
    visibleModules,
    isLoaded,
    toggleModule,
    setModuleVisible,
    reorderModules,
    moveModule,
    resetToDefaults,
    updateModules,
    isModuleVisible,
    allModules: DASHBOARD_MODULES,
  };
}
