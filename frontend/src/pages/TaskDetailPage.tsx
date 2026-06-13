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
import { useToast } from '../components/ui/Toast';
import { useConfirm } from '../components/ui/Confirm';

export function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const taskId = Number(id);
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { success, error: showError } = useToast();
  const { confirm } = useConfirm();

  const [task, setTask] = useState<any>(null);
  const [responses, setResponses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState(false);

  const [responseText, setResponseText] = useState('');
  const [responseLoading, setResponseLoading] = useState(false);
  // Track if current user already responded
  const [myResponseId, setMyResponseId] = useState<number | null>(null);
  const [myResponseStatus, setMyResponseStatus] = useState<string | null>(null);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [existingReview, setExistingReview] = useState<any>(null);

  // Reopen task modal
  const [reopenRating, setReopenRating] = useState(0);
  const [reopenReviewText, setReopenReviewText] = useState('');
  const [showReopenModal, setShowReopenModal] = useState(false);

  const loadTask = async () => {
    try {
      const r = await tasksApi.getById(taskId);
      setTask(r.data);
    } catch {
      setLoadError('Задача не найдена');
    }
  };

  const loadResponses = async (currentTask: any) => {
    if (!currentTask || currentTask.customer_student_id !== user?.id) return;
    try {
      const r = await responsesApi.getForTask(taskId);
      setResponses(r.data);
      // Also check if current user has responded (from the other side)
    } catch {}
  };

  // Check my own response status (as executor candidate)
  const loadMyResponseStatus = async (currentTask: any) => {
    if (!currentTask || currentTask.customer_student_id === user?.id) return;
    // We check via executor tasks API isn't available directly,
    // so we get task responses if we can, or rely on task.executor info
    // For pending check, call getForTask won't work (403 for non-customer)
    // Instead track via the task's executor_student_id
    if (currentTask.executor_student_id === user?.id) {
      setMyResponseStatus('accepted');
    }
  };

  useEffect(() => {
    setLoading(true);
    loadTask().finally(() => setLoading(false));
  }, [taskId]);

  useEffect(() => {
    if (task) {
      loadResponses(task);
      loadMyResponseStatus(task);
    }
  }, [task]);

  const isCustomer = task?.customer_student_id === user?.id;
  const isExecutor = task?.executor_student_id === user?.id;
  const isParticipant = isCustomer || isExecutor;

  const handleStatusChange = async (status: string, extra?: any) => {
    try {
      await tasksApi.changeStatus(taskId, { status, ...extra });
      await loadTask();
      success('Статус задачи обновлён');
    } catch (e: any) {
      showError(e.response?.data?.message || 'Ошибка смены статуса');
    }
  };

  const handleChooseExecutor = async (executorId: number, name: string) => {
    const ok = await confirm({
      title: 'Выбрать исполнителя',
      message: `Назначить исполнителем ${name}? Остальные отклики будут закрыты.`,
      confirmLabel: 'Выбрать',
      confirmClass: 'btn-primary flex-1',
    });
    if (!ok) return;
    try {
      await tasksApi.chooseExecutor(taskId, executorId);
      await loadTask();
      await loadResponses(task);
      success('Исполнитель назначен');
    } catch (e: any) {
      showError(e.response?.data?.message || 'Ошибка');
    }
  };

  const handleRespond = async (e: React.FormEvent) => {
    e.preventDefault();
    setResponseLoading(true);
    try {
      const r = await responsesApi.create(taskId, responseText);
      setResponseText('');
      setMyResponseId(r.data.id);
      setMyResponseStatus('pending');
      success('Отклик отправлен! Ожидайте решения заказчика.');
    } catch (e: any) {
      showError(e.response?.data?.message || 'Ошибка отправки отклика');
    } finally {
      setResponseLoading(false);
    }
  };

  const handleWithdraw = async (responseId: number) => {
    const ok = await confirm({ message: 'Отозвать отклик на эту задачу?' });
    if (!ok) return;
    try {
      await responsesApi.withdraw(responseId);
      setMyResponseId(null);
      setMyResponseStatus(null);
      success('Отклик отозван');
    } catch (e: any) {
      showError(e.response?.data?.message || 'Ошибка');
    }
  };

  const handleWithdrawFromList = async (responseId: number) => {
    // Called from response list item (customer view)
    await loadResponses(task);
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: 'Удалить задачу',
      message: 'Задача будет удалена безвозвратно. Продолжить?',
    });
    if (!ok) return;
    try {
      await tasksApi.delete(taskId);
      success('Задача удалена');
      navigate('/my/created');
    } catch (e: any) {
      showError(e.response?.data?.message || 'Ошибка удаления');
    }
  };

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewLoading(true);
    try {
      await tasksApi.leaveReview(taskId, { rating: reviewRating, review_text: reviewText });
      success('Отзыв сохранён!');
      setExistingReview({ rating: reviewRating, review_text: reviewText });
    } catch (e: any) {
      showError(e.response?.data?.message || 'Ошибка сохранения отзыва');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleEditSubmit = async (data: any) => {
    try {
      await tasksApi.update(taskId, data);
      await loadTask();
      setEditing(false);
      success('Задача сохранена');
    } catch (e: any) {
      showError(e.response?.data?.message || 'Ошибка сохранения');
    }
  };

  if (loading) return <div className="text-center py-16 text-gray-500">Загрузка...</div>;
  if (loadError) return <div className="text-center py-16 text-red-500">{loadError}</div>;
  if (!task) return null;

  const canRespond = !isCustomer && task.status === 'published' && !myResponseStatus && myResponseId === null;
  const hasRespondedPending = myResponseStatus === 'pending' && myResponseId !== null;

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
                <div className="flex gap-2 flex-shrink-0 flex-wrap">
                  {task.status === 'draft' && (
                    <>
                      <button onClick={() => setEditing(true)} className="btn-secondary text-sm">Редактировать</button>
                      <button
                        onClick={() => tasksApi.publish(taskId).then(() => { loadTask(); success('Задача опубликована'); })}
                        className="btn-primary text-sm"
                      >
                        Опубликовать
                      </button>
                      <button onClick={handleDelete} className="btn-danger text-sm">Удалить</button>
                    </>
                  )}
                  {task.status === 'in_progress' && (
                    <button onClick={() => setShowReopenModal(true)} className="btn-secondary text-sm">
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

          {/* ── Non-customer: respond / my response status ── */}
          {!isCustomer && (
            <>
              {/* Already accepted as executor — show info */}
              {myResponseStatus === 'accepted' && (
                <div className="card mb-6 bg-green-50 border-green-200">
                  <p className="text-green-700 font-medium text-sm">✓ Вы выбраны исполнителем этой задачи</p>
                </div>
              )}

              {/* Pending response — show status + withdraw */}
              {hasRespondedPending && (
                <div className="card mb-6 bg-blue-50 border-blue-200">
                  <div className="flex items-center justify-between">
                    <p className="text-blue-700 text-sm font-medium">Вы уже откликнулись — ожидаете ответа заказчика</p>
                    <button
                      onClick={() => handleWithdraw(myResponseId!)}
                      className="btn-secondary text-sm py-1"
                    >
                      Отозвать отклик
                    </button>
                  </div>
                </div>
              )}

              {/* Respond form */}
              {canRespond && (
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
            </>
          )}

          {/* ── Customer: responses list ── */}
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
                            onClick={() => handleChooseExecutor(resp.student_id, `${resp.first_name} ${resp.last_name}`)}
                            className="btn-primary text-sm flex-shrink-0"
                          >
                            Выбрать
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-gray-700 mt-3">{resp.comment_text}</p>
                      {resp.skills?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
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

          {/* ── Review form (customer, completed, no review yet) ── */}
          {isCustomer && task.status === 'completed' && !existingReview && (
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

          {existingReview && (
            <div className="card mb-6 bg-green-50 border-green-200">
              <p className="text-green-700 font-medium text-sm mb-1">✓ Отзыв оставлен</p>
              <StarRating value={existingReview.rating} readonly />
              {existingReview.review_text && (
                <p className="text-sm text-gray-700 mt-1">{existingReview.review_text}</p>
              )}
            </div>
          )}

          {/* Comments */}
          <div className="card">
            <CommentsSection taskId={taskId} isParticipant={isParticipant} />
          </div>
        </>
      )}

      {/* Reopen / change executor modal */}
      {showReopenModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="font-semibold text-lg mb-4">Сменить исполнителя</h3>
            <p className="text-sm text-gray-600 mb-4">
              Задача вернётся в статус «Опубликована». Можно оставить оценку текущему исполнителю.
            </p>
            <div className="mb-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Оценка (необязательно)</label>
              <StarRating value={reopenRating} onChange={setReopenRating} />
            </div>
            <textarea
              className="input resize-none mb-4"
              rows={2}
              value={reopenReviewText}
              onChange={(e) => setReopenReviewText(e.target.value)}
              placeholder="Комментарий к оценке..."
            />
            <div className="flex gap-3">
              <button
                className="btn-primary flex-1"
                onClick={async () => {
                  await handleStatusChange('published', {
                    rating: reopenRating || undefined,
                    review_text: reopenReviewText || undefined,
                  });
                  setShowReopenModal(false);
                  setReopenRating(0);
                  setReopenReviewText('');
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
