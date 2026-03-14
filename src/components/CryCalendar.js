'use client';

export default function CryCalendar({ calendarData }) {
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

  function getColor(count) {
    if (count === 0) return 'bg-slate-100 dark:bg-slate-700';
    if (count === 1) return 'bg-indigo-200 dark:bg-indigo-400';
    if (count === 2) return 'bg-indigo-400 dark:bg-indigo-500';
    return 'bg-indigo-600 dark:bg-indigo-300';
  }

  const dayLabels = ['', 'M', '', 'W', '', 'F', ''];

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-700">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Cry Calendar</h3>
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
                className={`w-3 h-3 rounded-sm ${getColor(day.count)}`}
                title={`${day.date}: ${day.count} ${day.count === 1 ? 'cry' : 'cries'}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1 mt-2 justify-end">
        <span className="text-[10px] text-slate-400 dark:text-slate-500">Less</span>
        <div className="w-3 h-3 rounded-sm bg-slate-100 dark:bg-slate-700" />
        <div className="w-3 h-3 rounded-sm bg-indigo-200 dark:bg-indigo-400" />
        <div className="w-3 h-3 rounded-sm bg-indigo-400 dark:bg-indigo-500" />
        <div className="w-3 h-3 rounded-sm bg-indigo-600 dark:bg-indigo-300" />
        <span className="text-[10px] text-slate-400 dark:text-slate-500">More</span>
      </div>
    </div>
  );
}
