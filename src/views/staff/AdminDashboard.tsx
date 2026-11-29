import { Batang, Kosong, Kursi, Salam, jam, rupiah, waktu } from "./Bagian";
import type { AdminData, AdminAksi } from "./data-mentor-admin";

function AntreanTindakan({
  items,
  aksi,
}: {
  items: AdminData["antrean"];
  aksi: AdminAksi;
}) {
  return (
    <section className="poster antre">
      <small className="pita">Perlu keputusan</small>
      <h2>Antrean tindakan</h2>
      {items.map((t) => (
        <div key={t.id} className="tagih">
          <small>{t.jenis}</small>
          <strong>{t.judul}</strong>
          <p>{t.keterangan}</p>
          <div className="aksi">
            {t.jenis === "Bukti bayar" ? (
              <>
                <button className="merah" onClick={() => aksi.konfirmasi(t.id)}>
                  Konfirmasi
                </button>
                <button onClick={() => aksi.tolak(t.id)}>Tolak</button>
              </>
            ) : (
              <button onClick={() => aksi.tinjau(t.id)}>{t.tombol}</button>
            )}
          </div>
        </div>
      ))}
      {!items.length && (
        <Kosong
          judul="Antrean tuntas."
          isi="Semua permintaan telah ditangani."
        />
      )}
    </section>
  );
}
export default function AdminDashboard({
  data,
  aksi,
}: {
  data: AdminData;
  aksi: AdminAksi;
}) {
  const k = data.angka,
    g = data.integrasi;
  const angka = [
    ["Peserta aktif", k.peserta],
    ["Mentor aktif", k.mentor],
    ["Sesi minggu ini", k.sesi],
    ["Pemasukan bulan ini", rupiah(k.masuk)],
    ["Bukti bayar menunggu", k.bukti],
  ] as const;
  return (
    <div className="ie">
      <Salam nama={data.nama} tanggal={data.tanggal}>
        <button className="gelap" onClick={aksi.undang}>
          Undang orang
        </button>
        <button onClick={aksi.kalender}>Kalender induk</button>
        <button onClick={aksi.pusat}>Pusat data</button>
      </Salam>
      <dl className="metrik">
        {angka.map(([label, val]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{val}</dd>
          </div>
        ))}
      </dl>
      <div className="utama">
        <AntreanTindakan items={data.antrean} aksi={aksi} />
        <section className="struk">
          <h2>Kesehatan sistem</h2>
          {data.alarm.map((a) => (
            <div className="tagih" key={a.id}>
              <span
                className={
                  "tanda " +
                  { Penting: "penuh", "Perlu dicek": "cek", Info: "info" }[
                    a.tingkat
                  ]
                }
              >
                {a.tingkat}
              </span>
              <strong>
                {a.judul} · {a.jumlah}
              </strong>
              <button
                aria-label={"Buka " + a.judul}
                onClick={() => aksi.buka(a.id)}
              >
                Buka
              </button>
            </div>
          ))}
          {!data.alarm.length && (
            <Kosong judul="Sistem tenang." isi="Tidak ada peringatan aktif." />
          )}
        </section>
      </div>
      <div className="grafik">
        <section className="graf">
          <h2>Sesi hari ini</h2>
          {data.hariIni.map((s) => (
            <div key={s.id} className="tagih">
              <small>
                {jam(s.mulai)} WIB · {s.id}
              </small>
              <strong>
                {s.kuliah} · {s.mentor}
              </strong>
              <Kursi s={s} />
              <p>
                {s.peserta.filter((p) => p.bayar === "Lunas").length} lunas ·{" "}
                {s.peserta.filter((p) => p.bayar === "Menunggu").length}{" "}
                menunggu
              </p>
            </div>
          ))}
          {!data.hariIni.length && (
            <Kosong
              judul="Hari ini kosong."
              isi="Lihat sesi berikutnya di Kalender induk."
            />
          )}
        </section>
        <section className="graf">
          <h2>Integrasi</h2>
          {g ? (
            <>
              <p>
                <b className="nomor">{g.akun}</b> akun Google Calendar
                tersambung
              </p>
              <p>
                Mentor belum tersambung · {g.belum.join(", ") || "Tidak ada"}
              </p>
              <p>
                Jadwal otomatis · <b>{g.otomatis}</b>
              </p>
              <p>
                Sinkron terakhir ·{" "}
                {g.sinkron
                  ? waktu(g.sinkron, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }) + " WIB"
                  : "Belum pernah"}
              </p>
            </>
          ) : (
            <Kosong
              judul="Menunggu status."
              isi="Status kalender dan penjadwalan belum tersedia."
            />
          )}
        </section>
      </div>
      <div className="grafik">
        <Batang
          judul="Pemasukan 6 bulan"
          uang
          items={data.pemasukan.slice(-6)}
        />
        <Batang judul="Sesi selesai 8 minggu" items={data.minggu.slice(-8)} />
      </div>
    </div>
  );
}
