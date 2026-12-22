import { esc, ICONS, showToast } from './utils.js';
import {
  getOfflineState,
  subscribeOfflineState,
  formatBytesEs,
  downloadAllOfflineResources,
  pauseOfflineDownload,
  verifyOfflineResources,
  updateOfflineContent,
  triggerInstallPrompt,
  applyPendingSwUpdate
} from './offline-pwa.js';

let panelExpanded = false;
let subscribed = false;

export function setOfflinePanelExpanded(open) {
  panelExpanded = Boolean(open);
  const el = document.querySelector('[data-offline-panel-root]');
  if (el) {
    renderOfflinePanel(el);
    if (panelExpanded) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }
}

function getStatusMeta(s) {
  if (s.isReady && s.status === 'ready') {
    return {
      label: 'APLICACIÓN LISTA PARA USO OFFLINE',
      shortLabel: 'Lista offline',
      badgeClass: 'supported',
      dotClass: 'ok'
    };
  }
  switch (s.status) {
    case 'downloading':
      return {
        label: `Descargando (${s.percent}%)`,
        shortLabel: `Descargando ${s.percent}%`,
        badgeClass: 'possible',
        dotClass: 'warn'
      };
    case 'verifying':
      return {
        label: 'Verificando integridad…',
        shortLabel: 'Verificando…',
        badgeClass: 'possible',
        dotClass: 'warn'
      };
    case 'updating':
      return {
        label: 'Actualizando contenido…',
        shortLabel: 'Actualizando…',
        badgeClass: 'possible',
        dotClass: 'warn'
      };
    case 'paused':
      return {
        label: 'Descarga pausada / interrumpida',
        shortLabel: `Pausada (${s.percent}%)`,
        badgeClass: 'indeterminate',
        dotClass: 'warn'
      };
    case 'incomplete':
      return {
        label: 'Descarga incompleta',
        shortLabel: `Pendiente (${s.pendingFiles})`,
        badgeClass: 'indeterminate',
        dotClass: 'warn'
      };
    case 'error':
      return {
        label: 'Error en almacenamiento offline',
        shortLabel: 'Revisar offline',
        badgeClass: 'discarded',
        dotClass: 'warn'
      };
    default:
      return {
        label: 'Pendiente de descarga',
        shortLabel: 'Sin descargar',
        badgeClass: 'indeterminate',
        dotClass: 'warn'
      };
  }
}

function formatDateTimeEs(ms) {
  if (!ms) return 'Nunca';
  try {
    return new Date(ms).toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return 'Registrado';
  }
}

