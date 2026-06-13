import React, { useState, useEffect } from 'react';
import { catalogApi } from '../../api';
import { SkillSelector } from '../ui/SkillSelector';

interface TaskFormProps {
  initial?: any;
  onSubmit: (data: any) => void;
  loading?: boolean;
  submitLabel?: string;
}

export function TaskForm({ initial, onSubmit, loading, submitLabel = 'Создать' }: TaskFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [deadline, setDeadline] = useState(
    initial?.deadline ? initial.deadline.slice(0, 16) : '',
  );
  const [categoryId, setCategoryId] = useState<number>(initial?.category_id ?? 0);
  const [skillIds, setSkillIds] = useState<number[]>(
    initial?.skills?.map((s: any) => s.id) ?? [],
  );
  const [isDraft, setIsDraft] = useState(true);
  const [categories, setCategories] = useState<any[]>([]);
  const [allSkills, setAllSkills] = useState<any[]>([]);
  const [customSkills, setCustomSkills] = useState<string[]>([]);

  useEffect(() => {
    catalogApi.getCategories().then((r) => setCategories(r.data));
    catalogApi.getSkills().then((r) => setAllSkills(r.data));
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      title, description, deadline,
      category_id: categoryId,
      skill_ids: skillIds,
      custom_skills: customSkills,
      is_draft: isDraft,
    });
  };

  const handleAddCustom = (name: string) => {
    setCustomSkills((prev) => [...prev, name]);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Название задачи *</label>
        <input
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Кратко опишите задачу"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Описание *</label>
        <textarea
          className="input resize-none"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Подробно опишите что нужно сделать"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Дедлайн *</label>
          <input
            type="datetime-local"
            className="input"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            min={new Date().toISOString().slice(0, 16)}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Категория *</label>
          <select
            className="input"
            value={categoryId}
            onChange={(e) => setCategoryId(Number(e.target.value))}
            required
          >
            <option value={0} disabled>Выберите категорию</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Требуемые навыки</label>
        <SkillSelector
          allSkills={allSkills}
          selected={skillIds}
          onChange={setSkillIds}
          onAddCustom={handleAddCustom}
        />
        {customSkills.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {customSkills.map((s, i) => (
              <span key={i} className="px-2 py-0.5 bg-green-50 text-green-700 rounded text-xs flex items-center gap-1">
                {s}
                <button type="button" onClick={() => setCustomSkills(customSkills.filter((_, j) => j !== i))}>×</button>
              </span>
            ))}
          </div>
        )}
      </div>

      {!initial && (
        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isDraft}
              onChange={(e) => setIsDraft(e.target.checked)}
              className="rounded"
            />
            <span className="text-sm text-gray-700">Сохранить как черновик</span>
          </label>
          <span className="text-xs text-gray-500">(можно опубликовать позже)</span>
        </div>
      )}

      <button type="submit" className="btn-primary w-full" disabled={loading}>
        {loading ? 'Сохранение...' : submitLabel}
      </button>
    </form>
  );
}
