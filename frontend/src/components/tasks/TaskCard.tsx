import React from 'react';
import { Link } from 'react-router-dom';
import { format, formatDistanceToNow, isPast, isWithinInterval, addHours } from 'date-fns';
import { ru } from 'date-fns/locale';
import { StatusBadge } from '../ui/StatusBadge';

interface Task {
  id: number;
  title: string;
  description: string;
  deadline: string;
  status: string;
  category: string;
  customer_id?: number;
  customer_first_name?: string;
  customer_last_name?: string;
  skills?: { id: number; name: string }[];
  response_count?: number;
}

export function TaskCard({ task }: { task: Task }) {
  const deadline = new Date(task.deadline);
  const isExpired = isPast(deadline);
  const isUrgent = !isExpired && isWithinInterval(new Date(), {
    start: new Date(),
    end: addHours(new Date(), 24),
  }) && deadline <= addHours(new Date(), 24);

  return (
    <Link to={`/tasks/${task.id}`} className="block">
      <div className="card hover:shadow-md transition-shadow cursor-pointer">
        <div className="flex items-start justify-between gap-4 mb-3">
          <h3 className="font-semibold text-gray-900 text-base leading-snug flex-1">{task.title}</h3>
          <StatusBadge status={task.status} />
        </div>

        <p className="text-sm text-gray-500 mb-3 line-clamp-2">{task.description}</p>

        <div className="flex flex-wrap gap-1.5 mb-3">
          {task.skills?.slice(0, 4).map((s) => (
            <span key={s.id} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium">
              {s.name}
            </span>
          ))}
          {(task.skills?.length ?? 0) > 4 && (
            <span className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded text-xs">
              +{task.skills!.length - 4}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-3">
            <span className="bg-gray-100 px-2 py-0.5 rounded">{task.category}</span>
            {task.customer_first_name && (
              <span>{task.customer_first_name} {task.customer_last_name}</span>
            )}
          </div>
          <div className={`flex items-center gap-1 font-medium ${isExpired ? 'text-red-500' : isUrgent ? 'text-orange-500' : 'text-gray-600'}`}>
            {isUrgent && <span>🔥</span>}
            {isExpired ? 'Просрочена' : formatDistanceToNow(deadline, { addSuffix: true, locale: ru })}
          </div>
        </div>

        {task.response_count !== undefined && (
          <div className="mt-2 pt-2 border-t border-gray-100 text-xs text-gray-400">
            Откликов: {task.response_count}
          </div>
        )}
      </div>
    </Link>
  );
}
