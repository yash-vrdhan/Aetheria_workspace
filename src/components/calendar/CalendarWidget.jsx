import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { 
  ChevronLeft, ChevronRight, Plus, Trash2, Calendar as CalIcon, 
  Clock, Check, Circle 
} from 'lucide-react';

const TAG_COLORS = [
  { id: 'deepwork', name: 'Deep Work', color: '#10b981' },
  { id: 'meeting', name: 'Meeting', color: '#818cf8' },
  { id: 'urgent', name: 'Priority Task', color: '#f59e0b' },
  { id: 'personal', name: 'Personal Care', color: '#ec4899' }
];

const toDateStr = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const INITIAL_EVENTS = [
  { id: '1', title: 'Deep Work: Project Architecture & Core Logic', date: toDateStr(new Date()), time: '10:00 AM', tag: 'deepwork', completed: false },
  { id: '2', title: 'Forest Meditation & Screen Break', date: toDateStr(new Date()), time: '02:30 PM', tag: 'personal', completed: true },
  { id: '3', title: 'Design Review & Ambience Polish', date: toDateStr(new Date(Date.now() + 86400000)), time: '04:00 PM', tag: 'meeting', completed: false }
];

export default function CalendarWidget({ accentColor = '#34d399' }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(() => toDateStr(new Date()));
  const [events, setEvents] = useLocalStorage('aetheria_calendar_events', INITIAL_EVENTS);
  const [showAddForm, setShowAddForm] = useState(false);
  
  // New event form state
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('11:00 AM');
  const [newTag, setNewTag] = useState('deepwork');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newEvent = {
      id: Date.now().toString(),
      title: newTitle.trim(),
      date: selectedDate,
      time: newTime,
      tag: newTag,
      completed: false
    };

    setEvents(prev => [...prev, newEvent]);
    setNewTitle('');
    setShowAddForm(false);
  };

  const toggleEventComplete = (id) => {
    setEvents(prev => prev.map(ev => ev.id === id ? { ...ev, completed: !ev.completed } : ev));
  };

  const deleteEvent = (id) => {
    setEvents(prev => prev.filter(ev => ev.id !== id));
  };

  // Filter events for selected date
  const selectedDateEvents = events.filter(ev => ev.date === selectedDate);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Calendar Header Month Navigator */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CalIcon size={16} style={{ color: accentColor }} />
          <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
            {monthNames[month]} {year}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button onClick={handlePrevMonth} aria-label="Previous month" className="btn-icon" style={{ width: '28px', height: '28px' }}>
            <ChevronLeft size={14} />
          </button>
          <button onClick={handleNextMonth} aria-label="Next month" className="btn-icon" style={{ width: '28px', height: '28px' }}>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Days of Week Header */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', textAlign: 'center' }}>
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d, i) => (
          <div key={i} style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
            {d}
          </div>
        ))}
      </div>

      {/* Monthly Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
        {Array.from({ length: firstDayIndex }).map((_, i) => (
          <div key={`empty-${i}`} style={{ height: '32px' }} />
        ))}

        {Array.from({ length: daysInMonth }).map((_, i) => {
          const dayNum = i + 1;
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
          const isSelected = selectedDate === dateStr;
          const hasEvents = events.some(ev => ev.date === dateStr);
          const isToday = toDateStr(new Date()) === dateStr;

          return (
            <button
              key={dayNum}
              onClick={() => setSelectedDate(dateStr)}
              aria-pressed={isSelected}
              aria-label={`${monthNames[month]} ${dayNum}, ${year}`}
              style={{
                height: '32px',
                borderRadius: 'var(--radius-sm)',
                background: isToday && !isSelected ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.02)',
                border: isToday && !isSelected ? `1px solid ${accentColor}` : '1px solid transparent',
                color: isSelected ? '#030712' : isToday ? accentColor : 'var(--text-primary)',
                fontWeight: isSelected || isToday ? 700 : 400,
                fontSize: '12px',
                cursor: 'pointer',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'var(--transition-fast)'
              }}
            >
              {isSelected && (
                <motion.span
                  layoutId="cal-selected-day"
                  transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                  style={{ position: 'absolute', inset: 0, borderRadius: 'var(--radius-sm)', background: accentColor }}
                />
              )}
              <span style={{ position: 'relative' }}>{dayNum}</span>
              {hasEvents && !isSelected && (
                <div 
                  style={{
                    position: 'absolute',
                    bottom: '3px',
                    width: '4px',
                    height: '4px',
                    borderRadius: '50%',
                    background: accentColor
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Date Agenda / Tasks Header */}
      <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Schedule for {selectedDate}
          </div>
          <button 
            onClick={() => setShowAddForm(!showAddForm)}
            aria-expanded={showAddForm}
            className="btn-secondary"
            style={{ padding: '4px 10px', fontSize: '11px' }}
          >
            <Plus size={12} /> Add Task
          </button>
        </div>

        {/* Add Event Form Modal / Inline */}
        <AnimatePresence initial={false}>
        {showAddForm && (
          <motion.div
            key="add-form"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 38 }}
            style={{ overflow: 'hidden' }}
          >
          <form 
            onSubmit={handleAddEvent}
            style={{
              padding: '10px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--glass-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              marginBottom: '10px'
            }}
          >
            <input 
              type="text" 
              placeholder="Task / Event description..." 
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              className="input-glass"
              style={{ fontSize: '12px', padding: '6px 10px' }}
              autoFocus
            />

            <div style={{ display: 'flex', gap: '6px' }}>
              <input 
                type="text" 
                placeholder="Time (e.g. 10:00 AM)" 
                value={newTime}
                onChange={e => setNewTime(e.target.value)}
                className="input-glass"
                style={{ fontSize: '11px', padding: '6px 10px', flex: 1 }}
              />

              <select 
                value={newTag} 
                onChange={e => setNewTag(e.target.value)}
                className="input-glass"
                style={{ fontSize: '11px', padding: '6px 8px', flex: 1, background: '#0f172a' }}
              >
                {TAG_COLORS.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', marginTop: '2px' }}>
              <button 
                type="button" 
                onClick={() => setShowAddForm(false)} 
                className="btn-secondary"
                style={{ padding: '4px 8px', fontSize: '11px' }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn-primary"
                style={{ padding: '4px 12px', fontSize: '11px' }}
              >
                Save
              </button>
            </div>
          </form>
          </motion.div>
        )}
        </AnimatePresence>

        {/* Event List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '180px', overflowY: 'auto' }}>
          <AnimatePresence initial={false} mode="popLayout">
          {selectedDateEvents.length === 0 ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ textAlign: 'center', padding: '16px 0', color: 'var(--text-muted)', fontSize: '12px' }}>
              No tasks scheduled for this day. Click "+ Add Task" to plan.
            </motion.div>
          ) : (
            selectedDateEvents.map(ev => {
              const tagInfo = TAG_COLORS.find(t => t.id === ev.tag) || TAG_COLORS[0];
              return (
                <motion.div
                  key={ev.id}
                  layout="position"
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: ev.completed ? 0.6 : 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.12 } }}
                  transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(255, 255, 255, 0.04)',
                    borderLeft: `3px solid ${tagInfo.color}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                    <button 
                      onClick={() => toggleEventComplete(ev.id)}
                      aria-label={ev.completed ? 'Mark as not done' : 'Mark as done'}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', color: ev.completed ? '#10b981' : 'var(--text-muted)' }}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={ev.completed ? 'done' : 'todo'}
                          initial={{ scale: 0.4, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.4, opacity: 0 }}
                          transition={{ duration: 0.12 }}
                          style={{ display: 'flex' }}
                        >
                          {ev.completed ? <Check size={14} /> : <Circle size={14} />}
                        </motion.span>
                      </AnimatePresence>
                    </button>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div 
                        style={{ 
                          fontSize: '12px', 
                          fontWeight: 500, 
                          color: 'var(--text-primary)',
                          textDecoration: ev.completed ? 'line-through' : 'none',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {ev.title}
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={10} /> {ev.time} • <span style={{ color: tagInfo.color }}>{tagInfo.name}</span>
                      </div>
                    </div>
                  </div>

                  <button 
                    onClick={() => deleteEvent(ev.id)}
                    aria-label="Delete event"
                    className="btn-icon"
                    style={{ width: '22px', height: '22px', border: 'none' }}
                  >
                    <Trash2 size={12} />
                  </button>
                </motion.div>
              );
            })
          )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
