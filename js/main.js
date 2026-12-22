import { ICONS, showToast } from './utils.js';
import {
  state,
  setState,
  subscribe,
  setActiveTab,
  toggleDarkMode,
  getBookMeta,
  initializeApp,
  returnToPreviousVerse
} from './store.js';
import { closeDialog } from './ui-dialogs.js';
import { renderHomeScreen } from './ui-home.js';
import { renderInterlinearScreen } from './ui-interlinear.js';
import { renderWordInspector } from './ui-inspector.js';
import { renderSearchScreen } from './ui-search.js';
import { renderGrammarSheet } from './ui-grammar.js';
import { renderNotesScreen } from './ui-notes.js';
import { initOfflinePwa, getOfflineState, triggerInstallPrompt } from './offline-pwa.js';
import { setOfflinePanelExpanded } from './ui-offline.js';

function syncIcons() {
  document.querySelectorAll('[data-icon]').forEach((el) => {
    const key = el.getAttribute('data-icon');
    if (ICONS[key]) el.innerHTML = ICONS[key];
  });
}

function updateTopBarAndNav() {
  document.body.classList.toggle('dark', state.darkMode);

  const themeIcon = document.getElementById('themeIcon');
  const themeLabel = document.getElementById('themeLabel');
  const themeBtn = document.getElementById('themeBtn');
  if (themeIcon) themeIcon.innerHTML = state.darkMode ? ICONS.light : ICONS.dark;
  if (themeLabel) themeLabel.textContent = state.darkMode ? 'Claro' : 'Oscuro';
  if (themeBtn) themeBtn.setAttribute('aria-label', state.darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');

  const brandBtn = document.getElementById('brandBtn');
  if (brandBtn) {
    const activeBookMeta = getBookMeta(state.activeBookId);
    const activeBookName = activeBookMeta?.nameEs || 'Génesis';
    let title = 'Septuaginta LXX';
    if (state.activeTab === 'interlinear') title = `${activeBookName} · Interlineal`;
    else if (state.activeTab === 'search') title = 'Buscar y concordancia';
    else if (state.activeTab === 'notes') title = 'Notas de estudio y etiquetas';
    brandBtn.textContent = title;
  }

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === state.activeTab);
  });

  const errBanner = document.getElementById('corpusErrorBanner');
  if (errBanner) {
    if (state.corpusError) {
      errBanner.textContent = state.corpusError;
      errBanner.hidden = false;
    } else {
      errBanner.hidden = true;
    }
  }
}

function renderAll() {
  updateTopBarAndNav();

  const tabContent = document.getElementById('tabContent');
  if (tabContent) {
    if (state.activeTab === 'home') renderHomeScreen(tabContent);
    else if (state.activeTab === 'interlinear') renderInterlinearScreen(tabContent);
    else if (state.activeTab === 'search') renderSearchScreen(tabContent);
    else if (state.activeTab === 'notes') renderNotesScreen(tabContent);
  }

  const isExpanded = window.innerWidth >= 840;
  const workspaceRow = document.querySelector('.workspace-row');
  const sidebar = document.getElementById('inspectorSidebar');
  const sheet = document.getElementById('inspectorSheet');
  const sheetContent = document.getElementById('inspectorSheetContent');

  const showSidebar = isExpanded && state.activeTab === 'interlinear' && !state.inspectorHiddenOnDesktop;
  if (workspaceRow) workspaceRow.classList.toggle('with-inspector', showSidebar);

  if (sidebar) {
    if (showSidebar) {
      sidebar.hidden = false;
      renderWordInspector(sidebar, { isSidebar: true });
    } else {
      sidebar.hidden = true;
      sidebar.innerHTML = '';
    }
  }

  if (sheet && sheetContent) {
    if (!isExpanded && state.showInspectorSheet && state.selectedWord) {
      sheet.hidden = false;
      renderWordInspector(sheetContent, { isSidebar: false });
    } else {
      sheet.hidden = true;
      sheetContent.innerHTML = '';
    }
  }

  const grammarSheet = document.getElementById('grammarSheet');
  if (grammarSheet) {
    renderGrammarSheet(grammarSheet);
  }
}

