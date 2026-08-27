import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FaCheck, FaCog, FaPalette, FaSignOutAlt, FaTimes, FaUniversalAccess, FaUserCircle, FaUsers } from "react-icons/fa";
import { usePreferences } from "../Preferences/PreferencesContext";
import ThemeToggle from "../Theme/ThemeToggle";
import { isValidAvatarFile, normalizeAvatarUrl } from "./avatar";
import styles from "./SidebarSettings.module.css";

const MOVEMENT_OPTIONS = [
  { key: "expense", label: "Despesas" },
  { key: "income", label: "Receitas" },
  { key: "investment", label: "Investimentos" },
  { key: "transfer", label: "Transferências" },
  { key: "other", label: "Outros" },
];

const DEFAULT_PROFILE = {
  name: "Usuário Aura",
  email: "Sua conta financeira",
  avatar: "",
};

function getInitialProfile() {
  if (typeof window === "undefined") return DEFAULT_PROFILE;
  return {
    name: localStorage.getItem("authName") || DEFAULT_PROFILE.name,
    email: localStorage.getItem("authEmail") || DEFAULT_PROFILE.email,
    avatar: localStorage.getItem("auraFinance.avatar") || "",
  };
}

function getInitials(name) {
  const initials = String(name || "A")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return initials || "A";
}

export function ProfileSummary({ profile, collapsed, onOpenSettings }) {
  const label = `Abrir configurações do perfil de ${profile.name}`;

  return (
    <div className={`${styles.profileSummary} ${collapsed ? styles.profileSummaryCollapsed : ""}`}>
      <div className={styles.avatar} aria-hidden="true">
        {profile.avatar ? <img src={profile.avatar} alt={`imagem de perfil do perfil de ${profile.name}`} /> : getInitials(profile.name)}
      </div>
      <div className={styles.profileIdentity}>
        <strong>{profile.name}</strong>
        <span>{profile.email}</span>
      </div>
      <button
        type="button"
        className={styles.settingsButton}
        onClick={onOpenSettings}
        aria-label={label}
        title="Configurações do perfil"
      >
        <FaCog aria-hidden="true" />
      </button>
    </div>
  );
}

