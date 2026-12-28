import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Layers, Users, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { IconField, CleanIcon, CATEGORY_COLOR_PALETTE } from './IconLibrary';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { useFecharComEsc } from '../hooks/useFecharComEsc';

const COLOR_OPTIONS = CATEGORY_COLOR_PALETTE;

export function CategoryConfigModal({
  isOpen,
  category,
  onClose,
  onSaveConfig,
  onDeleteCategory,
  onTriggerSharedPomodoro
}) {
  const isNew = Boolean(category?.isNew);

  const [name, setName] = useState('');
  const [color, setColor] = useState('#818cf8');
  const [bg, setBg] = useState('rgba(129, 140, 248, 0.15)');
  const [icon, setIcon] = useState('BookOpen');

  // Capacidades modulares
  const [hasSubclasses, setHasSubclasses] = useState(false);
  const [isShared, setIsShared] = useState(false);

  // Sub-classes (Tabela Subclasses)
  const [subclasses, setSubclasses] = useState([]);
  const [newSubName, setNewSubName] = useState('');
  const [newSubPriority, setNewSubPriority] = useState('Alta');
  const [newSubHours, setNewSubHours] = useState('');

  // Membros Colaborativos (Tabela Category_Members)
  const [members, setMembers] = useState([]);
  const [memberEmail, setMemberEmail] = useState('');
  const [memberName, setMemberName] = useState('');

  // Estado de erro da Restrição Antibug
  const [antiBugError, setAntiBugError] = useState('');
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState(null);
  const subclassInputRef = useRef(null);

  useEffect(() => {
    if (category && isOpen) {
      setName(category.name || '');
      setColor(category.color || '#818cf8');
      setBg(category.bg || 'rgba(129, 140, 248, 0.15)');
      setIcon(category.icon || 'BookOpen');
      setHasSubclasses(Boolean(category.has_subclasses));
      setIsShared(Boolean(category.is_shared));
      setSubclasses(Array.isArray(category.subclasses) ? [...category.subclasses] : []);
      setMembers(Array.isArray(category.members) ? [...category.members] : []);
      setNewSubName('');
      setNewSubHours('');
      setMemberEmail('');
      setMemberName('');
      setAntiBugError('');
    }
  }, [category, isOpen]);

  // Esc fecha (auditoria de 21/12/2026); com a confirmação de exclusão aberta, ela trata a tecla.
  useFecharComEsc(Boolean(isOpen && category && !confirmDeleteTarget), () => onClose?.());

  if (!isOpen || !category || typeof document === 'undefined') return null;

  const handleToggleSubclasses = () => {
    const nextVal = !hasSubclasses;
    setHasSubclasses(nextVal);
    setAntiBugError('');
    if (nextVal) {
      setTimeout(() => {
        subclassInputRef.current?.focus();
      }, 80);
    }
  };

  const handleAddSubclass = (e) => {
    e?.preventDefault();
    const cleanName = newSubName.trim();
    if (!cleanName) return;

    if (subclasses.some((s) => s.name.toLowerCase() === cleanName.toLowerCase())) {
      setAntiBugError(`A matéria "${cleanName}" já está nesta categoria.`);
      return;
    }

    const newItem = {
      id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category_id: category.id || 'new_cat',
      name: cleanName,
      priority: newSubPriority,
      hours: Math.max(0, Number(newSubHours) || 0)
    };

    setSubclasses((prev) => [...prev, newItem]);
    setNewSubName('');
    setNewSubHours('');
    setAntiBugError('');
    subclassInputRef.current?.focus();
  };

  const handleRemoveSubclass = (subId) => {
    const nextList = subclasses.filter((s) => s.id !== subId);
    setSubclasses(nextList);
    if (hasSubclasses && nextList.length === 0) {
      setAntiBugError(
        'Você removeu todas as matérias. Adicione pelo menos uma ou desligue "Matérias".'
      );
    }
  };

  const handleAddMember = (e) => {
    e?.preventDefault();
    const cleanEmail = memberEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) return;

    if (members.some((m) => (m.email || '').toLowerCase() === cleanEmail)) {
      return;
    }

    const derivedName =
      memberName.trim() ||
      cleanEmail
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (l) => l.toUpperCase());

    const newMember = {
      id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category_id: category.id || 'new_cat',
      user_id: `usr_${cleanEmail.split('@')[0]}`,
      email: cleanEmail,
      name: derivedName,
      role: 'collaborator'
    };

    setMembers((prev) => [...prev, newMember]);
    setMemberEmail('');
    setMemberName('');
  };

  const handleRemoveMember = (memId) => {
    setMembers((prev) => prev.filter((m) => m.id !== memId));
  };

  const handleSave = () => {
    if (!name.trim()) {
      setAntiBugError('Por favor, informe o nome da categoria.');
      return;
    }

    // RESTRIÇÃO ANTIBUG OBRIGATÓRIA (Passo B):
    // Impede que has_subclasses fique ativo sem sub-classes cadastradas
    if (hasSubclasses && subclasses.length === 0) {
      setAntiBugError(
        'Para ligar "Matérias", adicione pelo menos uma abaixo antes de salvar.'
      );
      subclassInputRef.current?.focus();
      return;
    }

    const updatedCategory = {
      ...category,
      id: category.id || `tag_${Date.now()}`,
      name: name.trim(),
      color,
      bg: bg || `${color}25`,
      icon,
      has_subclasses: Boolean(hasSubclasses && subclasses.length > 0),
      is_shared: Boolean(isShared),
      subclasses: hasSubclasses ? subclasses : [],
      members: isShared ? members : [],
      isNew: false
    };

    onSaveConfig?.(updatedCategory);
    onClose?.();
  };

  return createPortal(
    <div className="cat-fundo" onClick={onClose}>
      <div className="cat" style={{ '--cat-fundo': 'var(--rx-bg-2)', '--cat-campo': 'var(--rx-card)' }} role="dialog" aria-modal="true" aria-labelledby="cat-t" onClick={(e) => e.stopPropagation()}>
        <header className="cat-topo">
          <span className="cat-ic" style={{ '--c': color || '#818cf8' }}>
            <CleanIcon name={icon} size={30} color="currentColor" strokeWidth={2} />
          </span>
          <div>
            <h3 id="cat-t">{isNew ? 'Nova categoria' : `Editar ${name || category.name}`}</h3>
            <p>
              {hasSubclasses && isShared ? 'Matérias e compartilhada' : hasSubclasses ? 'Com matérias' : isShared ? 'Compartilhada' : 'Nome, cor e ícone. O resto é opcional.'}
            </p>
          </div>
          <button type="button" className="rx-icon-btn" onClick={onClose} title="Fechar" aria-label="Fechar"><X size={18} /></button>
        </header>

        <div className="cat-corpo">
          <section>
            <label className="pm-campo">Nome da categoria
              <input type="text" className="es-input cat-nome" placeholder="Faculdade, finanças, saúde" value={name} onChange={(e) => setName(e.target.value)} autoFocus={isNew} required />
            </label>

            <div className="cat-cores-t">
              <span>Cor</span>
              <label title="Escolher qualquer cor personalizada">
                <input
                  type="color"
                  value={color && color.startsWith('#') && color.length === 7 ? color : '#6366f1'}
                  onChange={(e) => {
                    const hex = e.target.value;
                    setColor(hex);
                    setBg(`${hex}26`);
                  }}
                />
                <span>Outra cor</span>
              </label>
            </div>
            <div className="cat-cores" role="group" aria-label="Cor da categoria">
              {COLOR_OPTIONS.map((pal) => (
                <button
                  key={pal.color}
                  type="button"
                  style={{ '--c': pal.color }}
                  onClick={() => {
                    setColor(pal.color);
                    setBg(pal.bg);
                  }}
                  title={`${pal.name} (${pal.family})`}
                  aria-label={`Cor ${pal.name}`}
                  aria-pressed={color === pal.color}
                />
              ))}
            </div>

            {/* Mostra o ícone atual; a biblioteca abre só quando a pessoa pede */}
            <IconField value={icon} onChange={setIcon} color={color} label="Ícone da categoria" />
          </section>

          <section>
            <h4>2. Opções extras</h4>
            <button type="button" className="pm-linha" role="switch" aria-label="Matérias" aria-checked={hasSubclasses} onClick={handleToggleSubclasses}>
              <Layers size={18} />
              <span>
                <b>Matérias</b>
                <small>{hasSubclasses ? `${subclasses.length} ${subclasses.length === 1 ? 'matéria' : 'matérias'}` : 'Divida a categoria em partes, como as disciplinas de um curso.'}</small>
              </span>
              <i className="pm-chave" aria-hidden="true" />
            </button>

            {antiBugError && (
              <p className="cat-erro" role="alert"><AlertTriangle size={18} /><span>{antiBugError}</span></p>
            )}

            {hasSubclasses && (
              <div className="cat-det">
                <form onSubmit={handleAddSubclass}>
                  <input
                    ref={subclassInputRef}
                    type="text"
                    className="es-input"
                    placeholder="Nome da matéria"
                    aria-label="Nome da matéria"
                    value={newSubName}
                    onChange={(e) => {
                      setNewSubName(e.target.value);
                      setAntiBugError('');
                    }}
                  />
                  <select className="es-input" aria-label="Prioridade da matéria" value={newSubPriority} onChange={(e) => setNewSubPriority(e.target.value)}>
                    <option value="Alta">Prioridade alta</option>
                    <option value="Média">Prioridade média</option>
                    <option value="Baixa">Prioridade baixa</option>
                  </select>
                  <input type="number" className="es-input cat-horas" placeholder="Horas" aria-label="Meta de horas" value={newSubHours} onChange={(e) => setNewSubHours(e.target.value)} min="0" step="1" />
                  <button type="submit" className="rx-btn ghost"><Plus size={16} /><span>Adicionar</span></button>
                </form>
                {subclasses.length === 0 ? (
                  <p className="cat-vazio">Nenhuma matéria ainda. Adicione a primeira acima.</p>
                ) : (
                  <ul>
                    {subclasses.map((s) => (
                      <li key={s.id || s.name}>
                        <b>{s.name}</b>
                        <span>{s.priority}{Number(s.hours) > 0 ? `, ${s.hours}h acumuladas` : ''}</span>
                        <button type="button" onClick={() => setConfirmDeleteTarget({ type: 'subclass', id: s.id, name: s.name })} title={`Remover ${s.name}`} aria-label={`Remover ${s.name}`}><Trash2 size={16} /></button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <button type="button" className="pm-linha" role="switch" aria-label="Compartilhar" aria-checked={isShared} onClick={() => setIsShared(!isShared)}>
              <Users size={18} />
              <span>
                <b>Compartilhar</b>
                <small>{isShared ? `${members.length} ${members.length === 1 ? 'pessoa' : 'pessoas'}` : 'Só você vê esta categoria.'}</small>
              </span>
              <i className="pm-chave" aria-hidden="true" />
            </button>

            {isShared && (
              <div className="cat-det">
                <form onSubmit={handleAddMember}>
                  <input type="email" className="es-input" placeholder="E-mail da pessoa" aria-label="E-mail da pessoa" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} />
                  <input type="text" className="es-input" placeholder="Nome (opcional)" aria-label="Nome da pessoa (opcional)" value={memberName} onChange={(e) => setMemberName(e.target.value)} />
                  <button type="submit" className="rx-btn ghost"><Plus size={16} /><span>Convidar</span></button>
                </form>
                {members.length > 0 && (
                  <ul>
                    {members.map((m) => (
                      <li key={m.id || m.email}>
                        <b>{m.name}</b>
                        <span>{m.email}</span>
                        <button type="button" onClick={() => setConfirmDeleteTarget({ type: 'member', id: m.id, name: m.name || m.email })} title="Remover pessoa" aria-label={`Remover ${m.name || m.email}`}><Trash2 size={16} /></button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>
        </div>

        <footer className="cat-pe">
          {!isNew && onDeleteCategory && (
            <button type="button" className="pm-excluir" onClick={() => setConfirmDeleteTarget({ type: 'category', id: category.id, name: name || category.name })}>
              <Trash2 size={16} />
              <span>Excluir categoria</span>
            </button>
          )}
          <button type="button" className="rx-btn ghost" onClick={onClose}>Cancelar</button>
          <button type="button" className="rx-btn" onClick={handleSave}>{isNew ? 'Criar categoria' : 'Salvar alterações'}</button>
        </footer>
      </div>

      <ConfirmDeleteModal
        isOpen={!!confirmDeleteTarget}
        onClose={() => setConfirmDeleteTarget(null)}
        isCategory={confirmDeleteTarget?.type === 'category'}
        itemName={confirmDeleteTarget?.name}
        title={
          confirmDeleteTarget?.type === 'category'
            ? 'Excluir categoria'
            : confirmDeleteTarget?.type === 'subclass'
            ? 'Remover matéria'
            : 'Remover pessoa'
        }
        message={
          confirmDeleteTarget?.type === 'category'
            ? `Tem certeza que deseja excluir a categoria "${confirmDeleteTarget?.name}"? Esta ação removerá a categoria de todos os módulos.`
            : confirmDeleteTarget?.type === 'subclass'
            ? `Deseja remover a matéria "${confirmDeleteTarget?.name}" desta categoria?`
            : `Deseja remover "${confirmDeleteTarget?.name}" desta categoria compartilhada?`
        }
        onConfirm={() => {
          if (!confirmDeleteTarget) return;
          if (confirmDeleteTarget.type === 'category') {
            onDeleteCategory(confirmDeleteTarget.id, confirmDeleteTarget.name);
            onClose();
          } else if (confirmDeleteTarget.type === 'subclass') {
            handleRemoveSubclass(confirmDeleteTarget.id);
          } else if (confirmDeleteTarget.type === 'member') {
            handleRemoveMember(confirmDeleteTarget.id);
          }
          setConfirmDeleteTarget(null);
        }}
      />
    </div>,
    document.body
  );
}