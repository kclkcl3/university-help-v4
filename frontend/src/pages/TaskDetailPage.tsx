import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { tasksApi, responsesApi } from '../api';
import { useAuthStore } from '../store/auth.store';
import { StatusBadge } from '../components/ui/StatusBadge';
import { StarRating } from '../components/ui/StarRating';
import { CommentsSection } from '../components/comments/CommentsSection';
import { TaskForm } from '../components/tasks/TaskForm';

export function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const taskId = Number(id);
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [task, setTask] = useState<any>(null);
  const [responses, setResponses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);

  // Response form
  const [responseText, setResponseText] = useState('');
  const [responseLoading, setResponseLoading] = useState(false);
  const [myResponse, setMyResponse] = useState<any>(null);

  // Review
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);

  // Reopen with rating
  const [reopenRating, setReopenRating] = useState(0);
  const [reopenReviewText, setReopenReviewText] = useState('');
  const [showReopenModal, setShowReopenModal] = useState(false);

  const loadTask = async () => {
    try {
      const r = await tasksApi.getById(taskId);
      setTask(r.data);
    } catch {
      setError('Задача не найдена');
    }
  };

  const loadResponses = async () => {
    if (!task || task.customer_student_id !== user?.id) return;
    try {
      const r = await responsesApi.getForTask(taskId);
      setResponses(r.data);
    } catch {}
  };

  useEffect(() => {
    setLoading(true);
    loadTask().finally(() => setLoading(false));
  }, [taskId]);

  useEffect(() => {
    if (task) {
      loadResponses();
      // Check my response
      if (task.customer_student_id !== user?.id) {
        // we need to check if we responded - get from executor tasks
      }
    }
  }, [task]);

  const isCustomer = task?.customer_student_id === user?.id;
  const isExecutor = task?.executor_student_id === user?.id;
  const isParticipant = isCustomer || isExecutor;

  const handleStatusChange = async (status: string, extra?: any) => {
    try {
      await tasksApi.changeStatus(taskId, { status, ...extra });
      await loadTask();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Ошибка смены статуса');
    }
  };

  const handleChooseExecutor = async (executorId: number) => {
    if (!confirm('Выбрать этого студента исполнителем?')) return;
    try {
      await tasksApi.chooseExecutor(taskId, executorId);
      await loadTask();
      await loadResponses();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Ошибка');
    }
  };

  const handleRespond = async (e: React.FormEvent) => {
    e.preventDefault();
    setResponseLoading(true);
    try {
      await responsesApi.create(taskId, responseText);
      setResponseText('');
      alert('Отклик отправлен!');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Ошибка');
    } finally {
      setResponseLoading(false);
    }
  };

  const handleWithdraw = async (responseId: number) => {
    if (!confirm('Отозвать отклик?')) return;
    try {
      await responsesApi.withdraw(responseId);
      alert('Отклик отозван');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Ошибка');
    }
  };

  const handleDelete = async () => {
    if (!confirm('Удалить задачу?')) return;
    try {
      await tasksApi.delete(taskId);
      navigate('/my/created');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Ошибка удаления');
    }
  };

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewLoading(true);
    try {
      await tasksApi.leaveReview(taskId, { rating: reviewRating, review_text: reviewText });
      alert('Отзыв оставлен!');
      await loadTask();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Ошибка');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleEditSubmit = async (data: any) => {
    try {
      await tasksApi.update(taskId, data);
      await loadTask();
      setEditing(false);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Ошибка сохранения');
    }
  };

  if (loading) return <div className="text-center py-16 text-gray-500">Загрузка...</div>;
  if (error) return <div className="text-center py-16 text-red-500">{error}</div>;
  if (!task) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {editing ? (
        <div className="card mb-6">
          <h2 className="text-lg font-semibold mb-4">Редактировать задачу</h2>
          <TaskForm initial={task} onSubmit={handleEditSubmit} submitLabel="Сохранить" />
          <button onClick={() => setEditing(false)} className="btn-secondary w-full mt-3">Отмена</button>
        </div>
      ) : (
        <>
          {/* Header */}
          <div className="card mb-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{task.title}</h1>
                <div className="flex items-center gap-2 mt-2">
                  <StatusBadge status={task.status} />
                  <span className="text-sm text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{task.category}</span>
                </div>
              </div>
              {isCustomer && (
                <div className="flex gap-2 flex-shrink-0">
                  {task.status === 'draft' && (
                    <>
                      <button onClick={() => setEditing(true)} className="btn-secondary text-sm">Редактировать</button>
                      <button onClick={() => tasksApi.publish(taskId).then(loadTask)} className="btn-primary text-sm">Опубликовать</button>
                      <button onClick={handleDelete} className="btn-danger text-sm">Удалить</button>
                    </>
                  )}
                  {task.status === 'in_progress' && (
                    <button
                      onClick={() => setShowReopenModal(true)}
                      className="btn-secondary text-sm"
                    >
                      Сменить исполнителя
                    </button>
                  )}
                  {task.status === 'on_review' && (
                    <div className="flex gap-2">
                      <button onClick={() => handleStatusChange('completed')} className="btn-primary text-sm">✓ Принять работу</button>
                      <button onClick={() => handleStatusChange('in_progress')} className="btn-secondary text-sm">Вернуть на доработку</button>
                      <button onClick={() => setShowReopenModal(true)} className="btn-danger text-sm">Сменить исполнителя</button>
                    </div>
                  )}
                </div>
              )}
              {isExecutor && task.status === 'in_progress' && (
                <button onClick={() => handleStatusChange('on_review')} className="btn-primary text-sm">
                  Отправить на проверку
                </button>
              )}
            </div>

            <p className="text-gray-700 whitespace-pre-wrap mb-4">{task.description}</p>

            <div className="flex flex-wrap gap-1.5 mb-4">
              {task.skills?.map((s: any) => (
                <span key={s.id} className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full text-sm font-medium">
                  {s.name}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Заказчик</span>
                <Link to={`/students/${task.customer_student_id}`} className="block font-medium text-blue-600 hover:underline mt-0.5">
                  {task.customer_first_name} {task.customer_last_name}
                </Link>
              </div>
              <div>
                <span className="text-gray-500">Дедлайн</span>
                <p className="font-medium mt-0.5">{format(new Date(task.deadline), 'd MMM yyyy, HH:mm', { locale: ru })}</p>
              </div>
              {task.executor && (
                <div>
                  <span className="text-gray-500">Исполнитель</span>
                  <Link to={`/students/${task.executor.id}`} className="block font-medium text-blue-600 hover:underline mt-0.5">
                    {task.executor.first_name} {task.executor.last_name}
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Respond form (for non-customer, published task) */}
          {!isCustomer && task.status === 'published' && (
            <div className="card mb-6">
              <h3 className="font-semibold mb-3">Откликнуться на задачу</h3>
              <form onSubmit={handleRespond} className="space-y-3">
                <textarea
                  className="input resize-none"
                  rows={3}
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  placeholder="Расскажите почему вы подходите для этой задачи..."
                  required
                />
                <button type="submit" className="btn-primary" disabled={responseLoading}>
                  {responseLoading ? 'Отправка...' : 'Откликнуться'}
                </button>
              </form>
            </div>
          )}

          {/* Responses list (customer only) */}
          {isCustomer && task.status === 'published' && (
            <div className="card mb-6">
              <h3 className="font-semibold mb-4">Отклики ({responses.length})</h3>
              {responses.length === 0 ? (
                <p className="text-gray-500 text-sm">Откликов пока нет</p>
              ) : (
                <div className="space-y-4">
                  {responses.map((resp) => (
                    <div key={resp.id} className="border border-gray-100 rounded-lg p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <Link to={`/students/${resp.student_id}`}>
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm">
                              {resp.first_name[0]}{resp.last_name[0]}
                            </div>
                          </Link>
                          <div>
                            <Link to={`/students/${resp.student_id}`} className="font-medium text-gray-900 hover:underline">
                              {resp.first_name} {resp.last_name}
                            </Link>
                            <div className="flex items-center gap-2">
                              <StarRating value={Math.round(resp.rating)} readonly />
                              <span className="text-sm text-gray-500">{resp.rating}</span>
                              <StatusBadge status={resp.status} />
                            </div>
                          </div>
                        </div>
                        {resp.status === 'pending' && (
                          <button
                            onClick={() => handleChooseExecutor(resp.student_id)}
                            className="btn-primary text-sm flex-shrink-0"
                          >
                            Выбрать
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-gray-700 mt-3 ml-13">{resp.comment_text}</p>
                      {resp.skills?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2 ml-13">
                          {resp.skills.map((s: any) => (
                            <span key={s.id} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">{s.name}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Review form */}
          {isCustomer && task.status === 'completed' && (
            <div className="card mb-6">
              <h3 className="font-semibold mb-3">Оставить отзыв исполнителю</h3>
              <form onSubmit={handleReview} className="space-y-3">
                <StarRating value={reviewRating} onChange={setReviewRating} />
                <textarea
                  className="input resize-none"
                  rows={3}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Напишите отзыв..."
                />
                <button type="submit" className="btn-primary" disabled={reviewLoading}>
                  {reviewLoading ? 'Сохранение...' : 'Оставить отзыв'}
                </button>
              </form>
            </div>
          )}

          {/* Comments */}
          <div className="card">
            <CommentsSection taskId={taskId} isParticipant={isParticipant} />
          </div>
        </>
      )}

      {/* Reopen modal */}
      {showReopenModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="font-semibold text-lg mb-4">Сменить исполнителя</h3>
            <p className="text-sm text-gray-600 mb-4">
              Задача вернётся в статус «Опубликована». Вы можете оставить оценку текущему исполнителю.
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Оценка (необязательно)</label>
              <StarRating value={reopenRating} onChange={setReopenRating} />
            </div>
            <div className="mb-4">
              <textarea
                className="input resize-none"
                rows={2}
                value={reopenReviewText}
                onChange={(e) => setReopenReviewText(e.target.value)}
                placeholder="Комментарий к оценке..."
              />
            </div>
            <div className="flex gap-3">
              <button
                className="btn-primary flex-1"
                onClick={async () => {
                  await handleStatusChange('published', { rating: reopenRating || undefined, review_text: reopenReviewText });
                  setShowReopenModal(false);
                }}
              >
                Подтвердить
              </button>
              <button className="btn-secondary flex-1" onClick={() => setShowReopenModal(false)}>Отмена</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
