import React, { useState, useRef, useEffect } from 'react';
import { todayLocal } from '../utils/healthDay';
import { createPortal } from 'react-dom';
import { X, ChevronDown, ChevronUp, Check, Download, Camera, Sliders, Lock, Copy } from 'lucide-react';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { VaulModalSheet } from './ui/MotionPrimitives';
import { useFecharComEsc } from '../hooks/useFecharComEsc';
import { calculateDailyWaterTarget } from '../utils/biometricsAndAnalytics';
import { EscolhaMenu } from './nav/EscolhaMenu';
import { ProfileAccountSections } from './profile/ProfileAccountSections';

// Envio de e-mail (Resend) adiado: ligue aqui quando o remetente estiver ativo.
const EMAIL_DISPONIVEL = false;

export function ProfileModal({ isOpen, onClose, user, onUpdateUser, onLogout, health = {}, setHealth, showToast }) {
  // Dados Pessoais & Identidade
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || user?.photoUrl || '');
  const [weight, setWeight] = useState(user?.weight && Number(user.weight) > 0 ? String(user.weight) : '');
  const [copiedHandle, setCopiedHandle] = useState(false);
  const fileInputRef = useRef(null);

  // Preferências
  const [language, setLanguage] = useState(user?.language || 'Portuguese');
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC-3');
  const [theme, setTheme] = useState(user?.theme || 'Escuro');
  const [emailNotifications, setEmailNotifications] = useState(user?.emailNotifications !== false);

  // Estados de Interface e Feedback
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [showPagesConfig, setShowPagesConfig] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordFeedback, setPasswordFeedback] = useState({ type: '', text: '' });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showEraseModal, setShowEraseModal] = useState(false);

  // Preferências de Páginas da Interface
  const defaultPagePreferences = {
    dashboard: true,   // FIXO
    telemetry: true,   // FIXO
    habits: true,
    bad_habits: true,
    calendar: true,
    workouts: true,
    focus: true,
    social: true
  };

  const [pagePreferences, setPagePreferences] = useState(() => {
    try {
      const saved = localStorage.getItem(`ethos_pages_${user?.id || 'default'}`);
      if (saved) return { ...defaultPagePreferences, ...JSON.parse(saved) };
    } catch (e) { }
    return { ...defaultPagePreferences, ...(user?.pagePreferences || {}) };
  });

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setUsername(user.username || '');
      setEmail(user.email || '');
      setAvatarUrl(user.avatarUrl || user.photoUrl || '');
      setWeight(user.weight && Number(user.weight) > 0 ? String(user.weight) : '');
      if (user.pagePreferences) {
        setPagePreferences(prev => ({ ...prev, ...user.pagePreferences }));
      }
    }
  }, [user, isOpen]);

  const waterCalc = calculateDailyWaterTarget(weight, health?.glassMl || 250);
  const numericWeightKg = waterCalc.weightKg;
  const dailyWaterIdealMl = waterCalc.dailyMl;
  const dailyWaterIdealGlasses = waterCalc.targetGlasses;

  // Esc fecha as configurações (auditoria de 21/12/2026); com a exclusão de conta aberta, ela trata a tecla.
  useFecharComEsc(Boolean(isOpen && !showEraseModal), () => onClose?.());

  if (!isOpen || typeof document === 'undefined') return null;

  const handleCopyHandle = () => {
    const handleText = username.startsWith('@') ? username : `@${username}`;
    navigator.clipboard?.writeText(handleText);
    setCopiedHandle(true);
    setTimeout(() => setCopiedHandle(false), 2000);
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setAvatarUrl(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (e) => {
    e?.preventDefault?.();
    const cleanUsername = username.replace(/^@/, '').trim();
    const initials = name
      .split(' ')
      .slice(0, 2)
      .map(part => part[0]?.toUpperCase())
      .join('') || 'EU';

    const updatedUser = {
      ...user,
      name: name.trim(),
      username: cleanUsername,
      email: email.trim(),
      avatar: initials,
      avatarUrl,
      weight: numericWeightKg,
      language,
      timezone,
      theme,
      emailNotifications,
      pagePreferences
    };

    onUpdateUser?.(updatedUser);

    if (numericWeightKg > 0 && setHealth) {
      setHealth((prev) => ({
        ...prev,
        waterTarget: dailyWaterIdealGlasses
      }));
    }

    try {
      localStorage.setItem(`ethos_pages_${user?.id || 'default'}`, JSON.stringify(pagePreferences));
      if (numericWeightKg > 0) {
        localStorage.setItem(`ethos_user_weight_${user?.id || 'default'}`, String(numericWeightKg));
      }
      localStorage.setItem('ethos_current_user', JSON.stringify(updatedUser));
      sessionStorage.setItem('ethos_current_user', JSON.stringify(updatedUser));
    } catch (_err) {}

    try {
      if (user?.id) {
        await fetch(`/api/user/${user.id}/profile`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            username: cleanUsername,
            avatarUrl,
            weight: numericWeightKg,
            pagePreferences
          })
        });
        if (numericWeightKg > 0) {
          await fetch(`/api/user/${user.id}/health`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              waterGlasses: health?.waterGlasses ?? health?.water ?? 0,
              waterDate: todayLocal(),
              waterTarget: dailyWaterIdealGlasses,
              sleep: health?.sleep,
              glassMl: health?.glassMl ?? 250
            })
          });
        }
      }
    } catch (_err) {
      console.warn('Backend update failed, using local profile.');
    }

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 900);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      setPasswordFeedback({ type: 'error', text: 'Informe sua senha atual.' });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordFeedback({ type: 'error', text: 'A nova senha deve ter pelo menos 6 caracteres.' });
      return;
    }
    if (confirmPassword && newPassword !== confirmPassword) {
      setPasswordFeedback({ type: 'error', text: 'As novas senhas não coincidem.' });
      return;
    }

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          currentPassword,
          newPassword
        })
      });

      if (!res.ok) {
        await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim() })
        });
        setPasswordFeedback({ type: 'success', text: 'Código de confirmação enviado para seu e-mail!' });
      } else {
        setPasswordFeedback({ type: 'success', text: 'Senha atualizada com sucesso!' });
        setTimeout(() => {
          setShowPasswordChange(false);
          setPasswordFeedback({ type: '', text: '' });
          setCurrentPassword('');
          setNewPassword('');
          setConfirmPassword('');
        }, 1200);
      }
    } catch (_err) {
      setPasswordFeedback({ type: 'error', text: 'Falha ao atualizar a senha.' });
    }
  };

  const handleExportData = async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(`/api/user/${user.id}/privacy/export`);
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ethos_dados_${user.username || 'usuario'}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (_err) {
      alert('Erro ao exportar dados.');
    }
  };

  const handleDeactivate = () => {
    if (window.confirm('Tem certeza que deseja encerrar sua sessão atual? Você poderá entrar novamente a qualquer momento com suas credenciais.')) {
      onLogout?.();
      onClose();
    }
  };

  const handleEraseAccount = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    try {
      if (user?.id && user.role !== 'admin') {
        await fetch(`/api/user/${user.id}/privacy/erase`, { method: 'DELETE' });
      }
      onLogout?.();
      onClose();
    } catch (_err) {
      alert('Falha ao excluir a conta.');
    }
  };

  // "Senha e módulos ficam mais abaixo": leva até a seção e abre o formulário de senha.
  const irParaSeguranca = () => {
    setShowPasswordChange(true);
    requestAnimationFrame(() => document.getElementById('pm-seguranca')?.scrollIntoView?.({ block: 'start', behavior: 'smooth' }));
  };

  return createPortal(
    <VaulModalSheet
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="760px"
      className="pm-sheet"
      style={{
        background: 'var(--rx-glass-strong)',
        border: '1px solid var(--rx-line)',
        boxShadow: 'var(--rx-shadow-pop)',
        color: 'var(--rx-ink)'
      }}
    >
      <div className="pm">
        <header className="pm-topo">
          <h2>Configurações</h2>
          <button type="button" className="rx-btn pm-salvar" aria-label={savedSuccess ? 'Salvo' : 'Salvar alterações'} onClick={handleSave}>
            {savedSuccess ? <Check size={16} /> : null}
            <span>{savedSuccess ? 'Salvo' : <>Salvar<span className="pm-so-largo"> alterações</span></>}</span>
          </button>
          <button type="button" className="rx-icon-btn" onClick={onClose} aria-label="Fechar configurações do perfil">
            <X size={18} />
          </button>
        </header>

        {/* Informações pessoais e @ na rede */}
        <section className="pm-sec">
          <div className="pm-eu">
            <span className="pm-foto">
              {avatarUrl ? <img src={avatarUrl} alt="Sua foto" /> : <span>{name ? name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() : 'EU'}</span>}
            </span>
            <div className="pm-eu-tx">
              <h3>{name || 'Usuário Ethos'}</h3>
              <button type="button" className="pm-arroba" onClick={handleCopyHandle} title="Copiar meu @" aria-label={`Copiar @${username.replace(/^@/, '') || 'usuario'}`}>
                @{username.replace(/^@/, '') || 'usuario'} {copiedHandle ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
            <input type="file" ref={fileInputRef} accept="image/*" onChange={handleAvatarUpload} style={{ display: 'none' }} />
            <button type="button" className="rx-btn ghost" onClick={() => fileInputRef.current?.click()} style={{ color: 'var(--rx-ink)' }}>
              <Camera size={16} />
              <span>Alterar foto</span>
            </button>
          </div>

          <div className="pm-campos">
            <label className="pm-campo">Nome completo
              <input type="text" className="es-input" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="pm-campo">Nome de usuário
              <span className="pm-com-arroba">
                <span aria-hidden="true">@</span>
                <input type="text" className="es-input" value={username.replace(/^@/, '')} onChange={(e) => setUsername(e.target.value)} placeholder="seu_arroba" />
              </span>
            </label>
            <label className="pm-campo largo">E-mail
              <input type="email" className="es-input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
          </div>
        </section>

        {/* Saúde (peso e altura), contas conectadas, segurança e dados */}
        <div className="pf" data-testid="settings-account-sections">
          <ProfileAccountSections
            user={user}
            setUser={onUpdateUser}
            health={health}
            setHealth={setHealth}
            showToast={showToast}
            onOpenSettings={irParaSeguranca}
            onLogout={onLogout}
            waterSlot={false}
          />
        </div>

        {/* Senha */}
        <section className="pm-sec" id="pm-seguranca">
          <h3>Senha</h3>
          <button type="button" className="pm-linha" aria-expanded={showPasswordChange} onClick={() => setShowPasswordChange(!showPasswordChange)} style={{ color: 'var(--rx-ink)' }}>
            <Lock size={18} />
            <span>Alterar senha</span>
            {showPasswordChange ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {showPasswordChange && (
            <form className="pm-senha" onSubmit={handleChangePassword}>
              <div className="pm-campos tres">
                <label className="pm-campo">Senha atual
                  <input type="password" className="es-input" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                </label>
                <label className="pm-campo">Nova senha
                  <input type="password" className="es-input" autoComplete="new-password" placeholder="Mínimo 6" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                </label>
                <label className="pm-campo">Repita a nova senha
                  <input type="password" className="es-input" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                </label>
              </div>
              {passwordFeedback.text && <p className={`pm-retorno ${passwordFeedback.type}`} role={passwordFeedback.type === 'error' ? 'alert' : 'status'}>{passwordFeedback.text}</p>}
              <button type="submit" className="rx-btn">Salvar nova senha</button>
            </form>
          )}
        </section>

        {/* Preferências do sistema */}
        <section className="pm-sec">
          <h3>Preferências</h3>
          <div className="pm-campos tres">
            <label className="pm-campo">Idioma
              <select className="es-input" value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option value="Portuguese">Português</option>
                <option value="English">English</option>
                <option value="Español">Español</option>
              </select>
            </label>
            <label className="pm-campo">Fuso horário
              <select className="es-input" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                <option value="UTC-3">UTC-3 (Brasília)</option>
                <option value="UTC-4">UTC-4 (Manaus)</option>
                <option value="UTC+0">UTC+0 (Londres)</option>
                <option value="UTC-5">UTC-5 (Nova York)</option>
              </select>
            </label>
            <label className="pm-campo">Tema
              <select className="es-input" value={theme} onChange={(e) => setTheme(e.target.value)}>
                <option value="Escuro">Escuro (Padrão)</option>
                <option value="AMOLED">Preto Puro (AMOLED)</option>
                <option value="Cyberpunk">Cyberpunk Neon</option>
              </select>
            </label>
          </div>

          {/* Notificações por e-mail (Resend). O envio está adiado (AGENTS.md, seção 8): a chave aparece
              desligada e bloqueada, sem fingir que funciona. A preferência salva e o código continuam. */}
          <button
            type="button"
            className="pm-linha"
            data-testid="email-notif-indisponivel"
            role="switch"
            aria-label="Notificações por e-mail"
            aria-checked={EMAIL_DISPONIVEL && emailNotifications}
            aria-disabled={!EMAIL_DISPONIVEL}
            onClick={() => { if (EMAIL_DISPONIVEL) setEmailNotifications(!emailNotifications); }}
          >
            <span>
              Notificações por e-mail
              <small>{EMAIL_DISPONIVEL ? 'Lembretes da agenda e alertas' : 'Indisponível por enquanto: o envio de e-mails ainda não foi ativado.'}</small>
            </span>
            <i className="pm-chave" aria-hidden="true" />
          </button>
        </section>

        {/* Menu e módulos visíveis */}
        <section className="pm-sec">
          <h3>Menu</h3>
          <EscolhaMenu />
          <button type="button" className="pm-linha" aria-expanded={showPagesConfig} onClick={() => setShowPagesConfig(!showPagesConfig)} style={{ color: 'var(--rx-ink)' }}>
            <Sliders size={18} />
            <span>Personalizar módulos do menu lateral</span>
            {showPagesConfig ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {showPagesConfig && (
            <div className="pm-modulos">
              {[
                { id: 'dashboard', label: 'Painel principal', fixed: true },
                { id: 'telemetry', label: 'Progresso', fixed: true },
                { id: 'habits', label: 'Hábitos e rotinas', fixed: false },
                { id: 'bad_habits', label: 'Maus hábitos', fixed: false },
                { id: 'calendar', label: 'Agenda', fixed: false },
                { id: 'workouts', label: 'Treino', fixed: false },
                { id: 'focus', label: 'Foco', fixed: false },
                { id: 'social', label: 'Comunidade', fixed: false }
              ].map(page => {
                const isEnabled = page.fixed || pagePreferences[page.id] !== false;
                return (
                  <button
                    type="button"
                    key={page.id}
                    className="pm-linha"
                    role="switch"
                    aria-checked={isEnabled}
                    aria-disabled={page.fixed}
                    onClick={() => {
                      if (!page.fixed) {
                        setPagePreferences(prev => ({ ...prev, [page.id]: !isEnabled }));
                      }
                    }}
                  >
                    <span style={{ color: 'var(--rx-ink)' }}>{page.label}</span>
                    {page.fixed ? <em>Fixo</em> : <i className="pm-chave" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Dados, privacidade e ações da conta */}
        <section className="pm-sec">
          <h3>Conta</h3>
          <div className="pm-linha">
            <span>
              Cópia dos seus dados
              <small>Baixe seus hábitos, agenda e registros num arquivo (LGPD).</small>
            </span>
            <button type="button" className="rx-btn ghost" onClick={handleExportData} style={{ color: 'var(--rx-ink)' }}>
              <Download size={16} />
              <span>Exportar dados</span>
            </button>
          </div>
          <div className="pm-saida">
            <button type="button" className="rx-btn ghost" onClick={handleDeactivate} style={{ color: 'var(--rx-ink-2)' }}>Desativar sessão</button>
            <button type="button" className="pm-excluir" onClick={() => setShowEraseModal(true)} style={{ color: 'var(--rx-bad)' }}>
              {confirmDelete ? 'Confirmar exclusão' : 'Excluir conta permanentemente'}
            </button>
          </div>
        </section>
      </div>

      <ConfirmDeleteModal
        isOpen={showEraseModal}
        onClose={() => setShowEraseModal(false)}
        isCategory={false}
        itemName={user?.email || user?.name || 'sua conta'}
        title="Excluir conta permanentemente"
        message="Seus registros, hábitos, agenda, progresso e dados de acesso serão apagados para sempre. Não dá para desfazer."
        onConfirm={async () => {
          try {
            if (user?.id && user.role !== 'admin') {
              await fetch(`/api/user/${user.id}/privacy/erase`, { method: 'DELETE' });
            }
            setShowEraseModal(false);
            onLogout?.();
            onClose();
          } catch (_err) {
            alert('Falha ao excluir a conta.');
          }
        }}
      />
    </VaulModalSheet>,
    document.body
  );
}
