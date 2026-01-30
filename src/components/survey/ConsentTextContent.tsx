export function ConsentTextContent() {
    return (
        <>
            <section className="space-y-3">
                <h4 className="text-sm font-bold uppercase tracking-wider text-primary mb-2 flex items-center gap-3">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-xs font-bold text-primary">1</span>
                    Judul Penelitian
                </h4>
                <div className="space-y-2 pl-9 border-l-2 border-primary/10 ml-3">
                    <p className="font-medium italic text-foreground leading-relaxed">
                        &quot;The Influence of Job Demands and Resources on Islamic Education Teachers&#39; Well-Being by Self-Efficacy and Pedagogical Competence&quot;
                    </p>
                    <p className="text-muted-foreground/80 text-sm">
                        (Pengaruh Tuntutan dan Sumber Daya Pekerjaan Terhadap Kesejahteraan Guru Pendidikan Islam Melalui Efikasi Diri dan Kompetensi Pedagogis)
                    </p>
                </div>
            </section>

            <section className="space-y-3">
                <h4 className="text-sm font-bold uppercase tracking-wider text-primary mb-2 flex items-center gap-3">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-xs font-bold text-primary">2</span>
                    Tujuan Penelitian
                </h4>
                <p className="pl-9 text-muted-foreground leading-relaxed">
                    Penelitian ini bertujuan untuk mengenal pasti tahap kesiapan teknologi dan tantangan metodologi pengajaran yang dihadapi oleh Guru Pendidikan Agama Islam (GPAI) dalam era digital masa kini.
                </p>
            </section>

            <section className="space-y-3">
                <h4 className="text-sm font-bold uppercase tracking-wider text-primary mb-2 flex items-center gap-3">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-xs font-bold text-primary">3</span>
                    Prosedur Partisipasi
                </h4>
                <p className="pl-9 text-muted-foreground leading-relaxed">
                    Anda akan diminta untuk menjawab satu set kuesioner secara daring. Kuesioner ini mencakup pertanyaan tentang tuntutan pekerjaan, sumber daya pekerjaan, dan kesejahteraan.
                </p>
            </section>

            <section className="space-y-3">
                <h4 className="text-sm font-bold uppercase tracking-wider text-primary mb-2 flex items-center gap-3">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-xs font-bold text-primary">4</span>
                    Risiko dan Manfaat
                </h4>
                <p className="pl-9 text-muted-foreground leading-relaxed">
                    Tidak ada risiko yang diketahui dalam penelitian ini. Masukan Anda akan berkontribusi pada pemahaman yang lebih baik tentang psikologi organisasi pendidikan.
                </p>
            </section>

            <section className="space-y-3">
                <h4 className="text-sm font-bold uppercase tracking-wider text-primary mb-2 flex items-center gap-3">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-xs font-bold text-primary">5</span>
                    Kerahasiaan dan Privasi
                </h4>
                <p className="pl-9 text-muted-foreground leading-relaxed">
                    Segala informasi yang diberikan bersifat <strong className="text-foreground">RAHASIA</strong>. Kami tidak menyimpan alamat IP mentah. Akses dikelola melalui token unik satu kali pakai. Identitas Anda tidak akan dipublikasikan.
                </p>
            </section>
        </>
    )
}
