import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { studentsApi, catalogApi } from '../api';
import { useAuthStore } from '../store/auth.store';
import { StarRating } from '../components/ui/StarRating';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SkillSelector } from '../components/ui/SkillSelector';
import { useToast } from '../components/ui/Toast';
import { useConfirm } from '../components/ui/Confirm';

export function ProfilePage() {
  const { id } = useParams<{ id?: string }>();
  const { user } = useAuthStore();
  const profileId = id ? Number(id) : null;
  const isOwnProfile = !profileId || profileId === user?.id;
  const { success, error: showError } = useToast();
  const { confirm } = useConfirm();

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [allSkills, setAllSkills] = useState<any[]>([]);
  const [showSkillModal, setShowSkillModal] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState<number[]>([]);
  const [tab, setTab] = useState<'reviews' | 'created' | 'completed'>('reviews');

  const load = async () => {
    try {
      const r = isOwnProfile
        ? await studentsApi.getMe()
        : await studentsApi.getProfile(profileId!);
      setProfile(r.data);
    } catch {}
  };

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
    if (isOwnProfile) {
      catalogApi.getSkills().then((r) => setAllSkills(r.data));
    }
  }, [id]);

  const handleAddSkills = async () => {
    for (const sid of selectedSkills) {
      try {
        await studentsApi.addSkill({ skill_id: sid });
      } catch {}
    }
    setShowSkillModal(false);
    setSelectedSkills([]);
    await load();
    success('Навыки добавлены');
  };

  const handleAddCustomSkill = async (name: string) => {
    try {
      await studentsApi.addSkill({ name });
      await load();
      await catalogApi.getSkills().then((r) => setAllSkills(r.data));
      success(`Навык «${name}» добавлен`);
    } catch (e: any) {
      showError(e.response?.data?.message || 'Ошибка');
    }
  };

  const handleRemoveSkill = async (skillId: number, skillName: string) => {
    const ok = await confirm({ message: `Удалить навык «${skillName}» из профиля?` });
    if (!ok) return;
    await studentsApi.removeSkill(skillId);
    await load();
    success('Навык удалён');
  };

  if (loading) return <div className="text-center py-16 text-gray-500">Загрузка...</div>;
  if (!profile) return <div className="text-center py-16 text-red-500">Профиль не найден</div>;

  const ratingValue = parseFloat(profile.rating) || 0;

  // Filter: for other profiles, hide draft tasks
  const visibleCreatedTasks = isOwnProfile
    ? (profile.createdTasks ?? [])
    : (profile.createdTasks ?? []).filter((t: any) => t.status !== 'draft');

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Profile card */}
      <div className="card mb-6">
        <div className="flex items-start gap-6">
          <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
            {profile.first_name[0]}{profile.last_name[0]}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">
              {profile.last_name} {profile.first_name} {profile.middle_name}
            </h1>
            <p className="text-gray-500 text-sm mt-0.5">{profile.email}</p>
            <p className="text-gray-400 text-xs mt-1">
              В системе с {format(new Date(profile.registration_date), 'd MMMM yyyy', { locale: ru })}
            </p>
            <div className="flex items-center gap-3 mt-3">
              <StarRating value={Math.round(ratingValue)} readonly />
              <span className="font-semibold text-gray-900">{ratingValue.toFixed(2)}</span>
              <span className="text-sm text-gray-500">({profile.reviews?.length ?? 0} отзывов)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Skills */}
      <div className="card mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-900">Навыки</h2>
          {isOwnProfile && (
            <button onClick={() => setShowSkillModal(true)} className="btn-secondary text-sm py-1">
              + Добавить
            </button>
          )}
        </div>
        {profile.skills?.length === 0 ? (
          <p className="text-sm text-gray-500">Навыки не указаны</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {profile.skills?.map((s: any) => (
              <div key={s.id} className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm font-medium">
                {s.name}
                {isOwnProfile && (
                  <button
                    onClick={() => handleRemoveSkill(s.id, s.name)}
                    className="text-blue-400 hover:text-blue-700 ml-1 leading-none"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1 w-fit">
        {(['reviews', 'created', 'completed'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === t ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t === 'reviews' ? 'Отзывы' : t === 'created' ? 'Созданные задачи' : 'Выполненные задачи'}
          </button>
        ))}
      </div>

      {tab === 'reviews' && (
        <div className="space-y-4">
          {!profile.reviews?.length ? (
            <div className="card text-center text-gray-500 py-8">Отзывов пока нет</div>
          ) : profile.reviews.map((r: any) => (
            <div key={r.id} className="card">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <Link to={`/students/${r.reviewer_id}`} className="font-medium text-gray-900 hover:underline">
                    {r.reviewer_first_name} {r.reviewer_last_name}
                  </Link>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {format(new Date(r.created_at), 'd MMM yyyy', { locale: ru })}
                  </p>
                </div>
                <StarRating value={r.rating} readonly />
              </div>
              {r.review_text && <p className="text-sm text-gray-700">{r.review_text}</p>}
              <Link to={`/tasks/${r.task_id}`} className="text-xs text-blue-600 hover:underline mt-2 block">
                Задача: {r.task_title}
              </Link>
            </div>
          ))}
        </div>
      )}

      {tab === 'created' && (
        <div className="space-y-3">
          {!visibleCreatedTasks.length ? (
            <div className="card text-center text-gray-500 py-8">
              {isOwnProfile ? 'Созданных задач нет' : 'Нет опубликованных задач'}
            </div>
          ) : visibleCreatedTasks.map((t: any) => (
            <Link to={`/tasks/${t.id}`} key={t.id} className="card flex items-center justify-between hover:shadow-md transition-shadow block">
              <div>
                <p className="font-medium text-gray-900">{t.title}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {format(new Date(t.created_at), 'd MMM yyyy', { locale: ru })}
                </p>
              </div>
              <StatusBadge status={t.status} />
            </Link>
          ))}
        </div>
      )}

      {tab === 'completed' && (
        <div className="space-y-3">
          {!profile.completedAsExecutor?.length ? (
            <div className="card text-center text-gray-500 py-8">Выполненных задач нет</div>
          ) : profile.completedAsExecutor.map((t: any) => (
            <Link to={`/tasks/${t.id}`} key={t.id} className="card flex items-center justify-between hover:shadow-md transition-shadow block">
              <div>
                <p className="font-medium text-gray-900">{t.title}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {format(new Date(t.created_at), 'd MMM yyyy', { locale: ru })}
                </p>
              </div>
              <StatusBadge status={t.status} />
            </Link>
          ))}
        </div>
      )}

      {/* Add skills modal */}
      {showSkillModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full">
            <h3 className="font-semibold text-lg mb-4">Добавить навыки</h3>
            <SkillSelector
              allSkills={allSkills.filter((s) => !profile.skills?.some((ps: any) => ps.id === s.id))}
              selected={selectedSkills}
              onChange={setSelectedSkills}
              onAddCustom={handleAddCustomSkill}
            />
            <div className="flex gap-3 mt-4">
              <button onClick={handleAddSkills} className="btn-primary flex-1" disabled={selectedSkills.length === 0}>
                Добавить выбранные
              </button>
              <button onClick={() => setShowSkillModal(false)} className="btn-secondary flex-1">Закрыть</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
