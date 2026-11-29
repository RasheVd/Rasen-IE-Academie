/* Dasbor peserta gaya poster. Rancangan awal dari ChatGPT, disambungkan ke data asli IE.Academie. */
import type {Kelas,Peserta,Sesi,Tagihan,Titik,Topik} from './data'
import './poster.css'

export type Actions = {
  booking:()=>void; kontak:()=>void; masuk:(s:Sesi)=>void; pretest:(s:Sesi)=>void;
  detail:(s:Sesi)=>void; bayar:(t:Tagihan)=>void
}
const tanggal=(iso:string,options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat('id-ID',{...options,timeZone:'Asia/Jakarta'}).format(new Date(iso))
const jam=(iso:string)=>tanggal(iso,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const uang=(n:number)=>'Rp'+n.toLocaleString('id-ID')
function Kosong({judul,isi}:{judul:string;isi:string}){
  return <div className="kosong"><i aria-hidden="true"/><div><strong>{judul}</strong><p>{isi}</p></div></div>
}
export function Hero({nama,date,aksi}:{nama:string;date:string;aksi:Actions}){
  return <header className="salam"><div><small>{tanggal(date,{dateStyle:'full'})}</small><h1>Halo, {nama}<em>!</em></h1></div><div className="aksi"><button onClick={aksi.kontak}>WhatsApp admin ↗</button><button className="gelap" onClick={aksi.booking}>＋ Booking sesi</button></div></header>
}
export function SesiBerikutnya({s,aksi}:{s:Sesi|null;aksi:Actions}){
  return <section className="poster"><div className="cetak" aria-hidden="true"><i/><i/><i/></div><div className="isi"><small className="pita">Sesi berikutnya</small>{s?<><h2>{s.kuliah}</h2><p>{s.topik}</p><div className="waktu">{jam(s.mulai)}–{jam(s.akhir)} <small>WIB</small></div><p>{tanggal(s.mulai,{dateStyle:'full'})} · {s.mentor}</p><p>{s.jenis} · {s.jenis==='Private'?'Rp75.000':'Rp40.000/orang'} · {s.tempat}</p>{s.jenis==='Kelas bersama'&&<p><b className="kursi">{s.kursi}/5</b> kursi terisi</p>}<div className="aksi"><button className="merah" onClick={()=>aksi.masuk(s)}>Masuk kelas ↗</button><button onClick={()=>aksi.pretest(s)}>Pretest</button><button onClick={()=>aksi.detail(s)}>Detail</button></div></>:<><h2>Agenda masih terbuka.</h2><p>Belum ada sesi terjadwal.</p><button onClick={aksi.booking}>Booking sesi ↗</button></>}</div></section>
}
export function Pembayaran({items,bayar}:{items:Tagihan[];bayar:Actions['bayar']}){
 return <section className="struk"><small>Administrasi</small><h2>Pembayaran</h2>{items.length?items.map(t=><div className="tagih" key={t.kode}><small>{t.kode}</small><strong>{t.nama}</strong><div><b>{uang(t.rupiah)}</b>{t.status==='Bayar'?<button onClick={()=>bayar(t)}>Bayar ↗</button>:<span>Dicek</span>}</div></div>):<Kosong judul="Semua beres." isi="Belum ada tagihan yang perlu dibayar."/>}</section>
}
export function Kelasku({items}:{items:Kelas[]}){
 return <section><h2 className="garis">Kelasku</h2><div className="map">{items.map(k=><a className="kartu" href={k.href} key={k.kode}><small>{k.kode} / Semester {k.semester}</small><h3>{k.nama}</h3><p>{k.hariIni} sesi hari ini · {k.materi} materi</p></a>)}</div>{!items.length&&<Kosong judul="Belum ada kelas." isi="Kelas yang kamu ikuti akan muncul di sini."/>}</section>
}
const kelompok=[['Perlu konsultasi','<60'],['Sedang dilatih','60–79'],['Dikuasai','≥80']] as const
export function StatusTopik({items}:{items:Topik[]}){
 return <section><h2 className="garis">Status topik</h2><div className="status">{kelompok.map(([judul,batas],i)=>{
 const daftar=items.filter(t=>(t.nilai<60?0:t.nilai<80?1:2)===i)
 return <details key={judul}><summary><b>{daftar.length}</b><span>{judul}<small>Nilai {batas}</small></span></summary>{daftar.length?<ul>{daftar.map(t=><li key={t.nama}>{t.nama} · {t.nilai}</li>)}</ul>:<p>Belum ada topik di kelompok ini.</p>}</details>})}</div></section>
}
export function GrafikNilai({items}:{items:Titik[]}){
 const x=(i:number)=>items.length===1?150:8+i*284/(items.length-1)
 const y=(v:number)=>105-v
 return <section className="graf"><h2>Nilai posttest</h2>{items.length?<><small>Skala 0–100 · urutan sesi</small><div className="nilai"><b>{items.at(-1)?.nilai}</b> nilai terakhir</div><svg viewBox="0 0 300 112" role="img" aria-label="Tren nilai per sesi, rincian di bawah"><path d="M0 5H300 M0 55H300 M0 105H300" stroke="#aaa" fill="none"/><polyline points={items.map((p,i)=>x(i)+','+y(p.nilai)).join(' ')} fill="none" stroke="var(--red)" strokeWidth="3"/>{items.map((p,i)=><circle key={i} cx={x(i)} cy={y(p.nilai)} r="3"/>)}</svg><details><summary>Nilai tiap sesi</summary><ul>{items.map(p=><li key={p.label}>{p.label} · {p.nilai}/100</li>)}</ul></details></>:<Kosong judul="Menunggu nilai pertama." isi="Hasil posttest akan membentuk grafik setelah dinilai."/>}</section>
}
export function GrafikMingguan({items}:{items:Titik[]}){
 const weeks=items.slice(-8), max=Math.max(1,...weeks.map(p=>p.nilai))
 return <section className="graf"><h2>Sesi selesai</h2><small>8 minggu · tanggal awal minggu</small>{weeks.some(p=>p.nilai>0)?<div className="batang">{weeks.map(p=><div key={p.label}><b>{p.nilai}</b><i style={{height:84*p.nilai/max}}/><span>{p.label}</span></div>)}</div>:<Kosong judul={weeks.length?'Belum ada sesi selesai.':'Data belum tersedia.'} isi="Aktivitas delapan minggu terakhir akan tampil di sini."/>}</section>
}
export default function Dashboard({data,aksi}:{data:Peserta;aksi:Actions}){
 return <div className="ie"><Hero nama={data.nama} date={data.tanggal} aksi={aksi}/><div className="utama"><SesiBerikutnya s={data.sesi} aksi={aksi}/><Pembayaran items={data.tagihan} bayar={aksi.bayar}/></div><Kelasku items={data.kelas}/><StatusTopik items={data.topik}/><div className="grafik"><GrafikNilai items={data.nilai}/><GrafikMingguan items={data.minggu}/></div></div>
}
