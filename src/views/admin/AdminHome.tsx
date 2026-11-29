import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shell } from '../../components/Shell';
import { GoogleBanner } from '../../components/google';
import { useAction } from '../../components/bits';
import { confirmPayment, healthCheck, integrations, useData, useMe, type HealthIssue, type Integrations } from '../../store';
import { useNow, useTitle } from '../../hooks';
import { addDays, mondayOf, monthKey, shortDate, toLocal } from '../../domain/time';
import AdminDashboard from '../staff/AdminDashboard';
import type { AdminData, Alarm, Antrean } from '../staff/data-mentor-admin';
import { toSesi } from '../mentor/MentorHome';

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const TINGKAT = { bad: 'Penting', warn: 'Perlu dicek', info: 'Info' } as const;

export default function AdminHome() {
  useTitle('Beranda');
  const me = useMe();
  const data = useData();
  const now = useNow();
  const nav = useNavigate();
  const { run } = useAction();
  const s = data.settings;
  const [health, setHealth] = useState<HealthIssue[] | null>(null);
  const [integ, setInteg] = useState<Integrations | null>(null);
  useEffect(() => { healthCheck().then(setHealth).catch(() => setHealth(null)); integrations().then(setInteg).catch(() => setInteg(null)); }, [data]);

  const today = toLocal(now).date;
  const week = mondayOf(today);
  const name = (id: string) => data.profiles.find((p) => p.id === id)?.full_name ?? '';
  const course = (id: string) => data.courses.find((c) => c.id === id)?.title ?? '';
  const price = (mode: string) => (mode === 'private' ? s.price_private : s.price_group);

  // Antrean: id = "<jenis>:<kunci>" supaya tombol tahu harus ke mana.
  const antrean: Antrean[] = [
    ...data.seats.filter((x) => x.payment_status === 'pending' && x.proof_path).map((x) => {
      const ss = data.sessions.find((y) => y.id === x.session_id)!;
      return { id: `bayar:${x.session_id}:${x.student_id}`, jenis: 'Bukti bayar' as const, judul: `Transfer ${name(x.student_id)}`, keterangan: `${ss.code} · Rp${price(ss.mode).toLocaleString('id-ID')}`, tombol: 'Konfirmasi' };
    }),
    ...data.mentorCourses.filter((m) => m.status === 'pending').map((m) => ({ id: `mk:${m.mentor_id}`, jenis: 'Persetujuan mata kuliah' as const, judul: `${name(m.mentor_id)} · ${course(m.course_id)}`, keterangan: 'Permintaan akses mengajar', tombol: 'Tinjau' })),
    ...data.sessions.filter((x) => x.status === 'scheduled' && Date.parse(x.ends_at) + 864e5 < now).map((x) => ({ id: `lap:${x.id}`, jenis: 'Laporan terlambat' as const, judul: course(x.course_id), keterangan: `${x.code} · ${name(x.mentor_id)}`, tombol: 'Buka laporan' })),
    ...data.materials.filter((m) => m.status === 'pending').map((m) => ({ id: `mat:${m.id}`, jenis: 'Tinjauan materi' as const, judul: m.title, keterangan: course(m.course_id), tombol: 'Tinjau materi' })),
  ];
  const alarm: Alarm[] = (health ?? []).map((h) => ({ id: h.key, tingkat: TINGKAT[h.level], judul: h.title, jumlah: h.count }));

  const paidSeats = data.seats.filter((x) => x.payment_status === 'paid' && x.paid_via !== 'credit');
  const revenueIn = (m: string) => paidSeats.reduce((a, x) => {
    const ss = data.sessions.find((y) => y.id === x.session_id);
    return ss && monthKey(ss.starts_at) === m ? a + price(ss.mode) : a;
  }, 0);
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1 - (5 - i), 1)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`; });
  const weeks = Array.from({ length: 8 }, (_, i) => mondayOf(addDays(today, -7 * (7 - i))));
  const done = data.sessions.filter((x) => x.status === 'done');
  const gcalJob = integ?.jobs.find((j) => j.name === 'academie-gcal');

  const poster: AdminData = {
    nama: me.full_name.split(' ')[0], tanggal: new Date(now).toISOString(),
    angka: {
      peserta: data.profiles.filter((p) => p.role === 'student' && p.active).length,
      mentor: data.profiles.filter((p) => p.role === 'mentor' && p.active).length,
      sesi: data.sessions.filter((x) => x.status !== 'cancelled' && toLocal(x.starts_at).date >= week && toLocal(x.starts_at).date < addDays(week, 7)).length,
      masuk: revenueIn(monthKey(new Date(now))),
      bukti: data.seats.filter((x) => x.payment_status === 'pending' && x.proof_path).length,
    },
    antrean, alarm,
    hariIni: data.sessions.filter((x) => x.status !== 'cancelled' && toLocal(x.starts_at).date === today).map((x) => ({ ...toSesi(data, x), id: x.code })),
    integrasi: integ ? {
      akun: integ.google.length, belum: integ.mentors_without_google,
      otomatis: gcalJob && (gcalJob.last_status === 'failed' || !gcalJob.active) ? 'Gagal' : 'Berjalan', sinkron: integ.last_sync,
    } : null,
    pemasukan: months.map((m) => ({ label: BULAN[+m.slice(5) - 1], nilai: revenueIn(m) })),
    minggu: weeks.map((w) => ({ label: shortDate(w), nilai: done.filter((x) => { const d = toLocal(x.starts_at).date; return d >= w && d < addDays(w, 7); }).length })),
  };

  return (
    <Shell title="Beranda">
      <GoogleBanner />
      <AdminDashboard data={poster} aksi={{
        undang: () => nav('/peserta?undang=1'),
        kalender: () => nav('/kalender'),
        pusat: () => nav('/data'),
        konfirmasi: (id) => { const [, sid, stu] = id.split(':'); run('ok', () => confirmPayment(sid, stu), 'Pembayaran dikonfirmasi.'); },
        tolak: () => nav('/pembayaran'),
        tinjau: (id) => {
          const [jenis, key] = id.split(':');
          nav(jenis === 'mk' ? '/mentor' : jenis === 'lap' ? `/sesi/${key}` : jenis === 'mat' ? '/materi' : '/pembayaran');
        },
        buka: (id) => {
          const h = health?.find((x) => x.key === id);
          if (h?.items[0]?.link && h.items.length === 1) nav(h.items[0].link); else nav('/data');
        },
      }} />
    </Shell>
  );
}
