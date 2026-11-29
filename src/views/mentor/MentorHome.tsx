import { useNavigate } from 'react-router-dom';
import { Shell } from '../../components/Shell';
import { GoogleBanner } from '../../components/google';
import { Banner, useAction } from '../../components/bits';
import { markReady, useData, useMe } from '../../store';
import { useNow, useTitle } from '../../hooks';
import { earnings } from '../../domain/money';
import { ruleValidOn } from '../../domain/slots';
import { addDays, fromLocal, mondayOf, toLocal, weekdayOf } from '../../domain/time';
import { PLACE_LABEL, type Data, type Session } from '../../domain/types';
import MentorDashboard from '../staff/MentorDashboard';
import type { Item, MentorData, Sesi, Slot } from '../staff/data-mentor-admin';

/** Sesi asli ke bentuk poster (dipakai juga oleh beranda admin). */
export function toSesi(data: Data, x: Session): Sesi {
  return {
    id: x.id, kuliah: data.courses.find((c) => c.id === x.course_id)?.title ?? '',
    topik: data.topics.find((t) => t.id === x.topic_id)?.title ?? 'Topik dibahas bersama mentor',
    mulai: x.starts_at, akhir: x.ends_at, jenis: x.mode === 'private' ? 'Private' : 'Kelas bersama',
    tempat: x.place_kind === 'diskusi' ? 'Tempat dibahas lewat WA' : x.place ? `${PLACE_LABEL[x.place_kind]} · ${x.place}` : x.place_kind === 'offline' ? null : 'Online',
    mentor: data.profiles.find((p) => p.id === x.mentor_id)?.full_name ?? 'Mentor',
    peserta: data.seats.filter((y) => y.session_id === x.id).map((y) => ({
      id: y.student_id, nama: data.profiles.find((p) => p.id === y.student_id)?.full_name ?? 'Peserta', bayar: y.payment_status === 'paid' ? 'Lunas' : 'Menunggu',
    })),
  };
}