function buildPanelHtml(s) {
  const meta = getStatusMeta(s);
  const busy = s.status === 'downloading' || s.status === 'verifying' || s.status === 'updating';
  const showInstallIPadGuide = !s.isStandalone && s.isIOSOrIPadOS;
  const connLabel = s.online ? 'En línea' : 'Sin conexión (modo avión / offline)';
  const storedLabel = s.totalBytes
    ? `${formatBytesEs(s.storedBytes)} / ${formatBytesEs(s.totalBytes)}`
    : formatBytesEs(s.storedBytes);
  const persistedLabel = s.persisted === true
    ? 'Protegido (persistente)'
    : s.persisted === false
      ? 'Estándar del navegador'
      : 'No informado por Safari';
  const quotaLabel = s.storageQuotaBytes
    ? `${formatBytesEs(s.storageUsageBytes || 0)} usados de ${formatBytesEs(s.storageQuotaBytes)}`
    : 'Consultable al descargar';

  const subtitle = s.isReady
    ? `${s.downloadedFiles}/${s.totalFiles} archivos verificados · ${formatBytesEs(s.storedBytes)}`
    : s.totalFiles
      ? `${s.downloadedFiles}/${s.totalFiles} archivos (${s.percent}%) · Faltan ${s.pendingFiles}`
      : 'Prepara la aplicación y todos los diccionarios para usarlos sin Internet en iPad';

  return `
    <div class="scholar-card compact offline-panel-card" style="margin-top:8px">
      <button type="button" class="accordion-trigger" data-offline-toggle aria-expanded="${panelExpanded ? 'true' : 'false'}">
        <div style="min-width:0;flex:1">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="offline-dot ${meta.dotClass}" aria-hidden="true"></span>
            <span class="accordion-title" style="letter-spacing:0.2px">DESCARGA Y ALMACENAMIENTO OFFLINE</span>
            <span class="offline-badge ${meta.badgeClass}">${esc(meta.shortLabel)}</span>
          </div>
          <div class="accordion-subtitle">${esc(subtitle)}</div>
        </div>
        <span>${panelExpanded ? ICONS.expandLess : ICONS.expandMore}</span>
      </button>

      ${panelExpanded ? `
        <div class="accordion-body" style="gap:10px">
          ${s.isReady ? `
            <div class="offline-ready-banner">
              <span style="display:inline-flex;flex-shrink:0">${ICONS.check}</span>
              <div>
                <strong style="display:block;font-size:13px">APLICACIÓN LISTA PARA USO OFFLINE</strong>
                <span style="font-size:12px">Todos los textos bíblicos, hebreo, LXX, NT, diccionarios Strong, reglas y fuentes están verificados en este dispositivo.</span>
              </div>
            </div>
          ` : `
            <div class="subtle-box">
              <strong style="font-size:12px;color:var(--text-primary)">Estado: ${esc(meta.label)}</strong>
              <span style="font-size:12px;color:var(--text-secondary)">${esc(s.statusMessage)}</span>
            </div>
          `}

          <div class="offline-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s.percent}">
            <div class="offline-progress-fill ${s.isReady ? 'ready' : ''}" style="width:${s.percent}%"></div>
          </div>

          ${busy && s.currentFile ? `
            <div class="mono-font muted" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
              ${s.status === 'verifying' ? 'Verificando' : 'Descargando'}: ${esc(s.currentFile)}
            </div>
          ` : ''}

          ${s.errorMessage ? `
            <div class="error-banner" style="margin-top:0">${esc(s.errorMessage)}</div>
          ` : ''}

          <div class="subtle-box" style="gap:5px">
            <div class="kv-row"><span>Estado de conexión</span><span>${esc(connLabel)}</span></div>
            <div class="kv-row"><span>Estado de descarga</span><span>${esc(meta.label)}</span></div>
            <div class="kv-row"><span>Porcentaje descargado</span><span>${s.percent}%</span></div>
            <div class="kv-row"><span>Archivos descargados</span><span>${s.downloadedFiles}</span></div>
            <div class="kv-row"><span>Archivos pendientes</span><span>${s.pendingFiles}${s.corruptFiles ? ` (${s.corruptFiles} por reparar)` : ''}</span></div>
            <div class="kv-row"><span>Tamaño almacenado</span><span>${esc(storedLabel)}</span></div>
            <div class="kv-row"><span>Almacenamiento del dispositivo</span><span>${esc(quotaLabel)}</span></div>
            <div class="kv-row"><span>Persistencia</span><span>${esc(persistedLabel)}</span></div>
            <div class="kv-row"><span>Service Worker</span><span>${s.swControlling ? 'Activo y controlando' : (s.swRegistered ? 'Registrado (recarga para activar)' : 'Pendiente de registro')}</span></div>
            <div class="kv-row"><span>Última verificación</span><span>${esc(formatDateTimeEs(s.lastVerifiedAt))}</span></div>
          </div>

          <div class="flow-row" style="gap:8px">
            ${s.status === 'downloading' ? `
              <button type="button" class="btn-outlined" data-offline-pause>
                <span>PAUSAR DESCARGA</span>
              </button>
            ` : `
              <button type="button" class="btn-primary" data-offline-download ${busy || !s.online ? 'disabled' : ''}>
                ${ICONS.download}
                <span>DESCARGAR TODOS LOS RECURSOS</span>
              </button>
            `}
            <button type="button" class="btn-outlined" data-offline-verify ${busy ? 'disabled' : ''}>
              ${ICONS.check}
              <span>VERIFICAR ARCHIVOS</span>
            </button>
            <button type="button" class="btn-outlined" data-offline-update ${busy || !s.online ? 'disabled' : ''}>
              ${ICONS.refresh}
              <span>ACTUALIZAR CONTENIDO</span>
            </button>
          </div>

          ${s.swUpdateReady ? `
            <div class="info-banner">
              <span>Hay una nueva versión del código de la aplicación lista para activarse (sin borrar tus datos ni tu corpus).</span>
              <button type="button" class="pill-btn active" data-offline-apply-sw>Activar ahora</button>
            </div>
          ` : ''}

          ${(s.missingSample?.length || s.corruptSample?.length) ? `
            <div class="alert-tertiary-box">
              <strong>Ejemplos pendientes / por reparar:</strong>
              <div class="mono-font" style="font-size:11px;margin-top:4px;word-break:break-word">
                ${esc([...(s.corruptSample || []), ...(s.missingSample || [])].slice(0, 6).join(', '))}
              </div>
            </div>
          ` : ''}

          ${s.canPromptInstall && !s.isStandalone ? `
            <div class="primary-box">
              <strong style="font-size:12px;color:var(--on-primary-container)">Instalar como aplicación independiente</strong>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <span style="font-size:12px;color:var(--text-secondary)">Ábrela directamente desde la pantalla de inicio sin barras del navegador.</span>
                <button type="button" class="btn-primary" data-offline-install style="min-height:36px;padding:6px 12px">Instalar aplicación</button>
              </div>
            </div>
          ` : ''}

          ${showInstallIPadGuide ? `
            <div class="primary-box">
              <strong style="font-size:12px;color:var(--on-primary-container)">Cómo instalar en iPad (Safari)</strong>
              <ol style="margin:2px 0 0 18px;padding:0;font-size:12px;line-height:19px;color:var(--text-primary)">
                <li>Pulsa el botón <strong>Compartir</strong> (cuadrado con flecha hacia arriba) en la barra de Safari.</li>
                <li>Desplázate y toca <strong>Añadir a pantalla de inicio</strong>.</li>
                <li>Abre <strong>Biblia IP</strong> desde el icono nuevo en tu iPad.</li>
                <li>Entra aquí y pulsa <strong>DESCARGAR TODOS LOS RECURSOS</strong> con Wi-Fi antes de usarla en modo avión.</li>
              </ol>
            </div>
          ` : ''}

          <div class="muted" style="font-size:11px;line-height:16px">
            <strong>Aviso para iPadOS:</strong> Safari puede limpiar datos temporales si el dispositivo se queda sin espacio o permanece semanas sin abrirse. Usar la app instalada en la pantalla de inicio ayuda a proteger el caché; respalda periódicamente tus notas desde la pestaña <strong>Notas → Exportar</strong>. Los corpus ya precompilados (14 biblias paralelas) se almacenan de forma compacta en <code>parallel_books</code> para ahorrar espacio sin perder ninguna versión.
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

function bindPanelEvents(root) {
  root.querySelector('[data-offline-toggle]')?.addEventListener('click', () => {
    panelExpanded = !panelExpanded;
    renderOfflinePanel(root);
  });

  root.querySelector('[data-offline-download]')?.addEventListener('click', async () => {
    panelExpanded = true;
    const res = await downloadAllOfflineResources();
    if (res.isReady) {
      showToast('Aplicación lista para uso offline');
    }
  });

  root.querySelector('[data-offline-pause]')?.addEventListener('click', () => {
    pauseOfflineDownload();
    showToast('Descarga pausada');
  });

  root.querySelector('[data-offline-verify]')?.addEventListener('click', async () => {
    const res = await verifyOfflineResources({ silent: false });
    showToast(res.isReady ? 'Verificación completa: lista offline' : `Faltan ${res.pendingFiles} archivo(s)`);
  });

  root.querySelector('[data-offline-update]')?.addEventListener('click', async () => {
    const res = await updateOfflineContent();
    if (res.isReady) showToast('Contenido verificado y actualizado');
  });

  root.querySelector('[data-offline-apply-sw]')?.addEventListener('click', () => {
    applyPendingSwUpdate();
  });

  root.querySelector('[data-offline-install]')?.addEventListener('click', () => {
    triggerInstallPrompt();
  });
}

export function renderOfflinePanel(root) {
  if (!root) return;
  if (!subscribed) {
    subscribed = true;
    subscribeOfflineState(() => {
      const liveRoot = document.querySelector('[data-offline-panel-root]');
      if (liveRoot) {
        liveRoot.innerHTML = buildPanelHtml(getOfflineState());
        bindPanelEvents(liveRoot);
      }
    });
  }
  root.innerHTML = buildPanelHtml(getOfflineState());
  bindPanelEvents(root);
}
