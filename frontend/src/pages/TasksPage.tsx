import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { tasksApi, catalogApi } from '../api';
import { TaskCard } from '../components/tasks/TaskCard';

export function TasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [allSkills, setAllSkills] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);

  const [filterSkills, setFilterSkills] = useState<number[]>([]);
  const [skillSearch, setSkillSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<number | ''>('');
  const [filterUrgent, setFilterUrgent] = useState(false);
  const [sortDeadline, setSortDeadline] = useState<'asc' | 'desc'>('asc');
  const [skillsExpanded, setSkillsExpanded] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { sortByDeadline: sortDeadline };
      if (filterSkills.length) params.skills = filterSkills.join(',');
      if (filterCategory) params.categoryId = filterCategory;
      if (filterUrgent) params.upcoming24h = true;
      const r = await tasksApi.getPublic(params);
      setTasks(r.data);
    } finally {
      setLoading(false);
    }
  }, [filterSkills, filterCategory, filterUrgent, sortDeadline]);

  useEffect(() => {
    catalogApi.getSkills().then((r) => setAllSkills(r.data));
    catalogApi.getCategories().then((r) => setCategories(r.data));
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleSkill = (id: number) => {
    setFilterSkills((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const filteredSkills = allSkills.filter((s) =>
    s.name.toLowerCase().includes(skillSearch.toLowerCase()),
  );

  const visibleSkills = skillsExpanded ? filteredSkills : filteredSkills.slice(0, 15);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Доступные задачи</h1>
        <Link to="/tasks/new" className="btn-primary">+ Создать задачу</Link>
      </div>

      {/* Filters */}
      <div className="card mb-6 space-y-4">
        {/* Categories */}
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-sm font-medium text-gray-700 w-full sm:w-auto">Категория:</span>
          <button
            onClick={() => setFilterCategory('')}
            className={`px-3 py-1 rounded-full text-sm border transition-colors ${filterCategory === '' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'}`}
          >
            Все
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setFilterCategory(filterCategory === c.id ? '' : c.id)}
              className={`px-3 py-1 rounded-full text-sm border transition-colors ${filterCategory === c.id ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'}`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Skills with search */}
        <div className="space-y-2">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm font-medium text-gray-700">Навыки:</span>
            <div className="relative flex-1 max-w-xs">
              <input
                className="input pr-8 text-sm py-1.5"
                placeholder="Поиск навыков..."
                value={skillSearch}
                onChange={(e) => setSkillSearch(e.target.value)}
              />
              {skillSearch && (
                <button
                  onClick={() => setSkillSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              )}
            </div>
            {filterSkills.length > 0 && (
              <button
                onClick={() => setFilterSkills([])}
                className="text-xs text-blue-600 hover:underline"
              >
                Сбросить ({filterSkills.length})
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {visibleSkills.map((s) => (
              <button
                key={s.id}
                onClick={() => toggleSkill(s.id)}
                className={`px-3 py-1 rounded-full text-sm border transition-colors ${filterSkills.includes(s.id) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'}`}
              >
                {s.name}
              </button>
            ))}
            {filteredSkills.length > 15 && !skillsExpanded && (
              <button
                onClick={() => setSkillsExpanded(true)}
                className="px-3 py-1 rounded-full text-sm border border-dashed border-gray-300 text-gray-500 hover:border-blue-400 hover:text-blue-600 transition-colors"
              >
                +{filteredSkills.length - 15} ещё
              </button>
            )}
            {skillsExpanded && (
              <button
                onClick={() => setSkillsExpanded(false)}
                className="px-3 py-1 rounded-full text-sm border border-gray-300 text-gray-500 hover:border-gray-400 transition-colors"
              >
                Свернуть
              </button>
            )}
          </div>
          {filteredSkills.length === 0 && skillSearch && (
            <p className="text-sm text-gray-400">Навыков с таким названием не найдено</p>
          )}
        </div>

        <div className="flex items-center gap-4 flex-wrap pt-1 border-t border-gray-100">
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={filterUrgent}
              onChange={(e) => setFilterUrgent(e.target.checked)}
              className="rounded"
            />
            🔥 Дедлайн &lt; 24 часов
          </label>
          <div className="flex items-center gap-2 text-sm text-gray-700">
            <span>Сортировка:</span>
            <select
              className="border border-gray-300 rounded px-2 py-1 text-sm"
              value={sortDeadline}
              onChange={(e) => setSortDeadline(e.target.value as any)}
            >
              <option value="asc">Сначала ближайшие</option>
              <option value="desc">Сначала дальние</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Загрузка...</div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg mb-2">Задач не найдено</p>
          <p className="text-gray-400 text-sm">Попробуйте изменить фильтры или создайте свою задачу</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tasks.map((t) => <TaskCard key={t.id} task={t} />)}
        </div>
      )}
    </div>
  );
}
