/** Bentuk data dasbor poster (rancangan ChatGPT), diisi dari data asli di StudentHome. */
export type Sesi = {
  kode:string; kuliah:string; topik:string; mulai:string; akhir:string; mentor:string;
  jenis:'Private'|'Kelas bersama'; kursi:number; tempat:string
}
export type Kelas = { kode:string; nama:string; semester:number; hariIni:number; materi:number; href:string }
export type Tagihan = { kode:string; nama:string; status:'Bayar'|'Dicek'; rupiah:number }
export type Topik = { nama:string; nilai:number }
export type Titik = { label:string; nilai:number }
export type Peserta = {
  nama:string; tanggal:string; sesi:Sesi|null; tagihan:Tagihan[]; kelas:Kelas[];
  topik:Topik[]; nilai:Titik[]; minggu:Titik[]
}