export default function SidebarSettings({ isOpen, profile, onClose, onSaveProfile, onLogout, onOpenJointAccounts }) {
  const [draftProfile, setDraftProfile] = useState(profile || getInitialProfile);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarError, setAvatarError] = useState("");
  const fileInputRef = useRef(null);
  const closeButtonRef = useRef(null);
  const {
    preferences,
    movementColors,
    minFontScale,
    maxFontScale,
    increaseFontScale,
    decreaseFontScale,
    resetFontScale,
    updateMovementColor,
    resetMovementColors,
    resetPreferences,
  } = usePreferences();

  useEffect(() => {
    if (!isOpen) return;
    const nextProfile = profile || getInitialProfile();
    setDraftProfile(nextProfile);
    setAvatarUrl(nextProfile.avatar?.startsWith("data:") ? "" : nextProfile.avatar || "");
    setAvatarError("");
  }, [isOpen, profile]);

  useEffect(() => {
    if (!isOpen) return undefined;
    closeButtonRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const updateDraft = (field, value) => {
    setDraftProfile((current) => ({ ...current, [field]: value }));
  };

  const handleAvatarChange = (event) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;
    if (!isValidAvatarFile(selectedFile)) {
      setAvatarError("Escolha PNG, JPG ou WebP com até 1 MB.");
      event.target.value = "";
      return;
    }
    setAvatarError("");
    setAvatarUrl("");
    const reader = new FileReader();
    reader.onload = () => updateDraft("avatar", String(reader.result || ""));
    reader.onerror = () => setAvatarError("Não foi possível ler a imagem selecionada.");
    reader.readAsDataURL(selectedFile);
  };

  const handleAvatarUrlBlur = () => {
    const normalizedUrl = normalizeAvatarUrl(avatarUrl);
    if (avatarUrl.trim() && !normalizedUrl) {
      setAvatarError("Informe uma URL de imagem iniciada por http:// ou https://.");
      return;
    }
    setAvatarError("");
    updateDraft("avatar", normalizedUrl);
  };

  const handleRemoveAvatar = () => {
    setAvatarUrl("");
    setAvatarError("");
    updateDraft("avatar", "");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleProfileSubmit = (event) => {
    event.preventDefault();
    const normalizedUrl = normalizeAvatarUrl(avatarUrl);
    if (avatarUrl.trim() && !normalizedUrl) {
      setAvatarError("Informe uma URL de imagem válida antes de salvar.");
      return;
    }
    const nextProfile = {
      name: draftProfile.name.trim() || DEFAULT_PROFILE.name,
      email: draftProfile.email.trim() || DEFAULT_PROFILE.email,
      avatar: draftProfile.avatar?.startsWith("data:") ? draftProfile.avatar : normalizedUrl,
    };
    onSaveProfile(nextProfile);
  };

  return createPortal(
    <div className={styles.overlay} role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Aura Finance</p>
            <h2 id="settings-title">Configurações</h2>
          </div>
          <button ref={closeButtonRef} type="button" className={styles.closeButton} onClick={onClose} aria-label="Fechar configurações" title="Fechar">
            <FaTimes aria-hidden="true" />
          </button>
        </header>

        <div className={styles.content}>
          <button type="button" className={styles.jointAccountLink} onClick={onOpenJointAccounts}>
            <FaUsers aria-hidden="true" />
            <span><strong>Conta conjunta</strong><small>Gerencie espaços compartilhados</small></span>
          </button>
          <section className={styles.section} aria-labelledby="settings-account-title">
            <div className={styles.sectionTitle}>
              <FaCog aria-hidden="true" />
              <h3 id="settings-account-title">Conta e aparência</h3>
            </div>
            <div className={styles.settingRow}>
              <div><strong>Tema da aplicação</strong><span>Alterne entre os temas claro e escuro</span></div>
              <ThemeToggle fullLabel />
            </div>
            <button type="button" className={styles.logoutButton} onClick={onLogout}>
              <FaSignOutAlt aria-hidden="true" />
              <span>Sair da conta</span>
            </button>
          </section>

          <section className={styles.section} aria-labelledby="settings-profile-title">
            <div className={styles.sectionTitle}>
              <FaUserCircle aria-hidden="true" />
              <h3 id="settings-profile-title">Perfil</h3>
            </div>
            <form className={styles.profileForm} onSubmit={handleProfileSubmit}>
              <div className={styles.profileEditor}>
                <div className={styles.avatarLarge} aria-hidden="true">
                  {draftProfile.avatar ? <img src={draftProfile.avatar} alt={`imagem de perfil do perfil de ${draftProfile.name}`} /> : getInitials(draftProfile.name)}
                </div>
                <div>
                  <button type="button" className={styles.secondaryButton} onClick={() => fileInputRef.current?.click()}>
                    Alterar foto
                  </button>
                  <input
                    ref={fileInputRef}
                    className={styles.hiddenInput}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleAvatarChange}
                  />
                  <small>PNG, JPG ou WebP de até 1 MB.</small>
                </div>
              </div>
              <div className={styles.avatarSource}>
                <label className={styles.field}>
                  URL da foto de perfil
                  <input
                    type="url"
                    value={avatarUrl}
                    placeholder="https://exemplo.com/avatar.jpg"
                    maxLength={2048}
                    onChange={(event) => {
                      setAvatarUrl(event.target.value);
                      if (avatarError) setAvatarError("");
                    }}
                    onBlur={handleAvatarUrlBlur}
                    aria-describedby={avatarError ? "avatar-error" : "avatar-help"}
                    aria-invalid={Boolean(avatarError)}
                  />
                </label>
                <p id="avatar-help" className={styles.hint}>Use uma URL pública de imagem ou selecione um arquivo no seu dispositivo.</p>
                {avatarError ? <p id="avatar-error" className={styles.avatarError} role="alert">{avatarError}</p> : null}
                {draftProfile.avatar ? (
                  <button type="button" className={styles.removeAvatarButton} onClick={handleRemoveAvatar}>
                    Remover foto atual
                  </button>
                ) : null}
              </div>
              <label className={styles.field}>
                Nome exibido
                <input type="text" value={draftProfile.name} maxLength={120} onChange={(event) => updateDraft("name", event.target.value)} />
              </label>
              <label className={styles.field}>
                E-mail exibido
                <input type="email" value={draftProfile.email} maxLength={320} onChange={(event) => updateDraft("email", event.target.value)} />
              </label>
              <p className={styles.hint}>Essas informações personalizam a identificação visual neste dispositivo.</p>
              <button type="submit" className={styles.primaryButton}><FaCheck aria-hidden="true" /> Salvar perfil</button>
            </form>
          </section>

          <section className={styles.section} aria-labelledby="settings-accessibility-title">
            <div className={styles.sectionTitle}>
              <FaUniversalAccess aria-hidden="true" />
              <h3 id="settings-accessibility-title">Acessibilidade</h3>
            </div>
            <div className={styles.settingRow}>
              <div><strong>Tamanho da fonte</strong><span>Aplicado em todo o sistema</span></div>
              <div className={styles.fontControls} aria-label="Controles de tamanho da fonte">
                <button type="button" onClick={decreaseFontScale} disabled={preferences.fontScale <= minFontScale} aria-label="Diminuir tamanho da fonte">A−</button>
                <button type="button" onClick={resetFontScale} aria-label="Restaurar tamanho padrão da fonte">A</button>
                <button type="button" onClick={increaseFontScale} disabled={preferences.fontScale >= maxFontScale} aria-label="Aumentar tamanho da fonte">A+</button>
              </div>
            </div>
            <div className={styles.progressTrack} aria-hidden="true"><span style={{ width: `${((preferences.fontScale - minFontScale) / (maxFontScale - minFontScale)) * 100}%` }} /></div>
          </section>

          <section className={styles.section} aria-labelledby="settings-colors-title">
            <div className={styles.sectionTitle}>
              <FaPalette aria-hidden="true" />
              <h3 id="settings-colors-title">Personalização</h3>
            </div>
            <p className={styles.hint}>Escolha as cores usadas nos principais tipos de movimentação.</p>
            <div className={styles.colorGrid}>
              {MOVEMENT_OPTIONS.map((option) => (
                <label key={option.key} className={styles.colorField}>
                  <span>{option.label}</span>
                  <span className={styles.colorInputWrap} style={{ "--preview-color": movementColors[option.key] }}>
                    <input type="color" value={movementColors[option.key]} onChange={(event) => updateMovementColor(option.key, event.target.value)} aria-label={`Cor de ${option.label}`} />
                    <code>{movementColors[option.key].toUpperCase()}</code>
                  </span>
                </label>
              ))}
            </div>
            <button type="button" className={styles.textButton} onClick={resetMovementColors}>Restaurar cores padrão</button>
          </section>

          <section className={styles.section} aria-labelledby="settings-privacy-title">
            <div className={styles.sectionTitle}>
              <FaUniversalAccess aria-hidden="true" />
              <h3 id="settings-privacy-title">Privacidade e termos</h3>
            </div>
            <details className={styles.details}>
              <summary>Termos de Privacidade</summary>
              <p>O Aura Finance processa os dados financeiros para exibir os recursos solicitados. Arquivos de extrato são processados temporariamente e não são armazenados após a prévia.</p>
            </details>
            <details className={styles.details}>
              <summary>Termos de Uso</summary>
              <p>Use o Aura Finance para organização pessoal. Confirme os lançamentos antes de importar e revise os dados apresentados pelo sistema.</p>
            </details>
            <button type="button" className={styles.textButton} onClick={resetPreferences}>Restaurar preferências</button>
          </section>
        </div>
      </section>
    </div>,
    document.body,
  );
}
