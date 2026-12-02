import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, CalendarDays, DoorOpen, FileBarChart, FolderOpen, HeartPulse, MessagesSquare } from 'lucide-react';
import { useStore } from '../store/useStore';
import { SPORT_IMAGE, fullName, studentById } from '../data/catalog';
import { Avatar } from '../components/common';
import { PillNav } from '../components/ui';
import { StaffCalendar } from './TutorHome';
import { WellbeingTrend, wellbeingAlerts } from '../components/Wellbeing';
import { TermReport } from '../components/Report';
import { DocsFolder } from '../components/Documents';
import { ChatView, useUnread } from '../components/Chat';
import { PermissionList } from '../components/Permissions';

export type FileSection = 'calendar' | 'wellbeing' | 'report' | 'documents' | 'messages' | 'permissions';

/** Ficha de un alumno para su tutor: todo lo de ese alumno en un solo sitio */
export function StudentFile({ studentId, tutorId, onBack, initial = 'calendar' }: { studentId: string; tutorId: string; onBack: () => void; initial?: FileSection }) {
  const { t } = useTranslation();
  const student = studentById(studentId);
  const [section, setSection] = useState<FileSection>(initial);
  const reader = `tutor:${tutorId}`;
  const unread = useUnread(reader, 'tutor', studentId, ['group', 'tutor']);
  const alerts = wellbeingAlerts(useStore((s) => s.wellbeing).filter((w) => w.studentId === studentId));
  const students = [student];

  return (
    <section aria-labelledby="file-title" className="flex flex-col gap-6">
      <div className="on-dark relative overflow-hidden rounded-foto bg-grafito-900 text-marfil">
        <img src={SPORT_IMAGE[student.sport]} alt="" aria-hidden className="absolute inset-0 size-full object-cover opacity-40" />
        <div className="relative flex flex-wrap items-center gap-4 px-5 py-5">
          <button type="button" onClick={onBack} aria-label={t('file.back')} className="grid size-10 place-items-center rounded-pastilla bg-velo-suave text-marfil hover:bg-velo">
            <ArrowLeft aria-hidden className="size-5" />
          </button>
          <Avatar student={student} size="lg" className="ring-2 ring-marfil" />
          <div className="min-w-0">
            <h2 id="file-title" className="font-titular text-titular-l font-extrabold text-marfil">{fullName(student)}</h2>
            <p className="text-[14px] text-marfil/85">
              {t('tutor.age', { age: student.age })} · {t(`sports.${student.sport}`)} · {t(`schools.${student.schoolKey}`)} · {student.residence ? t('tutor.residenceYes') : t('tutor.residenceNo')}
            </p>
          </div>
        </div>
      </div>
      <PillNav
        label={t('file.sections')}
        value={section}
        onChange={setSection}
        items={[
          { value: 'calendar', label: t('nav.calendar'), icon: CalendarDays },
          { value: 'wellbeing', label: t('nav.wellbeing'), icon: HeartPulse, badge: alerts.length },
          { value: 'report', label: t('nav.report'), icon: FileBarChart },
          { value: 'documents', label: t('nav.documents'), icon: FolderOpen },
          { value: 'messages', label: t('nav.messages'), icon: MessagesSquare, badge: unread },
          { value: 'permissions', label: t('nav.permissions'), icon: DoorOpen },
        ]}
      />
      {section === 'calendar' && <StaffCalendar key={studentId} students={students} by="tutor" initialStudent={studentId} />}
      {section === 'wellbeing' && (
        <div>
          <h3 className="mb-1 font-titular text-titular-l font-extrabold tracking-titular text-grafito-900">{t('wellbeing.trendTitle')}</h3>
          <p className="mb-4 text-grafito-500">{t('wellbeing.trendSub', { name: student.firstName })}</p>
          <div className="rounded-foto border border-linea bg-blanco p-5"><WellbeingTrend studentId={studentId} /></div>
        </div>
      )}
      {section === 'report' && <TermReport studentId={studentId} editable />}
      {section === 'documents' && <DocsFolder studentId={studentId} viewer="tutor" />}
      {section === 'messages' && <ChatView studentId={studentId} me="tutor" reader={reader} />}
      {section === 'permissions' && <PermissionList studentId={studentId} viewer="tutor" />}
    </section>
  );
}
