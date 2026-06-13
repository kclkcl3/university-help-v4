import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { tasksApi } from '../api';
import { TaskCard } from '../components/tasks/TaskCard';
import { STATUS_LABELS } from '../components/ui/StatusBadge';

const ALL_STATUSES = ['draft', 'published', 'executor_chosen', 'in_progress', 'on_review', 'completed'];

export function MyCreatedTasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStatuses, setActiveStatuses] = useState<string[]>(ALL_STATUSES);

  useEffect(() => {
    setLoading(true);
    tasksApi.getMyCreated({ statuses: ALL_STATUSES.join(',') })
      .then((r) => setTasks(r.data))
      .finally(() => setLoading(false));
  }, []);

  const toggleStatus = (s: string) => {
    setActiveStatuses((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
    );
  };

  const filtered = tasks.filter((t) => activeStatuses.includes(t.status));

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Мои задачи</h1>
        <Link to="/tasks/new" className="btn-primary">+ Создать задачу</Link>
      </div>

      {/* Status bubbles */}
      <div className="flex flex-wrap gap-2 mb-6">
        {ALL_STATUSES.map((s) => {
          const info = STATUS_LABELS[s];
          const count = tasks.filter((t) => t.status === s).length;
          const active = activeStatuses.includes(s);
          return (
            <button
              key={s}
              onClick={() => toggleStatus(s)}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition-all ${
                active ? `${info.className} border-current` : 'bg-white text-gray-400 border-gray-200 opacity-50'
              }`}
            >
              {info.label} {count > 0 && <span className="ml-1 font-bold">{count}</span>}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Загрузка...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-2">Задач с выбранными статусами нет</p>
          <Link to="/tasks/new" className="text-blue-600 hover:underline text-sm">Создать первую задачу</Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => <TaskCard key={t.id} task={t} />)}
        </div>
      )}
    </div>
  );
}