export default function MentorHome() {
  useTitle('Beranda');
  const me = useMe();
  const data = useData();
  const now = useNow();
  const nav = useNavigate();
  const { run } = useAction();
  const st = data.settings;
  const mine = data.sessions.filter((s) => s.mentor_id === me.id && s.status !== 'cancelled').sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const upcoming = mine.filter((s) => s.status === 'scheduled' && Date.parse(s.ends_at) > now);
  const approved = data.mentorCourses.filter((x) => x.mentor_id === me.id && x.status === 'approved');
  const today = toLocal(now).date;
  const code = (s: Session) => `${s.code} · ${data.courses.find((c) => c.id === s.course_id)?.title ?? ''}`;
  const paid = (s: Session) => data.seats.some((x) => x.session_id === s.id && x.payment_status === 'paid');
  const soon = (s: Session, h: number) => Date.parse(s.starts_at) - now < h * 3_600_000;

  // Tugas: id = "<jenis>:<sesi>" supaya tombol tahu harus ke mana.
  const tugas: Item[] = [
    ...mine.filter((s) => s.status === 'scheduled' && Date.parse(s.ends_at) <= now).map((s) => ({ id: `lap:${s.id}`, judul: 'Lengkapi laporan sesi', keterangan: code(s), tombol: 'Isi laporan' })),
    ...upcoming.filter((s) => paid(s) && soon(s, 48) && !s.mentor_ready_at).map((s) => ({ id: `siap:${s.id}`, judul: 'Konfirmasi siap mengajar', keterangan: code(s), tombol: 'Konfirmasi' })),
    ...upcoming.filter((s) => soon(s, 48) && !(s.pretest_url || data.topics.find((t) => t.id === s.topic_id)?.pretest_url)).map((s) => ({ id: `tes:${s.id}`, judul: 'Link pretest belum ada', keterangan: code(s), tombol: 'Isi link' })),
    ...upcoming.filter((s) => soon(s, 48) && s.place_kind !== 'diskusi' && !s.place).map((s) => ({ id: `lok:${s.id}`, judul: 'Tentukan tempat sesi', keterangan: code(s), tombol: 'Atur tempat' })),
  ];

  // Jam mengajar minggu ini: satu baris per pola per hari, terisi bila ada sesi di dalamnya.
  const week = mondayOf(today);
  const slot: Slot[] = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(week, i);
    if (data.exceptions.some((e) => e.mentor_id === me.id && d >= e.starts_on && d <= e.ends_on)) continue;
    for (const r of data.rules.filter((x) => x.mentor_id === me.id && x.active && x.weekday === weekdayOf(d) && ruleValidOn(x, d))) {
      const a = fromLocal(d, r.start_min).getTime(), b = fromLocal(d, r.end_min).getTime();
      slot.push({
        id: `${r.id}:${d}`, mulai: new Date(a).toISOString(), akhir: new Date(b).toISOString(),
        jenis: r.modes === 'private' ? 'Private' : 'Kelas bersama',
        tempat: r.place_kind === 'diskusi' ? 'Bahas lewat WA' : PLACE_LABEL[r.place_kind],
        terisi: mine.some((s) => Date.parse(s.starts_at) < b && Date.parse(s.ends_at) > a),
      });
    }
  }
  slot.sort((x, y) => x.mulai.localeCompare(y.mulai));

  const month = earnings(data, me.id).find((e) => e.month === today.slice(0, 7));
  const seats = data.seats.filter((x) => mine.some((s) => s.id === x.session_id));
  const pairs = seats.filter((x) => x.pretest_score != null && x.posttest_score != null);
  const weak = new Map<string, number>();
  for (const x of seats) {
    if (x.posttest_score == null || x.posttest_score >= st.threshold_need_help) continue;
    const t = data.topics.find((tt) => tt.id === mine.find((s) => s.id === x.session_id)?.topic_id)?.title;
    if (t) weak.set(t, (weak.get(t) ?? 0) + 1);
  }
  const students = new Set(seats.filter((x) => upcoming.some((s) => s.id === x.session_id) || Date.parse(mine.find((s) => s.id === x.session_id)!.starts_at) > now - 60 * 864e5).map((x) => x.student_id));

  const poster: MentorData = {
    nama: me.full_name.split(' ')[0], tanggal: new Date(now).toISOString(),
    berikut: upcoming[0] ? toSesi(data, upcoming[0]) : null,
    tugas, slot,
    agenda: upcoming.filter((s) => toLocal(s.starts_at).date < addDays(today, 7)).map((s) => toSesi(data, s)),
    hak: month ? { total: month.amount, sesi: month.sessions.length, transfer: month.paid >= month.amount ? 'Sudah' : 'Belum' } : null,
    siswa: students.size ? {
      aktif: students.size,
      kenaikan: pairs.length ? Math.round(pairs.reduce((a, x) => a + (x.posttest_score! - x.pretest_score!), 0) / pairs.length * 10) / 10 : null,
      konsultasi: [...weak.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    } : null,
  };

  return (
    <Shell title="Beranda">
      <GoogleBanner />
      {approved.length === 0 && (
        <Banner tone="warn" icon="layers" title="Pilih mata kuliah yang kamu ajar" action={<button className="btn primary sm" onClick={() => nav('/ketersediaan')}>Atur sekarang</button>}>
          Peserta hanya melihat mentor yang mata kuliahnya sudah disetujui admin.
        </Banner>
      )}
      <MentorDashboard data={poster} aksi={{
        kalender: () => nav('/jadwal'),
        jam: () => nav('/ketersediaan'),
        siap: (id) => run('ready', () => markReady(id), 'Tercatat: kamu siap mengajar.'),
        tautan: (id) => nav(`/sesi/${id}`),
        detail: (id) => nav(`/sesi/${id}`),
        tugas: (id) => {
          const [jenis, sid] = id.split(':');
          if (jenis === 'siap') run('ready', () => markReady(sid), 'Tercatat: kamu siap mengajar.');
          else nav(`/sesi/${sid}`);
        },
      }} />
    </Shell>
  );
}
