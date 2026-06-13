import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tasksApi } from '../api';
import { TaskForm } from '../components/tasks/TaskForm';

export function CreateTaskPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (data: any) => {
    setLoading(true);
    setError('');
    try {
      const r = await tasksApi.create(data);
      navigate(`/tasks/${r.data.id}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Ошибка создания задачи');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Новая задача</h1>
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}
      <div className="card">
        <TaskForm onSubmit={handleSubmit} loading={loading} />
      </div>
    </div>
  );
}
