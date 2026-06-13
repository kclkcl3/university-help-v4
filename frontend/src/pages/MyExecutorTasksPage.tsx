import React, { useState, useEffect } from 'react';
import { tasksApi } from '../api';
import { TaskCard } from '../components/tasks/TaskCard';
import { STATUS_LABELS } from '../components/ui/StatusBadge';

const EXECUTOR_STATUSES = ['published', 'in_progress', 'on_review', 'completed'];
const STATUS_NAMES: Record<string, string> = {
  published: 'Отклики',
  in_progress: 'В работе',
  on_review: 'На проверке',
  completed: 'Завершённые',
};

export function MyExecutorTasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStatuses, setActiveStatuses] = useState<string[]>(EXECUTOR_STATUSES);

  useEffect(() => {
    setLoading(true);
    tasksApi.getMyExecutor({ statuses: EXECUTOR_STATUSES.join(',') })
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
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Задачи, где я исполнитель</h1>

      {/* Status bubbles */}
      <div className="flex flex-wrap gap-2 mb-6">
        {EXECUTOR_STATUSES.map((s) => {
          const count = tasks.filter((t) => t.status === s).length;
          const active = activeStatuses.includes(s);
          const info = STATUS_LABELS[s];
          return (
            <button
              key={s}
              onClick={() => toggleStatus(s)}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition-all ${
                active ? `${info.className} border-current` : 'bg-white text-gray-400 border-gray-200 opacity-50'
              }`}
            >
              {STATUS_NAMES[s] ?? info.label} {count > 0 && <span className="ml-1 font-bold">{count}</span>}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Загрузка...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-2">Задач с выбранными статусами нет</p>
          <p className="text-sm text-gray-400">Откликнитесь на задачи в общем списке</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => <TaskCard key={t.id} task={t} />)}
        </div>
      )}
    </div>
  );
}
