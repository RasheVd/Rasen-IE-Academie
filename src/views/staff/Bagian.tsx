/* Bagian bersama dasbor mentor dan admin. Rancangan ChatGPT, dipasang ke IE.Academie. */
import type { ReactNode } from "react";
import type { Sesi, Titik } from "./data-mentor-admin";
import "../student/poster/poster.css";
import "./mentor-admin.css";

export const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
export const waktu = (iso: string, opsi: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("id-ID", {
    ...opsi,
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
export const jam = (iso: string) =>
  waktu(iso, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export function Salam({
  nama,
  tanggal,
  children,
}: {
  nama: string;
  tanggal: string;
  children: ReactNode;
}) {
  return (
    <header className="salam">
      <div>
        <small>{waktu(tanggal, { dateStyle: "full" })}</small>
        <h1>
          Halo, {nama}
          <em>!</em>
        </h1>
      </div>
      <div className="aksi">{children}</div>
    </header>
  );
}
export function Kosong({ judul, isi }: { judul: string; isi: string }) {
  return (
    <div className="kosong">
      <i aria-hidden="true" />
      <div>
        <strong>{judul}</strong>
        <p>{isi}</p>
      </div>
    </div>
  );
}
export function Kursi({ s }: { s: Sesi }) {
  const n = s.peserta.length,
    kap = s.jenis === "Private" ? 1 : 5,
    sisa = kap - n;
  return (
    <span
      className={
        "tanda " + (sisa <= 0 ? "penuh" : sisa <= 2 && kap === 5 ? "cek" : "")
      }
    >
      {n}/{kap} kursi
      {sisa <= 0
        ? " · PENUH"
        : sisa <= 2 && kap === 5
          ? " · Sisa " + sisa + " kursi"
          : ""}
    </span>
  );
}
export function Batang({
  judul,
  items,
  uang = false,
}: {
  judul: string;
  items: Titik[];
  uang?: boolean;
}) {
  const max = Math.max(0, ...items.map((p) => p.nilai));
  return (
    <section className="graf">
      <h2>{judul}</h2>
      <small>
        {uang ? "Pemasukan · rupiah" : "Sesi selesai · awal minggu"}
      </small>
      {max > 0 ? (
        <>
          <div
            className="balok"
            style={{
              gridTemplateColumns: "repeat(" + items.length + ",minmax(0,1fr))",
            }}
          >
            {items.map((p) => (
              <div key={p.label}>
                <b>
                  {uang
                    ? Intl.NumberFormat("id-ID", {
                        notation: "compact",
                      }).format(p.nilai)
                    : p.nilai}
                </b>
                <i style={{ height: (90 * p.nilai) / max }} />
                <span>{p.label}</span>
              </div>
            ))}
          </div>
          {uang && (
            <details>
              <summary>Nominal per bulan</summary>
              {items.map((p) => (
                <p key={p.label}>
                  {p.label} · {rupiah(p.nilai)}
                </p>
              ))}
            </details>
          )}
        </>
      ) : (
        <Kosong
          judul={items.length ? "Masih nol." : "Belum ada data."}
          isi={
            uang
              ? "Pemasukan terkonfirmasi akan tercatat di sini."
              : "Sesi yang selesai akan masuk ke rekap mingguan."
          }
        />
      )}
    </section>
  );
}
