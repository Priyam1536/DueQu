import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  loadReminders,
  saveReminders,
} from "../utils/reminderStorage";

const ReminderContext =
  createContext(null);

export function ReminderProvider({
  children,
}) {
  const [reminders, setReminders] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  /*
   * Load saved reminders once.
   */
  useEffect(() => {
    async function initialize() {
      const stored =
        await loadReminders();

      setReminders(stored);
      setLoading(false);
    }

    initialize();
  }, []);

  /*
   * Persist every change.
   */
  useEffect(() => {
    if (loading) {
      return;
    }

    saveReminders(reminders);
  }, [reminders, loading]);

  /*
   * ADD
   */
  const addReminder = (data) => {
    const reminder = {
      id:
        Date.now().toString() +
        Math.random()
          .toString(36)
          .slice(2),

      createdAt:
        new Date().toISOString(),

      title:
        data.title?.trim() || "Untitled",

      category:
        data.category || "Other",

      amount:
        data.amount?.trim() || "",

      dueDate:
        data.dueDate || null,

      reminderDays:
        Array.isArray(data.reminderDays)
          ? data.reminderDays
          : [],

      notes:
        data.notes?.trim() || "",

      completed: false,
    };

    setReminders((current) => [
      reminder,
      ...current,
    ]);

    return reminder;
  };

  /*
   * UPDATE
   */
  const updateReminder = (
    id,
    updates
  ) => {
    setReminders((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              ...updates,
            }
          : item
      )
    );
  };

  /*
   * TOGGLE COMPLETED
   */
  const toggleReminder = (id) => {
    setReminders((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              completed:
                !item.completed,
            }
          : item
      )
    );
  };

  /*
   * DELETE
   */
  const deleteReminder = (id) => {
    setReminders((current) =>
      current.filter(
        (item) => item.id !== id
      )
    );
  };

  /*
   * CLEAR ALL
   * Useful later from Profile/settings.
   */
  const clearAllReminders = () => {
    setReminders([]);
  };

  const value = useMemo(
    () => ({
      reminders,
      loading,

      addReminder,
      updateReminder,
      toggleReminder,
      deleteReminder,
      clearAllReminders,
    }),
    [
      reminders,
      loading,
    ]
  );

  return (
    <ReminderContext.Provider
      value={value}
    >
      {children}
    </ReminderContext.Provider>
  );
}

export function useReminders() {
  const context =
    useContext(ReminderContext);

  if (!context) {
    throw new Error(
      "useReminders must be used inside ReminderProvider"
    );
  }

  return context;
}