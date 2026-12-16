import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type {
  DataSource,
  InterfaceStyle,
  PlannedEvent,
  ScheduleOverrides,
  ThemePreference,
} from '@/domain/types';

type AppStore = {
  targets: Record<string, number>;
  homeworkDone: Record<string, boolean>;
  checklistDone: Record<string, string[]>;
  plannedHomework: Record<string, PlannedEvent>;
  scheduleOverrides: ScheduleOverrides;
  knownStatuses: Record<string, string>;
  themePreference: ThemePreference;
  interfaceStyle: InterfaceStyle;
  includeWeekend: boolean;
  studyStart: string;
  studyEnd: string;
  testReminders: Record<string, string>;
  dataSource: DataSource;
  /** Tijdelijke fout bij live-data; wordt niet bewaard tussen sessies. */
  liveError: string | null;
  /** Open/dicht van de zijbalk; nooit bewaard. */
  drawerOpen: boolean;

  setTarget: (subjectId: string, target: number) => void;
  toggleHomework: (homeworkId: string) => void;
  toggleTopic: (testId: string, topicId: string) => void;
  setPlannedHomework: (homeworkId: string, planned: PlannedEvent) => void;
  removePlannedHomework: (homeworkId: string) => void;
  cancelLesson: (lessonId: string) => void;
  changeRoom: (lessonId: string, room: string) => void;
  setKnownStatuses: (statuses: Record<string, string>) => void;
  resetDemo: () => void;
  setThemePreference: (preference: ThemePreference) => void;
  setInterfaceStyle: (style: InterfaceStyle) => void;
  setIncludeWeekend: (include: boolean) => void;
  setStudyWindow: (start: string, end: string) => void;
  setTestReminder: (testId: string, notificationId: string) => void;
  removeTestReminder: (testId: string) => void;
  setDataSource: (source: DataSource) => void;
  setLiveError: (message: string | null) => void;
  setDrawerOpen: (open: boolean) => void;
};

const initialScheduleOverrides: ScheduleOverrides = {
  cancelledLessonIds: [],
  changedRooms: {},
};

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      targets: {},
      homeworkDone: {},
      checklistDone: {},
      plannedHomework: {},
      scheduleOverrides: initialScheduleOverrides,
      knownStatuses: {},
      themePreference: 'system',
      interfaceStyle: 'modern',
      includeWeekend: false,
      studyStart: '15:30',
      studyEnd: '20:00',
      testReminders: {},
      dataSource: 'demo',
      liveError: null,
      drawerOpen: false,

      setTarget: (subjectId, target) =>
        set((state) => ({
          targets: { ...state.targets, [subjectId]: target },
        })),

      toggleHomework: (homeworkId) =>
        set((state) => {
          const next = { ...state.homeworkDone };
          if (next[homeworkId]) {
            delete next[homeworkId];
          } else {
            next[homeworkId] = true;
          }
          return { homeworkDone: next };
        }),

      toggleTopic: (testId, topicId) =>
        set((state) => {
          const current = state.checklistDone[testId] ?? [];
          const next = current.includes(topicId)
            ? current.filter((id) => id !== topicId)
            : [...current, topicId];
          return {
            checklistDone: { ...state.checklistDone, [testId]: next },
          };
        }),

      setPlannedHomework: (homeworkId, planned) =>
        set((state) => ({
          plannedHomework: { ...state.plannedHomework, [homeworkId]: planned },
        })),

      removePlannedHomework: (homeworkId) =>
        set((state) => {
          const next = { ...state.plannedHomework };
          delete next[homeworkId];
          return { plannedHomework: next };
        }),

      cancelLesson: (lessonId) =>
        set((state) => {
          const changedRooms = { ...state.scheduleOverrides.changedRooms };
          delete changedRooms[lessonId];
          return {
            scheduleOverrides: {
              cancelledLessonIds: Array.from(
                new Set([...state.scheduleOverrides.cancelledLessonIds, lessonId]),
              ),
              changedRooms,
            },
          };
        }),

      changeRoom: (lessonId, room) =>
        set((state) => ({
          scheduleOverrides: {
            ...state.scheduleOverrides,
            changedRooms: {
              ...state.scheduleOverrides.changedRooms,
              [lessonId]: room,
            },
          },
        })),

      setKnownStatuses: (statuses) => set({ knownStatuses: statuses }),

      resetDemo: () =>
        set({
          targets: {},
          homeworkDone: {},
          checklistDone: {},
          plannedHomework: {},
          scheduleOverrides: initialScheduleOverrides,
          knownStatuses: {},
          testReminders: {},
        }),

      setThemePreference: (themePreference) => set({ themePreference }),
      setInterfaceStyle: (interfaceStyle) =>
        set({ interfaceStyle, drawerOpen: false }),
      setIncludeWeekend: (includeWeekend) => set({ includeWeekend }),
      setStudyWindow: (studyStart, studyEnd) => set({ studyStart, studyEnd }),
      setTestReminder: (testId, notificationId) =>
        set((state) => ({
          testReminders: { ...state.testReminders, [testId]: notificationId },
        })),
      removeTestReminder: (testId) =>
        set((state) => {
          const next = { ...state.testReminders };
          delete next[testId];
          return { testReminders: next };
        }),
      setDataSource: (dataSource) => set({ dataSource }),
      setLiveError: (liveError) => set({ liveError }),
      setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
    }),
    {
      name: 'roosterkompas-app-store',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      partialize: (state) => ({
        targets: state.targets,
        homeworkDone: state.homeworkDone,
        checklistDone: state.checklistDone,
        plannedHomework: state.plannedHomework,
        scheduleOverrides: state.scheduleOverrides,
        knownStatuses: state.knownStatuses,
        themePreference: state.themePreference,
        interfaceStyle: state.interfaceStyle,
        includeWeekend: state.includeWeekend,
        studyStart: state.studyStart,
        studyEnd: state.studyEnd,
        testReminders: state.testReminders,
        dataSource: state.dataSource,
      }),
    },
  ),
);
