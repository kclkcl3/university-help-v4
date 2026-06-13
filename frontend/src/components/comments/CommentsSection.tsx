import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { ru } from 'date-fns/locale';
import { commentsApi } from '../../api';
import { useAuthStore } from '../../store/auth.store';
import { useToast } from '../ui/Toast';
import { useConfirm } from '../ui/Confirm';

interface Comment {
  id: number;
  comment_text: string;
  created_at: string;
  deleted: boolean;
  is_pinned: boolean;
  parent_comment_id?: number;
  author_id: number;
  author_first_name: string;
  author_last_name: string;
  replies?: Comment[];
}

function CommentItem({
  comment, taskId, currentUserId, isParticipant, onReply, onRefresh,
}: {
  comment: Comment;
  taskId: number;
  currentUserId: number;
  isParticipant: boolean;
  onReply?: (parentId: number, name: string) => void;
  onRefresh: () => void;
}) {
  const { success, error } = useToast();
  const { confirm } = useConfirm();

  const handleDelete = async () => {
    const ok = await confirm({ message: 'Удалить комментарий?' });
    if (!ok) return;
    try {
      await commentsApi.delete(comment.id);
      success('Комментарий удалён');
      onRefresh();
    } catch (e: any) {
      error(e.response?.data?.message || 'Ошибка удаления');
    }
  };

  const handlePin = async () => {
    try {
      await commentsApi.pin(comment.id, !comment.is_pinned);
      onRefresh();
    } catch (e: any) {
      error(e.response?.data?.message || 'Ошибка');
    }
  };

  return (
    <div className={`${comment.is_pinned ? 'border-l-2 border-blue-400 pl-3' : ''}`}>
      <div className="flex items-start gap-3">
        <Link to={`/students/${comment.author_id}`}>
          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-bold flex-shrink-0">
            {comment.author_first_name[0]}{comment.author_last_name[0]}
          </div>
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Link to={`/students/${comment.author_id}`} className="text-sm font-medium text-gray-900 hover:underline">
              {comment.author_first_name} {comment.author_last_name}
            </Link>
            <span className="text-xs text-gray-400">
              {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true, locale: ru })}
            </span>
            {comment.is_pinned && <span className="text-xs text-blue-600 font-medium">📌 Закреплён</span>}
          </div>
          <p className={`text-sm mt-1 ${comment.deleted ? 'text-gray-400 italic' : 'text-gray-700'}`}>
            {comment.comment_text}
          </p>
          {!comment.deleted && (
            <div className="flex items-center gap-3 mt-1">
              {onReply && (
                <button
                  onClick={() => onReply(comment.id, `${comment.author_first_name} ${comment.author_last_name}`)}
                  className="text-xs text-blue-600 hover:underline"
                >
                  Ответить
                </button>
              )}
              {isParticipant && (
                <button onClick={handlePin} className="text-xs text-gray-500 hover:text-gray-700">
                  {comment.is_pinned ? 'Открепить' : 'Закрепить'}
                </button>
              )}
              {comment.author_id === currentUserId && (
                <button onClick={handleDelete} className="text-xs text-red-500 hover:underline">
                  Удалить
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {comment.replies && comment.replies.length > 0 && (
        <div className="ml-11 mt-3 space-y-3">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              taskId={taskId}
              currentUserId={currentUserId}
              isParticipant={isParticipant}
              onRefresh={onRefresh}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function CommentsSection({ taskId, isParticipant }: { taskId: number; isParticipant: boolean }) {
  const { user } = useAuthStore();
  const { error } = useToast();
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: number; name: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      const r = await commentsApi.getForTask(taskId);
      setComments(r.data);
    } catch {}
  };

  useEffect(() => { load(); }, [taskId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    try {
      await commentsApi.create(taskId, {
        comment_text: text,
        parent_comment_id: replyTo?.id,
      });
      setText('');
      setReplyTo(null);
      await load();
    } catch (e: any) {
      error(e.response?.data?.message || 'Ошибка отправки комментария');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h3 className="font-semibold text-gray-900 mb-4">Комментарии ({comments.length})</h3>
      <div className="space-y-4 mb-6">
        {comments.length === 0 && (
          <p className="text-sm text-gray-500 text-center py-4">Комментариев пока нет</p>
        )}
        {comments.map((c) => (
          <CommentItem
            key={c.id}
            comment={c}
            taskId={taskId}
            currentUserId={user!.id}
            isParticipant={isParticipant}
            onReply={(id, name) => setReplyTo({ id, name })}
            onRefresh={load}
          />
        ))}
      </div>
      <form onSubmit={handleSubmit} className="space-y-2">
        {replyTo && (
          <div className="flex items-center gap-2 text-sm text-gray-600 bg-blue-50 px-3 py-1.5 rounded">
            <span>Ответ для {replyTo.name}</span>
            <button type="button" onClick={() => setReplyTo(null)} className="ml-auto text-gray-400 hover:text-gray-600">×</button>
          </div>
        )}
        <div className="flex gap-2">
          <textarea
            className="input resize-none flex-1"
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Написать комментарий..."
          />
          <button type="submit" className="btn-primary self-end" disabled={loading || !text.trim()}>
            Отправить
          </button>
        </div>
      </form>
    </div>
  );
}
