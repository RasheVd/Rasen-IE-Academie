import { Kosong, Kursi, Salam, jam, rupiah, waktu } from "./Bagian";
import type { MentorData, MentorAksi, Sesi } from "./data-mentor-admin";

function PosterMengajar({ s, aksi }: { s: Sesi | null; aksi: MentorAksi }) {
  return (
    <section className="poster">
      <div className="cetak" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="isi">
        <small className="pita">Sesi mengajar berikutnya</small>
        {s ? (
          <>
            <h2>{s.kuliah}</h2>
            <p>{s.topik}</p>
            <div className="waktu">
              {jam(s.mulai)}–{jam(s.akhir)} <small>WIB</small>
            </div>
            <p>{waktu(s.mulai, { dateStyle: "full" })}</p>
            <p>
              {s.jenis} · {s.tempat ?? "Tempat belum ditentukan"}
            </p>
            <Kursi s={s} />
            <details className="daftar" open>
              <summary>Peserta dan pembayaran</summary>
              {s.peserta.length ? (
                s.peserta.map((p) => (
                  <div className="baris" key={p.id}>
                    <span>{p.nama}</span>
                    <b>{p.bayar}</b>
                  </div>
                ))
              ) : (
                <p>Belum ada peserta terdaftar.</p>
              )}
            </details>
            <div className="aksi">
              <button className="merah" onClick={() => aksi.siap(s.id)}>
                Konfirmasi siap mengajar
              </button>
              <button onClick={() => aksi.tautan(s.id)}>
                Isi link pretest/posttest
              </button>
              <button onClick={() => aksi.detail(s.id)}>Detail</button>
            </div>
          </>
        ) : (
          <>
            <h2>Belum ada sesi.</h2>
            <p>Atur jam mengajar agar peserta bisa memilih slot.</p>
            <button onClick={aksi.jam}>Atur jam mengajar</button>
          </>
        )}
      </div>
    </section>
  );
}
export default function MentorDashboard({
  data,
  aksi,
}: {
  data: MentorData;
  aksi: MentorAksi;
}) {
  const { hak, siswa, slot } = data,
    terisi = slot.filter((s) => s.terisi).length;
  return (
    <div className="ie">
      <Salam nama={data.nama} tanggal={data.tanggal}>
        <button onClick={aksi.kalender}>Buka kalender</button>
        <button className="gelap" onClick={aksi.jam}>
          Atur jam mengajar
        </button>
      </Salam>
      <div className="utama">
        <PosterMengajar s={data.berikut} aksi={aksi} />
        <section className="struk">
          <h2>Perlu tindakan</h2>
          {data.tugas.map((t) => (
            <div className="tagih" key={t.id}>
              <strong>{t.judul}</strong>
              <p>{t.keterangan}</p>
              <button onClick={() => aksi.tugas(t.id)}>{t.tombol}</button>
            </div>
          ))}
          {!data.tugas.length && (
            <Kosong
              judul="Semua beres."
              isi="Tidak ada tugas mengajar yang tertunda."
            />
          )}
        </section>
      </div>
      <div className="grafik">
        <section className="graf">
          <h2>Agenda 7 hari</h2>
          {data.agenda.map((s) => (
            <div className="tagih" key={s.id}>
              <small>
                {waktu(s.mulai, {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}{" "}
                · {jam(s.mulai)} WIB
              </small>
              <strong>{s.kuliah}</strong>
              <Kursi s={s} />
            </div>
          ))}
          {!data.agenda.length && (
            <Kosong
              judul="Agenda terbuka."
              isi="Belum ada sesi untuk tujuh hari ke depan."
            />
          )}
        </section>
        <section className="graf">
          <h2>Jam mengajar minggu ini</h2>
          {slot.length ? (
            <>
              <p>
                {terisi} slot terisi · {slot.length - terisi} slot kosong
              </p>
              {slot.map((s) => (
                <div className="tagih" key={s.id}>
                  <strong>
                    {waktu(s.mulai, { weekday: "long" })} · {jam(s.mulai)}–
                    {jam(s.akhir)} WIB
                  </strong>
                  <p>
                    {s.jenis} · {s.tempat} · {s.terisi ? "Terisi" : "Terbuka"}
                  </p>
                </div>
              ))}
            </>
          ) : (
            <Kosong
              judul="Belum ada slot."
              isi="Tambahkan waktu melalui Atur jam mengajar."
            />
          )}
        </section>
      </div>
      <div className="grafik">
        <section className="graf">
          <h2>Hak mentor bulan ini</h2>
          {hak ? (
            <>
              <b className="nomor">{rupiah(hak.total)}</b>
              <p>70% dari harga sesi · {hak.sesi} sesi terlaksana</p>
              <strong>Transfer · {hak.transfer}</strong>
            </>
          ) : (
            <Kosong
              judul="Rekap belum tersedia."
              isi="Hak mentor dicatat dari sesi terlaksana."
            />
          )}
        </section>
        <section className="graf">
          <h2>Peserta saya</h2>
          {siswa ? (
            <>
              <p>
                <b className="nomor">{siswa.aktif}</b> peserta aktif
              </p>
              <p>
                Rata-rata kenaikan pretest ke posttest ·{" "}
                <b>
                  {siswa.kenaikan === null
                    ? "Belum ada pasangan nilai"
                    : siswa.kenaikan.toLocaleString("id-ID") + " poin"}
                </b>
              </p>
              <p>
                Paling sering perlu konsultasi ·{" "}
                <b>{siswa.konsultasi ?? "Belum ada topik"}</b>
              </p>
            </>
          ) : (
            <Kosong
              judul="Belum ada peserta."
              isi="Progres akan muncul setelah sesi dinilai."
            />
          )}
        </section>
      </div>
    </div>
  );
}
