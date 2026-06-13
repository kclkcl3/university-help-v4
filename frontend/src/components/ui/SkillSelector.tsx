import React, { useState } from 'react';

interface Skill { id: number; name: string; }

export function SkillSelector({
  allSkills,
  selected,
  onChange,
  onAddCustom,
}: {
  allSkills: Skill[];
  selected: number[];
  onChange: (ids: number[]) => void;
  onAddCustom?: (name: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const filtered = allSkills.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()),
  );

  const toggle = (id: number) => {
    if (selected.includes(id)) onChange(selected.filter((x) => x !== id));
    else onChange([...selected, id]);
  };

  const handleAdd = () => {
    if (search.trim() && onAddCustom) {
      onAddCustom(search.trim());
      setSearch('');
      setShowAdd(false);
    }
  };

  const exactMatch = allSkills.some(
    (s) => s.name.toLowerCase() === search.toLowerCase(),
  );

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          className="input flex-1"
          placeholder="Поиск навыков..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setShowAdd(!exactMatch && e.target.value.length > 0);
          }}
        />
        {showAdd && onAddCustom && (
          <button type="button" onClick={handleAdd} className="btn-secondary text-sm">
            + Добавить «{search}»
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-1">
        {filtered.map((skill) => (
          <button
            key={skill.id}
            type="button"
            onClick={() => toggle(skill.id)}
            className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
              selected.includes(skill.id)
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
            }`}
          >
            {skill.name}
          </button>
        ))}
      </div>

      {selected.length > 0 && (
        <p className="text-xs text-gray-500">
          Выбрано: {selected.length} навык(ов)
        </p>
      )}
    </div>
  );
}
