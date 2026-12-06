import React, { useState } from 'react';
import { AnimatePresence, LayoutGroup, Reorder } from 'motion/react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { Plus, Trash2, ArrowRight, ArrowLeft } from 'lucide-react';

const INITIAL_KANBAN = [
  { id: 'k1', text: 'Structure virtual 3D forest environment', status: 'done', tag: '3D World' },
  { id: 'k2', text: 'Configure ambient lo-fi sound engine', status: 'in-progress', tag: 'Audio' },
  { id: 'k3', text: 'Daily 2-hour deep focus milestone', status: 'todo', tag: 'Productivity' },
  { id: 'k4', text: 'Draft product roadmap notes in Notion', status: 'todo', tag: 'Planning' }
];

export default function TaskBoard() {
  const [tasks, setTasks] = useLocalStorage('aetheria_kanban_tasks', INITIAL_KANBAN);
  const [newText, setNewText] = useState('');
  const [newTag, setNewTag] = useState('Task');

  const addTask = (e) => {
    e.preventDefault();
    if (!newText.trim()) return;
    const newTask = {
      id: `task-${Date.now()}`,
      text: newText.trim(),
      status: 'todo',
      tag: newTag
    };
    setTasks([...tasks, newTask]);
    setNewText('');
  };

  const moveTask = (id, direction) => {
    setTasks(tasks.map(t => {
      if (t.id !== id) return t;
      if (direction === 'next') {
        const nextStatus = t.status === 'todo' ? 'in-progress' : 'done';
        return { ...t, status: nextStatus };
      } else {
        const prevStatus = t.status === 'done' ? 'in-progress' : 'todo';
        return { ...t, status: prevStatus };
      }
    }));
  };

  // Reorder within one column while leaving every other column's tasks (and slots) untouched.
  const reorderColumn = (status, newOrder) => {
    const queue = [...newOrder];
    setTasks(tasks.map(t => (t.status === status ? queue.shift() : t)));
  };

  const deleteTask = (id) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const columns = [
    { id: 'todo', name: 'To Do', color: '#94a3b8' },
    { id: 'in-progress', name: 'In Progress', color: '#f59e0b' },
    { id: 'done', name: 'Done', color: '#10b981' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '14px' }}>
      {/* Quick Add Bar */}
      <form onSubmit={addTask} style={{ display: 'flex', gap: '8px' }}>
        <input 
          type="text"
          placeholder="New action item..."
          value={newText}
          onChange={e => setNewText(e.target.value)}
          className="input-glass"
          style={{ fontSize: '12px', padding: '8px 12px', flex: 2 }}
        />
        <input 
          type="text"
          placeholder="Tag (e.g. Code, Focus)"
          value={newTag}
          onChange={e => setNewTag(e.target.value)}
          className="input-glass"
          style={{ fontSize: '12px', padding: '8px 10px', flex: 1 }}
        />
        <button type="submit" className="btn-primary" aria-label="Add task" style={{ padding: '8px 14px', fontSize: '12px' }}>
          <Plus size={14} />
        </button>
      </form>

      {/* 3 Columns Grid */}
      <LayoutGroup>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', flex: 1, minHeight: '280px' }}>
        {columns.map(col => {
          const colTasks = tasks.filter(t => t.status === col.id);
          return (
            <div 
              key={col.id}
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-md)',
                padding: '10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              {/* Column Title */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: '1px solid var(--glass-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: col.color }} />
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>{col.name}</span>
                </div>
                <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                  {colTasks.length}
                </span>
              </div>

              {/* Task Items */}
              <Reorder.Group
                axis="y"
                values={colTasks}
                onReorder={(order) => reorderColumn(col.id, order)}
                style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', listStyle: 'none', margin: 0, padding: 0 }}
              >
                <AnimatePresence initial={false}>
                {colTasks.map(task => (
                  <Reorder.Item
                    as="div"
                    key={task.id}
                    value={task}
                    layout="position"
                    layoutId={task.id}
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.12 } }}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    whileDrag={{ scale: 1.03, boxShadow: '0 12px 28px rgba(0,0,0,0.45)', cursor: 'grabbing', zIndex: 5 }}
                    style={{ cursor: 'grab',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid var(--glass-border)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '8px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ fontSize: '12px', color: 'var(--text-primary)', wordBreak: 'break-word' }}>
                      {task.text}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '2px' }}>
                      <span 
                        style={{ 
                          fontSize: '9px', 
                          fontWeight: 600, 
                          color: col.color, 
                          background: `${col.color}22`,
                          padding: '2px 6px',
                          borderRadius: '4px'
                        }}
                      >
                        {task.tag}
                      </span>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                        {col.id !== 'todo' && (
                          <button 
                            onClick={() => moveTask(task.id, 'prev')}
                            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex' }}
                            title="Move back"
                            aria-label="Move back"
                          >
                            <ArrowLeft size={12} />
                          </button>
                        )}
                        {col.id !== 'done' && (
                          <button 
                            onClick={() => moveTask(task.id, 'next')}
                            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex' }}
                            title="Move forward"
                            aria-label="Move forward"
                          >
                            <ArrowRight size={12} />
                          </button>
                        )}
                        <button 
                          onClick={() => deleteTask(task.id)}
                          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', marginLeft: '4px' }}
                          title="Delete task"
                          aria-label="Delete task"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </Reorder.Item>
                ))}
                </AnimatePresence>
              </Reorder.Group>
            </div>
          );
        })}
      </div>
      </LayoutGroup>
    </div>
  );
}
