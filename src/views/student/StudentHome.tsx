import { Link } from 'react-router-dom';
import { Shell } from '../../components/Shell';
import { Icon } from '../../components/Icon';
import { AdminContact, Banner, DashHero } from '../../components/bits';
import { Empty } from '../../components/ui';
import { useData, useMe } from '../../store';
import { PlaceInfo } from '../../components/place';
import { useNow, useTitle } from '../../hooks';
import { longDate, timeOf, toLocal, until } from '../../domain/time';
import { MODE_LABEL } from '../../domain/types';
import { StudentDashboard } from './Dashboard';
import { CourseCard } from './Classroom';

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

  return (
    <Shell title="Dasbor">
      <DashHero name={me.full_name.split(' ')[0]} sub="Ruang belajarmu: sesi, kelas, dan nilai per topik."
        action={enrolled.length > 0 ? <Link className="btn primary" to="/booking"><Icon name="plus" />Booking sesi</Link> : undefined} />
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
        <>
          <div className="grid g-main">
            <div className="sess-card">
              <small className="sess-k">Sesi berikutnya</small>
              {next ? (() => {
                const topic = data.topics.find((t) => t.id === next.topic_id);
                const mentor = data.profiles.find((p) => p.id === next.mentor_id);
                const pre = next.pretest_url || topic?.pretest_url;
                return (
                  <>
                    <h2>{data.courses.find((c) => c.id === next.course_id)?.title}</h2>
                    <p>{topic ? `${topic.title} · ` : ''}{longDate(toLocal(next.starts_at).date)}, {timeOf(next.starts_at)}–{timeOf(next.ends_at)} WIB · {MODE_LABEL[next.mode]} · {mentor?.full_name}</p>
                    <div className="row wrap">
                      <span className="pill brand"><Icon name="clock" size={12} />{Date.parse(next.starts_at) <= now ? 'Sedang berlangsung' : until(next.starts_at, now)}</span>
                      <PlaceInfo s={next} compact />
                      {pre && <a className="btn sm ghost-light" href={pre} target="_blank" rel="noreferrer">Pretest</a>}
                      <Link to={`/sesi/${next.id}`} className="btn sm ghost-light">Detail</Link>
                    </div>
                  </>
                );
              })() : <><h2>Belum ada sesi</h2><p>Pilih jam dari mentor mata kuliahmu.</p><div><Link className="btn primary sm" to="/booking">Booking sekarang</Link></div></>}
              {upcoming.length > 1 && <Link to="/sesi" className="sess-more">{upcoming.length - 1} sesi lain terjadwal →</Link>}
            </div>
            <div className="card stack sm">
              <div className="h-card">Pembayaran</div>
              {holds.length === 0 ? <p className="small muted">Semua pembayaran beres.</p> : holds.map((h) => {
                const sess = data.sessions.find((x) => x.id === h.session_id)!;
                const c = data.courses.find((x) => x.id === sess.course_id);
                return (
                  <Link key={h.session_id} to={`/sesi/${sess.id}`} className="bill">
                    <span><b>{sess.code}</b> · {c?.code}<span className="tiny muted">{h.proof_path ? 'Bukti sedang dicek admin' : `Upload bukti sebelum ${h.hold_expires_at ? timeOf(h.hold_expires_at) + ' WIB' : 'batas waktu'}`}</span></span>
                    <span className={`pill ${h.proof_path ? 'info' : 'warn'}`}>{h.proof_path ? 'Dicek' : 'Bayar'}</span>
                  </Link>
                );
              })}
              <AdminContact settings={s} compact />
            </div>
          </div>
          <section className="stack sm" aria-labelledby="kelasku">
            <div className="row between"><h2 id="kelasku" className="h-section">Kelasku</h2><Link to="/kelas" className="small">Semua kelas</Link></div>
            <div className="class-grid">{enrolled.filter((e) => e.status === 'active').map((e) => <CourseCard key={e.course_id} courseId={e.course_id} data={data} me={me} />)}</div>
          </section>
          <StudentDashboard data={data} studentId={me.id} self />
        </>
      )}
    </Shell>
  );
}
