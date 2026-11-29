import { Link, useNavigate } from 'react-router-dom';
import { Shell } from '../../components/Shell';
import { AdminContact, Banner } from '../../components/bits';
import { Empty } from '../../components/ui';
import { useData, useMe } from '../../store';
import { useNow, useTitle } from '../../hooks';
import { addDays, mondayOf, shortDate, toLocal } from '../../domain/time';
import { recentActivity, topicProgress } from '../../domain/mastery';
import type { Session } from '../../domain/types';
import PosterDashboard, { type Actions } from './poster/Dashboard';
import type { Peserta, Sesi } from './poster/data';

export default function StudentHome() {
  useTitle('Dasbor');
  const me = useMe();
  const data = useData();
  const now = useNow();
  const s = data.settings;
  const mySeats = data.seats.filter((x) => x.student_id === me.id);
  const mine = data.sessions.filter((x) => mySeats.some((y) => y.session_id === x.id));
  const upcoming = mine.filter((x) => x.status === 'scheduled' && Date.parse(x.ends_at) > now).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const holds = mySeats.filter((x) => x.payment_status === 'pending' && upcoming.some((u) => u.id === x.session_id));
  const credits = data.credits.filter((c) => c.student_id === me.id && !c.used_session);
  const next = upcoming.find((x) => mySeats.find((y) => y.session_id === x.id)?.payment_status === 'paid');
  const enrolled = data.enrollments.filter((e) => e.student_id === me.id);

  const nav = useNavigate();
  const today = toLocal(now).date;
  const placeText = (x: Session) => x.place_kind === 'diskusi' ? 'Tempat dibahas lewat WA' : x.place_kind === 'offline' ? (x.place || 'Tatap muka') : 'Online';
  const toSesi = (x: Session): Sesi => ({
    kode: x.code, kuliah: data.courses.find((c) => c.id === x.course_id)?.title ?? '',
    topik: data.topics.find((t) => t.id === x.topic_id)?.title ?? 'Topik dibahas bersama mentor',
    mulai: x.starts_at, akhir: x.ends_at, mentor: data.profiles.find((p) => p.id === x.mentor_id)?.full_name ?? 'Mentor',
    jenis: x.mode === 'private' ? 'Private' : 'Kelas bersama', kursi: data.seats.filter((y) => y.session_id === x.id).length, tempat: placeText(x),
  });
  const done = data.sessions.filter((x) => x.status === 'done' && mySeats.some((y) => y.session_id === x.id));
  const weeks = Array.from({ length: 8 }, (_, i) => mondayOf(addDays(today, -7 * (7 - i))));
  const poster: Peserta = {
    nama: me.full_name.split(' ')[0], tanggal: new Date(now).toISOString(),
    sesi: next ? toSesi(next) : null,
    tagihan: holds.map((h) => {
      const x = data.sessions.find((y) => y.id === h.session_id)!;
      return { kode: x.code, nama: data.courses.find((c) => c.id === x.course_id)?.title ?? '', status: h.proof_path ? 'Dicek' : 'Bayar', rupiah: x.mode === 'private' ? s.price_private : s.price_group };
    }),
    kelas: enrolled.filter((e) => e.status === 'active').map((e) => {
      const c = data.courses.find((x) => x.id === e.course_id);
      const ss = mine.filter((x) => x.course_id === e.course_id && x.status !== 'cancelled');
      return { kode: c?.code ?? '', nama: c?.title ?? '', semester: c?.semester ?? 0, href: `/kelas/${e.course_id}`,
        hariIni: ss.filter((x) => toLocal(x.starts_at).date === today).length,
        materi: data.materials.filter((m) => m.course_id === e.course_id && m.status === 'approved' && (!m.student_id || m.student_id === me.id)).length };
    }),
    topik: topicProgress(data, me.id).filter((p) => p.last != null).map((p) => ({ nama: p.topic.title, nilai: Math.round(p.last!) })),
    nilai: recentActivity(data, me.id, 100).filter((r) => r.seat.posttest_score != null).reverse().slice(-12).map((r) => ({ label: r.session.code, nilai: Math.round(r.seat.posttest_score!) })),
    minggu: weeks.map((w) => ({ label: shortDate(w), nilai: done.filter((x) => { const d = toLocal(x.starts_at).date; return d >= w && d < addDays(w, 7); }).length })),
  };
  const sessOf = (k: Sesi) => data.sessions.find((x) => x.code === k.kode)!;
  const aksi: Actions = {
    booking: () => nav('/booking'),
    kontak: () => window.open(`https://wa.me/${s.admin_whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent('Halo admin IE.Academie, saya mau bertanya.')}`, '_blank', 'noopener'),
    masuk: (k) => { const x = sessOf(k); if (x.place_kind === 'online' && /^https?:/.test(x.place)) window.open(x.place, '_blank', 'noopener'); else nav(`/sesi/${x.id}`); },
    pretest: (k) => { const x = sessOf(k); const url = x.pretest_url || data.topics.find((t) => t.id === x.topic_id)?.pretest_url; if (url) window.open(url, '_blank', 'noopener'); else nav(`/sesi/${x.id}`); },
    detail: (k) => nav(`/sesi/${sessOf(k).id}`),
    bayar: (t) => nav(`/sesi/${data.sessions.find((x) => x.code === t.kode)!.id}`),
  };

  return (
    <Shell title="Dasbor">
      {credits.length > 0 && (
        <Banner tone="ok" icon="star" title={`Kamu punya ${credits.length} kredit sesi`} action={<Link className="btn sm" to="/booking">Pakai sekarang</Link>}>
          Kredit terpakai otomatis saat kamu booking sesi berikutnya, tanpa perlu bayar lagi.
        </Banner>
      )}

      {enrolled.length === 0 ? (
        <div className="card">
          <Empty title="Mata kuliahmu belum dipasang" action={<AdminContact settings={s} compact text={`Halo admin IE.Academie, saya ${me.full_name}. Mohon dipasangkan mata kuliah saya.`} />}>
            Admin perlu memasang mata kuliah yang kamu ambil sebelum kamu bisa booking. Kabari admin mata kuliahnya lewat WhatsApp.
          </Empty>
        </div>
      ) : (
        <PosterDashboard data={poster} aksi={aksi} />
      )}
    </Shell>
  );
}
