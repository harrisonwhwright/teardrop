'use client';

import { useState } from 'react';

export default function CryCalendar({ calendarData, onDateClick }) {
  const [selectedDate, setSelectedDate] = useState(null);

  // Generate last 12 weeks of days
  const weeks = [];
  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - 83); // ~12 weeks

  let currentWeek = [];
  const cursor = new Date(startDate);
  // Align to Sunday
  cursor.setDate(cursor.getDate() - cursor.getDay());

  while (cursor <= today) {
    const dateStr = cursor.toISOString().split('T')[0];
    const count = calendarData[dateStr] || 0;
    currentWeek.push({ date: dateStr, count });

    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  function getColor(count, isSelected) {
    if (isSelected) return 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-800';
    if (count === 0) return 'bg-slate-100 dark:bg-slate-700';
    if (count === 1) return 'bg-indigo-200 dark:bg-indigo-400';
    if (count === 2) return 'bg-indigo-400 dark:bg-indigo-500';
    return 'bg-indigo-600 dark:bg-indigo-300';
  }

  function getBgColor(count) {
    if (count === 0) return 'bg-slate-100 dark:bg-slate-700';
    if (count === 1) return 'bg-indigo-200 dark:bg-indigo-800';
    if (count === 2) return 'bg-indigo-400 dark:bg-indigo-600';
    return 'bg-indigo-600 dark:bg-indigo-400';
  }

  const handleClick = (day) => {
    if (day.count === 0) return;
    const newDate = selectedDate === day.date ? null : day.date;
    setSelectedDate(newDate);
    onDateClick?.(newDate);
  };

  const dayLabels = ['', 'M', '', 'W', '', 'F', ''];

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-700">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Cry Calendar</h3>
        {selectedDate && (
          <button
            onClick={() => { setSelectedDate(null); onDateClick?.(null); }}
            className="text-xs text-indigo-500 hover:text-indigo-700 transition-colors"
          >
            Clear filter
          </button>
        )}
      </div>
      {selectedDate && (
        <p className="text-xs text-indigo-600 dark:text-indigo-400 mb-2 font-medium">
          {calendarData[selectedDate] || 0} {(calendarData[selectedDate] || 0) === 1 ? 'cry' : 'cries'} on {new Date(selectedDate + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
        </p>
      )}
      <div className="flex gap-1">
        <div className="flex flex-col gap-1 mr-1">
          {dayLabels.map((label, i) => (
            <div key={i} className="w-3 h-3 text-[8px] text-slate-400 dark:text-slate-500 flex items-center">
              {label}
            </div>
          ))}
        </div>
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((day) => (
              <div
                key={day.date}
                onClick={() => handleClick(day)}
                className={`w-3 h-3 rounded-sm ${getBgColor(day.count)} ${selectedDate === day.date ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-800' : ''} ${day.count > 0 ? 'cursor-pointer hover:ring-1 hover:ring-indigo-400' : ''} transition-all`}
                title={`${day.date}: ${day.count} ${day.count === 1 ? 'cry' : 'cries'}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1 mt-2 justify-end">
        <span className="text-[10px] text-slate-400 dark:text-slate-500">Less</span>
        <div className="w-3 h-3 rounded-sm bg-slate-100 dark:bg-slate-700" />
        <div className="w-3 h-3 rounded-sm bg-indigo-200 dark:bg-indigo-800" />
        <div className="w-3 h-3 rounded-sm bg-indigo-400 dark:bg-indigo-600" />
        <div className="w-3 h-3 rounded-sm bg-indigo-600 dark:bg-indigo-400" />
        <span className="text-[10px] text-slate-400 dark:text-slate-500">More</span>
      </div>
    </div>
  );
}
