import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Download,
  Smartphone,
  Share,
  PlusSquare,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Wifi,
  FileDown,
} from 'lucide-react';
import { sound } from '../../services/soundEffects';
import { generateQrMatrix } from '../../utils/qrCodeSvg';
import { NavDownloadCartoonIcon } from './BrazilianCartoonIcons';
import { useI18n } from '../../i18n';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function resolveMobileTestUrl(): string {
  if (typeof window === 'undefined') {
    return typeof __CARAMELO_LAN_URL__ !== 'undefined'
      ? `${__CARAMELO_LAN_URL__}/`
      : 'http://localhost:3000/';
  }
  const { hostname, protocol, port, origin } = window.location;
  const isLoopback =
    hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
  if (isLoopback && typeof __CARAMELO_LAN_URL__ !== 'undefined' && __CARAMELO_LAN_URL__) {
    const cleanLan = __CARAMELO_LAN_URL__.replace(/\/+$/, '');
    return port ? `${cleanLan.replace(/:\d+$/, '')}:${port}/` : `${cleanLan}/`;
  }
  return origin ? `${origin}/` : `${protocol}//${hostname}/`;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({ isOpen, onClose }) => {
  const { tr } = useI18n();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [installStatus, setInstallStatus] = useState<'idle' | 'installing' | 'installed'>('idle');
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadedLauncher, setDownloadedLauncher] = useState(false);

  const mobileUrl = useMemo(() => resolveMobileTestUrl(), [isOpen]);
  const qrMatrix = useMemo(() => generateQrMatrix(mobileUrl), [mobileUrl]);

  useEffect(() => {
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice =
      /iphone|ipad|ipod/.test(userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIsIOS(isIosDevice);

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setInstallStatus('installed');
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    sound.playClick();
    if (!deferredPrompt) return;
    setInstallStatus('installing');
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstallStatus('installed');
        setDeferredPrompt(null);
      } else {
        setInstallStatus('idle');
      }
    } catch {
      setInstallStatus('idle');
    }
  };

  const handleCopyMobileLink = async () => {
    sound.playClick();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(mobileUrl);
      } else {
        const input = document.createElement('input');
        input.value = mobileUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleShareToPhone = async () => {
    sound.playClick();
    if (navigator.share) {
      try {
        await navigator.share({
          title: tr('Caramelo Run 3D — Teste no Celular!'),
          text: tr('Vem correr com o Caramelo no Rio! Abra no Chrome/Safari do celular:'),
          url: mobileUrl,
        });
        return;
      } catch {}
    }
    const waText = encodeURIComponent(`🐾 ${tr('Caramelo Run 3D no Celular!')}\n${tr('Abra no Chrome/Safari (mesmo Wi-Fi):')}\n${mobileUrl}`);
    window.open(`https://wa.me/?text=${waText}`, '_blank', 'noopener,noreferrer');
  };

  /**
   * Gera e baixa um arquivo real WebApp Launcher (.html) pronto para abrir no celular
   * com viewport mobile e link direto para o servidor / app PWA.
   */
  const handleDownloadMobileLauncher = () => {
    sound.playWin();
    const safeUrl = mobileUrl.replace(/"/g, '&quot;');
    const launcherHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="theme-color" content="#064e3b" />
  <title>Caramelo Run 3D — Atalho Mobile</title>
  <style>
    body { margin:0; font-family: system-ui, -apple-system, sans-serif; background: linear-gradient(160deg,#022c22,#064e3b,#042f2e); color:#fff; min-height:100vh; display:flex; align-items:center; justify-content:center; padding:20px; text-align:center; }
    .card { max-width:420px; width:100%; background:rgba(4,24,14,.92); border:2px solid #facc15; border-radius:24px; padding:24px; box-shadow:0 16px 40px rgba(0,0,0,.55); }
    h1 { font-size:24px; margin:0 0 8px; color:#fde047; }
    p { font-size:14px; color:#d1fae5; line-height:1.5; }
    .btn { display:block; margin:18px 0 12px; padding:14px 18px; border-radius:16px; background:linear-gradient(180deg,#facc15,#d97706); color:#140702; font-weight:900; text-decoration:none; font-size:16px; }
    code { display:block; background:#02160c; padding:10px; border-radius:10px; color:#6ee7b7; word-break:break-all; font-size:13px; border:1px solid rgba(16,185,129,.4); }
  </style>
</head>
<body>
  <div class="card">
    <h1>🐾 Caramelo Run 3D</h1>
    <p>Conecte seu celular no mesmo Wi-Fi do PC e toque no botão abaixo para abrir o jogo em tela cheia:</p>
    <a class="btn" href="${safeUrl}">JOGAR CARAMELO RUN AGORA</a>
    <code>${safeUrl}</code>
    <p style="font-size:12px;opacity:.85;margin-top:14px">Dica: No Chrome (⋮ &gt; Instalar app) ou Safari (Compartilhar &gt; Tela de Início) você fixa o ícone direto no celular!</p>
  </div>
</body>
</html>`;

    const blob = new Blob([launcherHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Caramelo-Run-Mobile.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setDownloadedLauncher(true);
    setTimeout(() => setDownloadedLauncher(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-xl rio-emerald-board rounded-[28px] shadow-2xl overflow-hidden text-white max-h-[92vh] overflow-y-auto">
        {/* Cabeçalho Brasileiro */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-[#064e3b] via-[#047857] to-[#065f46] border-b border-amber-400/35 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 border-2 border-[#140702] shadow-[0_3px_0_#78350f] flex items-center justify-center flex-shrink-0">
              <NavDownloadCartoonIcon className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-black text-white uppercase tracking-wide flex items-center gap-2">
                <span>{tr('Baixar & Testar no Celular')}</span>
              </h2>
              <p className="text-emerald-100/90 text-xs font-semibold">
                {tr('App Mobile Instalável (PWA) • Link Direto Wi-Fi • QR Code')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label={tr('Fechar janela mobile')}
            className="w-9 h-9 rounded-full bg-red-500 hover:bg-red-400 border-2 border-[#140702] flex items-center justify-center text-white cursor-pointer flex-shrink-0"
          >
            <X className="w-5 h-5 stroke-[3]" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Bloco Principal: QR Code + Link Direto para Testar no Celular */}
          <div className="rio-emerald-card p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-4 items-center">
            <div className="mx-auto sm:mx-0 p-2.5 bg-white rounded-2xl border-2 border-amber-400 shadow-lg flex-shrink-0">
              <svg
                viewBox={`0 0 ${qrMatrix.length + 4} ${qrMatrix.length + 4}`}
                className="w-32 h-32 block"
                role="img"
                aria-label={`${tr('QR Code para abrir')} ${mobileUrl}`}
              >
                <rect width={qrMatrix.length + 4} height={qrMatrix.length + 4} fill="#ffffff" />
                {qrMatrix.map((row, r) =>
                  row.map((dark, c) =>
                    dark ? (
                      <rect
                        key={`${r}-${c}`}
                        x={c + 2}
                        y={r + 2}
                        width={1}
                        height={1}
                        fill="#052e16"
                      />
                    ) : null,
                  ),
                )}
              </svg>
            </div>

            <div className="space-y-2.5 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-black uppercase text-emerald-200">
                <Wifi className="w-3.5 h-3.5 text-amber-300" />
                {tr('Link para Testar no Seu Celular')}
              </div>

              <div className="p-2.5 rounded-xl bg-[#03190c] border border-amber-400/50 font-mono text-xs sm:text-sm font-black text-amber-300 break-all select-all">
                {mobileUrl}
              </div>

              <p className="text-[11px] text-emerald-100/85 leading-snug">
                {tr('Aponte a câmera do celular para o QR Code ou abra esse link no Chrome / Safari')}{' '}
                <strong className="text-amber-300">{tr('(conectado no mesmo Wi-Fi do PC)')}</strong>.
              </p>

              <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                <button
                  type="button"
                  onClick={handleCopyMobileLink}
                  className="rio-cta-gold px-3 py-2 rounded-xl font-black text-xs uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedLink ? tr('Link Copiado!') : tr('Copiar Link')}
                </button>

                <button
                  type="button"
                  onClick={handleShareToPhone}
                  className="rio-cta-green px-3 py-2 rounded-xl font-black text-xs uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  {tr('Enviar p/ Celular')}
                </button>
              </div>
            </div>
          </div>

          {/* Ações de Download / Instalação Mobile */}
          <div className="space-y-2.5">
            {isStandalone || installStatus === 'installed' ? (
              <div className="p-3.5 rounded-2xl bg-emerald-500/20 border-2 border-emerald-400 flex items-center gap-3 text-emerald-100">
                <CheckCircle2 className="w-6 h-6 text-emerald-300 flex-shrink-0" />
                <div className="text-xs sm:text-sm font-bold">
                  {tr('O Caramelo Run 3D já está instalado no seu aparelho! Toque no ícone na tela inicial para jogar.')}
                </div>
              </div>
            ) : deferredPrompt ? (
              <button
                type="button"
                onClick={handleInstallClick}
                disabled={installStatus === 'installing'}
                className="rio-cta-green w-full py-3.5 px-5 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-lg animate-pulse"
              >
                <Download className="w-5 h-5" />
                {installStatus === 'installing'
                  ? tr('Instalando App Mobile...')
                  : tr('Instalar App Agora no Dispositivo (1 Clique)')}
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleDownloadMobileLauncher}
              className="rio-cta-gold w-full py-3 px-4 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer"
            >
              {downloadedLauncher ? <CheckCircle2 className="w-5 h-5" /> : <FileDown className="w-5 h-5" />}
              {downloadedLauncher
                ? tr('Atalho Mobile Baixado (Caramelo-Run-Mobile.html)!')
                : tr('Baixar Atalho Mobile WebApp (.html)')}
            </button>
            <p className="text-[11px] text-center text-emerald-100/75">
              {tr('O arquivo')} <code className="text-amber-300">Caramelo-Run-Mobile.html</code> {tr('abre direto o jogo no navegador do celular e orienta a fixação na tela inicial.')}
            </p>
          </div>

          {/* Guias Passo-a-Passo Android & iPhone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className={`rio-emerald-card p-3.5 rounded-2xl space-y-2 ${!isIOS ? 'border-amber-300/70' : ''}`}>
              <div className="flex items-center gap-2 text-emerald-300 font-black text-xs uppercase">
                <Smartphone className="w-4 h-4 text-amber-300" />
                <span>Android (Chrome / Edge)</span>
              </div>
              <ol className="space-y-1.5 text-[11px] text-emerald-100/90 leading-snug">
                <li><strong>1.</strong> {tr('Abra o link ou QR Code acima no Google Chrome.')}</li>
                <li><strong>2.</strong> {tr('Toque nos 3 pontinhos (⋮) no canto superior direito.')}</li>
                <li><strong>3.</strong> {tr('Toque em Instalar aplicativo ou Adicionar à tela inicial!')}</li>
              </ol>
            </div>

            <div className={`rio-emerald-card p-3.5 rounded-2xl space-y-2 ${isIOS ? 'border-amber-300/70' : ''}`}>
              <div className="flex items-center gap-2 text-cyan-300 font-black text-xs uppercase">
                <Smartphone className="w-4 h-4 text-amber-300" />
                <span>iPhone / iPad (Safari)</span>
              </div>
              <ol className="space-y-1.5 text-[11px] text-emerald-100/90 leading-snug">
                <li><strong>1.</strong> {tr('Abra o link no navegador Safari.')}</li>
                <li className="flex items-center gap-1 flex-wrap">
                  <span><strong>2.</strong> {tr('Toque em Compartilhar')}</span>
                  <Share className="w-3.5 h-3.5 text-cyan-300 inline" />
                  <span>{tr('na barra inferior.')}</span>
                </li>
                <li className="flex items-center gap-1 flex-wrap">
                  <span><strong>3.</strong> {tr('Escolha Tela de Início')}</span>
                  <PlusSquare className="w-3.5 h-3.5 text-amber-300 inline" />
                  <span>{tr('e toque Adicionar!')}</span>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
