import { useState } from 'react';
import { Copy, Check, Share2, X } from 'lucide-react';
import { useLang, translateReason } from '@/lib/i18n';
import { startRoom } from '@/lib/liveRoomApi';
import { appUrl } from '@/lib/appUrl';
import { generateGuestToken, initGuestSlots, listGuestSlots } from '@/lib/guestApi';
import { isGuest } from '@/lib/authStore';
import { notify } from '@/lib/feedback';
import Fleuron from '@/components/ornaments/Fleuron';
import BrassButton from '@/components/ornaments/BrassButton';

export default function LiveRoomLobby({ room, sessionId, currentUserId }) {
  const { t, lang } = useLang();
  const isHost = room.session?.host_user_id === currentUserId;
  const canStart = isHost && room.participants.length >= 2;
  const joinCode = room.session?.join_code;
  const [copied, setCopied] = useState(false);
  const [inviteUrl, setInviteUrl] = useState(null);
  const [inviteNotice, setInviteNotice] = useState(null);
  const [inviteError, setInviteError] = useState(null);
  const [inviteLoading, setInviteLoading] = useState(false);

  async function onStart() {
    try { await startRoom(sessionId); }
    catch (err) { notify.error(translateReason(t, err.message) || err); }
  }

  async function copyCode() {
    if (!joinCode) return;
    try {
      await navigator.clipboard.writeText(joinCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      notify.error(lang === 'en' ? 'Could not copy.' : 'Хуулж чадсангүй.');
    }
  }

  async function shareLink() {
    if (!joinCode) return;
    try {
      setInviteLoading(true);
      setInviteError(null);
      setInviteNotice(null);

      const roomPath = `/games/quotes/live/${joinCode}`;
      let url = appUrl(roomPath);
      let noticeKey = 'live.invite.loginRequired';

      if (!isGuest()) {
        await initGuestSlots();
        const { slots = [] } = await listGuestSlots();
        const freeSlot = slots.find((slot) => !slot.auth_user_id);
        if (freeSlot) {
          const invite = await generateGuestToken(freeSlot.slot_idx);
          const token = new URL(invite.url).searchParams.get('token');
          if (!token) throw new Error('invalid_guest_invite');
          url = appUrl(
            `/guest/join?token=${encodeURIComponent(token)}&next=${encodeURIComponent(roomPath)}`,
          );
          noticeKey = 'live.invite.guestCreated';
        } else {
          noticeKey = 'live.invite.noGuestSlots';
        }
      } else {
        noticeKey = 'live.invite.guestCannotCreate';
      }
      setInviteUrl(url);
      setInviteNotice(t(noticeKey));
    } catch (err) {
      setInviteError(translateReason(t, err.message) || t('live.invite.createFailed'));
    } finally {
      setInviteLoading(false);
    }
  }

  async function copyInvite() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setInviteError(t('live.invite.copyFailed'));
    }
  }

  async function shareInvite() {
    if (!inviteUrl) return;
    const title = lang === 'en' ? 'Join my quote duel' : 'Миний тоглоомд нэгдээрэй';
    try {
      if (navigator.share) {
        await navigator.share({ title, text: title, url: inviteUrl });
      } else {
        await copyInvite();
      }
    } catch (err) {
      if (err?.name !== 'AbortError') setInviteError(t('live.invite.shareFailed'));
    }
  }

  return (
    <div className="min-h-screen bg-ink contour-bg px-6 py-10">
      <div className="max-w-xl mx-auto text-center space-y-6">
        <Fleuron size={48} className="mx-auto opacity-80" />
        <h1 className="font-display text-3xl text-ivory">{t('live.lobby.joinCode')}</h1>

        <div className="flex items-center justify-center gap-3">
          <div className="font-display tracking-[0.3em] text-5xl text-brass">{joinCode}</div>
          <button
            onClick={copyCode}
            className="w-10 h-10 flex items-center justify-center border border-brass/40 hover:border-brass text-brass transition-colors"
            aria-label={lang === 'en' ? 'Copy code' : 'Кодыг хуулах'}
            title={lang === 'en' ? 'Copy code' : 'Кодыг хуулах'}
          >
            {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
          </button>
          <button
            onClick={shareLink}
            disabled={inviteLoading}
            className="w-10 h-10 flex items-center justify-center border border-brass/40 hover:border-brass text-brass transition-colors"
            aria-label={lang === 'en' ? 'Create share link' : 'Хуваалцах холбоос үүсгэх'}
            title={lang === 'en' ? 'Create share link' : 'Хуваалцах холбоос үүсгэх'}
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>

        {inviteUrl && (
          <div className="space-y-3 border-y border-brass/25 py-4 text-left">
            <div className="flex items-start justify-between gap-3">
              <p className="font-prose italic text-sm text-ivory/70">{inviteNotice}</p>
              <button
                type="button"
                onClick={() => { setInviteUrl(null); setInviteNotice(null); }}
                aria-label={lang === 'en' ? 'Close invite link' : 'Холбоос хаах'}
                className="text-brass/70 hover:text-brass"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              readOnly
              value={inviteUrl}
              aria-label={lang === 'en' ? 'Invitation link' : 'Урилгын холбоос'}
              className="w-full min-w-0 bg-black/30 border border-brass/35 px-3 py-2 text-xs text-ivory/80"
              onFocus={(event) => event.target.select()}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={copyInvite}
                className="inline-flex items-center gap-2 border border-brass/50 px-3 py-2 text-xs text-brass"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? t('live.invite.copied') : t('live.invite.copy')}
              </button>
              <button
                type="button"
                onClick={shareInvite}
                className="inline-flex items-center gap-2 border border-brass/50 px-3 py-2 text-xs text-brass"
              >
                <Share2 className="h-4 w-4" />
                {t('live.invite.share')}
              </button>
            </div>
          </div>
        )}
        {inviteError && <p role="alert" className="text-sm text-seal">{inviteError}</p>}

        <RosterBadge eligibleFigIds={room.session?.eligible_fig_ids} t={t} />

        <div className="space-y-2">
          <p className="font-meta text-[10px] tracking-[0.3em] uppercase text-brass/70">
            {t('live.lobby.players')} ({room.participants.length}/{room.session?.player_cap ?? 8})
          </p>
          <ul className="space-y-1">
            {room.participants.map((p) => (
              <li key={p.user_id} className="font-display text-ivory">
                {p.username ?? p.user_id.slice(0, 8)}
                {p.user_id === room.session?.host_user_id && (
                  <span className="ml-2 text-brass text-xs">★ host</span>
                )}
              </li>
            ))}
          </ul>
        </div>

        {isHost ? (
          <div className="space-y-2">
            <BrassButton variant="primary" size="md" onClick={onStart} disabled={!canStart}>
              {t('live.lobby.start')}
            </BrassButton>
            {!canStart && (
              <p className="font-meta text-[10px] tracking-[0.22em] uppercase text-brass/60">
                {lang === 'en'
                  ? 'Waiting for at least one more player…'
                  : 'Дор хаяж нэг тоглогч хүлээж байна…'}
              </p>
            )}
          </div>
        ) : (
          <p className="font-prose italic text-ivory/70">{t('live.lobby.waitingForHost')}</p>
        )}
      </div>
    </div>
  );
}

function RosterBadge({ eligibleFigIds, t }) {
  if (eligibleFigIds && eligibleFigIds.length > 0) {
    return (
      <span
        className="font-meta text-[10px] tracking-[0.28em] uppercase px-2 py-0.5 rounded inline-block"
        style={{ border: '1px solid rgba(201,168,76,0.6)', color: '#c9a84c' }}
      >
        {t('live.lobby.rosterFigures')} · {eligibleFigIds.length}
      </span>
    );
  }
  return (
    <span
      className="font-meta text-[10px] tracking-[0.28em] uppercase px-2 py-0.5 rounded inline-block opacity-80"
      style={{ border: '1px dashed rgba(201,168,76,0.5)', color: '#c9a84c' }}
      title={t('live.lobby.allFiguresHint')}
    >
      {t('live.lobby.allFigures')}
    </span>
  );
}
