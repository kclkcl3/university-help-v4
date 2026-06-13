import React from 'react';

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  draft:           { label: 'Черновик',          className: 'bg-gray-100 text-gray-600' },
  published:       { label: 'Опубликована',       className: 'bg-blue-100 text-blue-700' },
  executor_chosen: { label: 'Исполнитель выбран', className: 'bg-purple-100 text-purple-700' },
  in_progress:     { label: 'В работе',           className: 'bg-yellow-100 text-yellow-700' },
  on_review:       { label: 'На проверке',        className: 'bg-orange-100 text-orange-700' },
  completed:       { label: 'Выполнена',          className: 'bg-green-100 text-green-700' },
  // response statuses
  pending:         { label: 'Ожидает',            className: 'bg-blue-100 text-blue-700' },
  accepted:        { label: 'Принят',             className: 'bg-green-100 text-green-700' },
  rejected:        { label: 'Отклонён',           className: 'bg-red-100 text-red-700' },
  withdrawn:       { label: 'Отозван',            className: 'bg-gray-100 text-gray-600' },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS_MAP[status] ?? { label: status, className: 'bg-gray-100 text-gray-600' };
  return <span className={`badge ${s.className}`}>{s.label}</span>;
}

export const STATUS_LABELS = STATUS_MAP;