function bindShellEvents() {
  syncIcons();

  document.getElementById('brandBtn')?.addEventListener('click', () => {
    setState({ homeChosenBookId: null, homeChosenChapterKey: null });
    setActiveTab('home');
  });

  document.getElementById('themeBtn')?.addEventListener('click', toggleDarkMode);

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-tab');
      if (tab === 'home') {
        state.homeChosenBookId = null;
        state.homeChosenChapterKey = null;
      }
      setActiveTab(tab);
    });
  });

  document.querySelectorAll('[data-close-sheet]').forEach((el) => {
    el.addEventListener('click', () => setState({ showInspectorSheet: false }));
  });
  document.querySelectorAll('[data-close-dialog]').forEach((el) => {
    el.addEventListener('click', closeDialog);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const dialog = document.getElementById('dialogOverlay');
    if (dialog && !dialog.hidden) {
      closeDialog();
    } else if (state.showGrammarSheet) {
      setState({ showGrammarSheet: false });
    } else if (state.showInspectorSheet) {
      setState({ showInspectorSheet: false });
    }
  });

  window.addEventListener('popstate', () => {
    if (!state.verseReturnStack?.length) return;
    const target = returnToPreviousVerse({ toOrigin: false });
    if (target) {
      requestAnimationFrame(() => {
        if (target.interlinearMode === 'BATCH1') {
          document.querySelector(`[data-batch-verse="${target.verseKey}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }
  });

  let wasExpanded = window.innerWidth >= 840;
  window.addEventListener('resize', () => {
    const nowExpanded = window.innerWidth >= 840;
    if (nowExpanded !== wasExpanded) {
      wasExpanded = nowExpanded;
      renderAll();
    }
  });

  // PWA Install, Offline Manager & Service Worker
  const installBtn = document.getElementById('installBtn');
  const syncInstallButton = () => {
    if (!installBtn) return;
    const off = getOfflineState();
    if (off.isStandalone) {
      installBtn.hidden = true;
      return;
    }
    if (off.canPromptInstall || off.isIOSOrIPadOS) {
      installBtn.textContent = off.isIOSOrIPadOS && !off.canPromptInstall ? 'Instalar iPad' : 'Instalar';
      installBtn.hidden = false;
    } else {
      installBtn.hidden = true;
    }
  };

  installBtn?.addEventListener('click', async () => {
    const off = getOfflineState();
    if (off.canPromptInstall) {
      await triggerInstallPrompt();
      syncInstallButton();
      return;
    }
    // En Safari/iPadOS abrimos Inicio con la guía de instalación y descarga offline expandida
    setState({ homeChosenBookId: null, homeChosenChapterKey: null });
    setActiveTab('home');
    setTimeout(() => setOfflinePanelExpanded(true), 60);
  });

  initOfflinePwa({
    onInstallReady: syncInstallButton,
    onConnectivityChange: (isOnline) => {
      showToast(isOnline ? 'Conexión restablecida' : 'Modo sin conexión activo (usando caché local)');
    }
  }).then(syncInstallButton).catch(() => {});

  const isNativeCapacitor = Boolean(window.Capacitor?.isNativePlatform?.());
  if ('serviceWorker' in navigator && !isNativeCapacitor) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloadedForSw = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      const off = getOfflineState();
      // Nunca recargar a mitad de una descarga offline ni si ya estamos sin conexión
      if (hadController && !reloadedForSw && navigator.onLine && off.status !== 'downloading' && off.status !== 'updating') {
        reloadedForSw = true;
        window.location.reload();
      }
    });
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        if (navigator.onLine) reg.update().catch(() => {});
      })
      .catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', () => {
  bindShellEvents();
  subscribe(renderAll);
  renderAll();
  initializeApp();
});
