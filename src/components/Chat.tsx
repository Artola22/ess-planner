import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { isSameDay, parseISO } from 'date-fns';
import { Lock, MessagesSquare, Send, Users } from 'lucide-react';
import { useStore } from '../store/useStore';
import { studentById, tutorById } from '../data/catalog';
import { tx, useFmt } from '../lib/format';
import type { ChatChannel, ChatMessage } from '../types';
import { EmptyState, Segmented, inputClass } from './ui';

type Party = 'student' | 'family' | 'tutor';

/** Mensajes sin leer de una conversación para quien la mira */
export function unreadCount(messages: ChatMessage[], lastRead: Record<string, string>, reader: string, me: Party, studentId: string, channel: ChatChannel) {
  const since = lastRead[`${reader}|${studentId}|${channel}`] ?? '';
  return messages.filter((m) => m.studentId === studentId && m.channel === channel && m.from !== me && m.createdAt > since).length;
}

export function useUnread(reader: string, me: Party, studentId: string, channels: ChatChannel[]) {
  const messages = useStore((s) => s.messages);
  const lastRead = useStore((s) => s.lastRead);
  return channels.reduce((acc, c) => acc + unreadCount(messages, lastRead, reader, me, studentId, c), 0);
}

/** Conversación de un alumno. Grupo: alumno, familia y tutor. Privado: alumno y tutor. */
export function ChatView({ studentId, me, reader, initialChannel = 'group', compact }: { studentId: string; me: Party; reader: string; initialChannel?: ChatChannel; compact?: boolean }) {
  const { t } = useTranslation();
  const fmt = useFmt();
  const student = studentById(studentId);
  const tutor = tutorById(student.tutorId);
  const all = useStore((s) => s.messages);
  const lastRead = useStore((s) => s.lastRead);
  const send = useStore((s) => s.sendMessage);
  const markRead = useStore((s) => s.markChannelRead);
  const channels: ChatChannel[] = me === 'family' ? ['group'] : ['group', 'tutor'];
  const [channel, setChannel] = useState<ChatChannel>(channels.includes(initialChannel) ? initialChannel : 'group');
  const [text, setText] = useState('');
  const listRef = useRef<HTMLOListElement>(null);
  const msgs = all.filter((m) => m.studentId === studentId && m.channel === channel);

  useEffect(() => {
    markRead(reader, studentId, channel);
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [reader, studentId, channel, msgs.length, markRead]);

  useEffect(() => {
    if (me !== "family") setChannel(initialChannel);
  }, [initialChannel, me]);

  const name = (from: Party) => (from === 'student' ? student.firstName : from === 'family' ? t('roles.familyOf', { name: student.firstName }) : tutor.name);
  const members = channel === 'group' ? t('chat.groupMembers', { student: student.firstName, tutor: tutor.name.split(' ')[0] }) : t('chat.privateMembers', { student: student.firstName, tutor: tutor.name.split(' ')[0] });

  const submit = () => {
    if (!text.trim()) return;
    send({ studentId, channel, from: me, text: text.trim() });
    setText('');
  };

  return (
    <section className="flex flex-col overflow-hidden rounded-foto border border-linea bg-blanco">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-linea px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-pastilla bg-grafito-900 text-marfil">
            {channel === 'group' ? <Users aria-hidden className="size-5" /> : <Lock aria-hidden className="size-5" />}
          </span>
          <div>
            <p className="font-titular text-[15px] font-extrabold text-grafito-900">{channel === 'group' ? t('chat.group') : t('chat.private', { tutor: tutor.name.split(' ')[0] })}</p>
            <p className="text-micro text-grafito-500">{members}</p>
          </div>
        </div>
        {channels.length > 1 && (
          <Segmented
            label={t('chat.title')}
            value={channel}
            onChange={setChannel}
            options={channels.map((c) => {
              const n = unreadCount(all, lastRead, reader, me, studentId, c);
              return { value: c, label: `${c === 'group' ? t('chat.groupShort') : t('chat.privateShort')}${n && c !== channel ? ` (${n})` : ''}` };
            })}
          />
        )}
      </header>
      <ol ref={listRef} aria-live="polite" className={clsx('flex flex-col gap-2 overflow-y-auto bg-marfil px-4 py-4', compact ? 'h-[360px]' : 'h-[min(60vh,520px)]')}>
        {msgs.length === 0 && <li className="m-auto"><EmptyState icon={MessagesSquare} title={t('chat.empty')} hint={t('chat.emptyHint')} /></li>}
        {msgs.map((m, i) => {
          const mine = m.from === me;
          const d = parseISO(m.createdAt);
          const newDay = i === 0 || !isSameDay(parseISO(msgs[i - 1].createdAt), d);
          return (
            <li key={m.id} className="flex flex-col">
              {newDay && <p className="my-2 self-center rounded-pastilla bg-marfil-200 px-3 py-0.5 font-titular text-[11px] font-bold text-grafito-500">{fmt.relativeDay(d)}</p>}
              <div className={clsx('max-w-[82%] rounded-panel px-3.5 py-2', mine ? 'self-end rounded-br-[4px] bg-grafito-900 text-marfil' : 'self-start rounded-bl-[4px] border border-linea bg-blanco text-grafito-900')}>
                {!mine && <p className={clsx('font-titular text-[12px] font-bold', m.from === 'tutor' ? 'text-coral-600' : m.from === 'family' ? 'text-grafito' : 'text-status-approved-fg')}>{name(m.from)}</p>}
                <p className="whitespace-pre-wrap text-[14.5px] leading-snug">{tx(t, m.text)}</p>
                <p className={clsx('mt-0.5 text-right text-[11px]', mine ? 'text-marfil/70' : 'text-grafito-500')}>{fmt.time(d)}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <form
        className="flex items-end gap-2 border-t border-linea p-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label htmlFor={`chat-${studentId}-${channel}`} className="sr-only">{t('chat.write')}</label>
        <textarea
          id={`chat-${studentId}-${channel}`}
          rows={1}
          className={`${inputClass} max-h-32 min-h-[44px] resize-none`}
          value={text}
          placeholder={t('chat.placeholder')}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <button type="submit" disabled={!text.trim()} aria-label={t('chat.send')} className="grid size-11 shrink-0 place-items-center rounded-boton bg-coral-600 text-marfil hover:bg-coral-700 disabled:opacity-40">
          <Send aria-hidden className="size-5" />
        </button>
      </form>
    </section>
  );
}
