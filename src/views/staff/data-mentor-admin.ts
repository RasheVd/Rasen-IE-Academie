/** Bentuk data dasbor mentor dan admin (rancangan ChatGPT). Diisi dari data asli di MentorHome dan AdminHome. */
export type PesertaSesi = {
  id: string;
  nama: string;
  bayar: "Lunas" | "Menunggu";
};
export type Sesi = {
  id: string;
  kuliah: string;
  topik: string;
  mulai: string;
  akhir: string;
  jenis: "Private" | "Kelas bersama";
  tempat: string | null;
  mentor: string;
  peserta: PesertaSesi[];
};
export type Item = {
  id: string;
  judul: string;
  keterangan: string;
  tombol: string;
};
export type Slot = {
  id: string;
  mulai: string;
  akhir: string;
  jenis: Sesi["jenis"];
  tempat: string;
  terisi: boolean;
};
export type MentorData = {
  nama: string;
  tanggal: string;
  berikut: Sesi | null;
  tugas: Item[];
  agenda: Sesi[];
  slot: Slot[];
  hak: { total: number; sesi: number; transfer: "Sudah" | "Belum" } | null;
  siswa: {
    aktif: number;
    kenaikan: number | null;
    konsultasi: string | null;
  } | null;
};
export type MentorAksi = {
  kalender: () => void;
  jam: () => void;
  siap: (id: string) => void;
  tautan: (id: string) => void;
  detail: (id: string) => void;
  tugas: (id: string) => void;
};
export type Antrean = Item & {
  jenis:
    | "Bukti bayar"
    | "Persetujuan mata kuliah"
    | "Laporan terlambat"
    | "Tinjauan materi";
};
export type Alarm = {
  id: string;
  tingkat: "Penting" | "Perlu dicek" | "Info";
  judul: string;
  jumlah: number;
};
export type Titik = { label: string; nilai: number };
export type AdminData = {
  nama: string;
  tanggal: string;
  angka: {
    peserta: number;
    mentor: number;
    sesi: number;
    masuk: number;
    bukti: number;
  };
  antrean: Antrean[];
  alarm: Alarm[];
  hariIni: Sesi[];
  integrasi: {
    akun: number;
    belum: string[];
    otomatis: "Berjalan" | "Gagal";
    sinkron: string | null;
  } | null;
  pemasukan: Titik[];
  minggu: Titik[];
};
export type AdminAksi = {
  undang: () => void;
  kalender: () => void;
  pusat: () => void;
  konfirmasi: (id: string) => void;
  tolak: (id: string) => void;
  tinjau: (id: string) => void;
  buka: (id: string) => void;
};
