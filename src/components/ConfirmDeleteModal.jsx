import React, { useState, useEffect } from 'react';
import { Trash2 } from 'lucide-react';

/**
 * Confirmação de exclusão, usada em todo o sistema
 * 
 * Regra:
 * 1. Para apagar qualquer registro no sistema, solicita confirmação explícita.
 * 2. Se for uma Categoria (isCategory === true), exige que o usuário digite "DELETAR" para liberar a ação.
 */
export function ConfirmDeleteModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirmar exclusão',
  message,
  itemName = '',
  itemType = 'item', // 'categoria' | 'hábito' | 'evento' | 'ficha' | 'exercício' | 'amigo' | etc.
  isCategory = false
}) {
  const [typedKeyword, setTypedKeyword] = useState('');

  // Resetar texto digitado ao abrir/fechar modal
  useEffect(() => {
    if (isOpen) {
      setTypedKeyword('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isCategoryValid = !isCategory || typedKeyword.trim().toUpperCase() === 'DELETAR';

  const handleConfirmClick = () => {
    if (!isCategoryValid) return;
    onConfirm?.();
    onClose?.();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose?.();
    } else if (e.key === 'Enter' && isCategoryValid) {
      e.preventDefault();
      handleConfirmClick();
    }
  };

  return (
    <div className="cd-fundo" onClick={onClose} onKeyDown={handleKeyDown}>
      <div className="cd" role="alertdialog" aria-modal="true" aria-labelledby="cd-t" onClick={(e) => e.stopPropagation()}>
        <h3 id="cd-t">{title}</h3>
        <p>
          {message || (
            <>
              Tem certeza que deseja apagar para sempre {itemName ? <strong>{itemName}</strong> : 'este item'}? Não dá para desfazer.
            </>
          )}
        </p>

        {/* Para categorias é preciso digitar "DELETAR" */}
        {isCategory && (
          <label className="cd-palavra">
            <span>Para confirmar, digite <strong>DELETAR</strong></span>
            <input
              type="text"
              className="es-input"
              autoFocus
              value={typedKeyword}
              onChange={(e) => setTypedKeyword(e.target.value)}
              placeholder="DELETAR"
            />
          </label>
        )}

        <div className="cd-acoes">
          <button type="button" className="rx-btn ghost" onClick={onClose} autoFocus={!isCategory}>Cancelar</button>
          <button type="button" className="cd-apagar" onClick={handleConfirmClick} disabled={!isCategoryValid}>
            <Trash2 size={16} />
            <span>Confirmar exclusão</span>
          </button>
        </div>
      </div>
    </div>
  );
}
