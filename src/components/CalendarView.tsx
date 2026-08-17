import React, { useState } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Clock, 
  Image as ImageIcon, 
  Video, 
  AlertTriangle, 
  CheckCircle2,
  Calendar as CalendarIcon
} from 'lucide-react';
import { Post, ActiveTab } from '../types';

interface CalendarViewProps {
  posts: Post[];
  setActiveTab: (tab: ActiveTab) => void;
  onSelectPost: (post: Post) => void;
  onNewPostWithDate: (dateString: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  posts,
  setActiveTab,
  onSelectPost,
  onNewPostWithDate,
}) => {
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date(2026, 10, 1)); // Default to Nov 2026 like screenshot
  const [viewMode, setViewMode] = useState<'mes' | 'semana'>('mes');

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth();

  const prevMonth = () => {
    setCurrentMonthDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonthDate(new Date(year, month + 1, 1));
  };

  // Generate calendar days
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const calendarCells = [];

  // Previous month trailing days
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    const prevMonthIdx = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    const dateStr = `${prevYear}-${String(prevMonthIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    calendarCells.push({
      dayNumber: d,
      dateString: dateStr,
      isCurrentMonth: false,
    });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    calendarCells.push({
      dayNumber: d,
      dateString: dateStr,
      isCurrentMonth: true,
    });
  }

  // Next month leading days to complete grid (multiples of 7)
  const remaining = 35 - calendarCells.length;
  for (let d = 1; d <= (remaining > 0 ? remaining : 42 - calendarCells.length); d++) {
    const nextMonthIdx = month === 11 ? 0 : month + 1;
    const nextYear = month === 11 ? year + 1 : year;
    const dateStr = `${nextYear}-${String(nextMonthIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    calendarCells.push({
      dayNumber: d,
      dateString: dateStr,
      isCurrentMonth: false,
    });
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Calendar Header matching Image 11 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <button
              onClick={prevMonth}
              className="p-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="text-xl font-bold text-slate-900 min-w-[170px] text-center">
              {monthNames[month]} {year}
            </h2>
            <button
              onClick={nextMonth}
              className="p-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('mes')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                viewMode === 'mes' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Mês
            </button>
            <button
              onClick={() => setViewMode('semana')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                viewMode === 'semana' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Semana
            </button>
          </div>
        </div>

        {/* Legend matching Image 11 */}
        <div className="flex items-center gap-4 text-xs font-medium text-slate-600 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
            <span>Agendado</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>Publicado</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span>Erro</span>
          </div>
        </div>
      </div>

      {/* Calendar Grid matching Image 11 */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Days of week */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80 text-center py-2.5 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          <span>Dom</span>
          <span>Seg</span>
          <span>Ter</span>
          <span>Qua</span>
          <span>Qui</span>
          <span>Sex</span>
          <span>Sáb</span>
        </div>

        {/* Day Cells */}
        <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-100">
          {calendarCells.map((cell, idx) => {
            const cellPosts = posts.filter(p => p.scheduledDate === cell.dateString);
            const isToday = cell.dateString === new Date().toISOString().split('T')[0];

            return (
              <div
                key={idx}
                className={`min-h-[110px] sm:min-h-[125px] p-2 flex flex-col justify-between transition-colors relative group ${
                  cell.isCurrentMonth ? 'bg-white' : 'bg-slate-50/50 text-slate-400'
                } ${isToday ? 'ring-2 ring-indigo-500 ring-inset' : ''}`}
              >
                {/* Day Header */}
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center ${
                    isToday 
                      ? 'bg-indigo-600 text-white shadow-xs' 
                      : cell.isCurrentMonth ? 'text-slate-800' : 'text-slate-400'
                  }`}>
                    {cell.dayNumber}
                  </span>

                  {/* Quick Add Button */}
                  <button
                    onClick={() => onNewPostWithDate(cell.dateString)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-all"
                    title={`Agendar post em ${cell.dateString}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Posts in this day */}
                <div className="space-y-1 mt-1 flex-1">
                  {cellPosts.map((post) => {
                    const hasMedia = post.media && post.media.length > 0;
                    const firstMedia = hasMedia ? post.media[0] : null;

                    return (
                      <div
                        key={post.id}
                        onClick={() => onSelectPost(post)}
                        className={`p-1 rounded-md text-[10px] font-semibold flex items-center gap-1.5 cursor-pointer hover:shadow-xs transition-all border ${
                          post.status === 'agendado'
                            ? 'bg-indigo-50/90 text-indigo-800 border-indigo-200/80 hover:bg-indigo-100'
                            : post.status === 'publicado'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            : post.status === 'erro'
                            ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {firstMedia && (
                          <img
                            src={firstMedia.url}
                            alt="thumb"
                            className="w-4 h-4 rounded object-cover shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        )}
                        <span className="truncate flex-1">
                          {post.scheduledTime} • {post.title || post.caption}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
