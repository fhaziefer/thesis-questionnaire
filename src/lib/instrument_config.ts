// instrument_config.ts
// Source of item wording + numbering: your uploaded instrument document (Questionnaire section).

export type LikertValue = 1 | 2 | 3 | 4 | 5;

export type ScaleOption = {
    value: LikertValue;
    label: string;
};

export type ScaleDef = {
    id: string;
    label: string;
    options: readonly ScaleOption[];
};

export type SubscaleDef = {
    id: string;
    label: string;
    itemCodes: readonly string[];
};

export type ConstructDef = {
    id: "JD" | "JR" | "TSE" | "PC" | "TWB";
    label: string;
    subscales: readonly SubscaleDef[];
};

export type ItemDef = {
    /** 1..95 (as in your instrument numbering) */
    no: number;
    /** Stable code for DB + scoring */
    code: string;
    constructId: ConstructDef["id"];
    subscaleId: string;
    prompt: string;
    scaleId: string;
};

export const INSTRUMENT_CONFIG = {
    id: "tesis-jdr-ie-teachers-v1",
    version: "2026-01-22",
    language: "id",
    title:
        "The Influence of Job Demands and Resources on Islamic Education Teachers' Well-Being by Self-Efficacy and Pedagogical Competence",

    /**
     * Scales
     * - JD/JR/PC: agreement (per instrument spec)
     * - TSE: capability (items phrased “Saya mampu…”)
     * - TWB: frequency (last 2 weeks)
     */
    scales: {
        AGREE_1_5: {
            id: "AGREE_1_5",
            label: "Persetujuan (1–5)",
            options: [
                { value: 1, label: "Sangat Tidak Setuju" },
                { value: 2, label: "Tidak Setuju" },
                { value: 3, label: "Netral" },
                { value: 4, label: "Setuju" },
                { value: 5, label: "Sangat Setuju" },
            ] as const,
        },
        CAPABILITY_1_5: {
            id: "CAPABILITY_1_5",
            label: "Kemampuan Diri (1–5)",
            options: [
                { value: 1, label: "Sangat Tidak Mampu" },
                { value: 2, label: "Tidak Mampu" },
                { value: 3, label: "Cukup Mampu" },
                { value: 4, label: "Mampu" },
                { value: 5, label: "Sangat Mampu" },
            ] as const,
        },
        FREQ_2W_1_5: {
            id: "FREQ_2W_1_5",
            label: "Frekuensi (2 minggu terakhir) (1–5)",
            options: [
                { value: 1, label: "Sangat Tidak Pernah" },
                { value: 2, label: "Tidak Pernah" },
                { value: 3, label: "Kadang-kadang" },
                { value: 4, label: "Sering" },
                { value: 5, label: "Sangat Sering" },
            ] as const,
        },
    } satisfies Record<string, ScaleDef>,

    constructs: [
        {
            id: "JD",
            label: "Job Demands (JD)",
            subscales: [
                { id: "JD_WTP", label: "Workload & Time Pressure", itemCodes: ["JD01", "JD02", "JD03"] as const },
                { id: "JD_ED", label: "Emotional Demands", itemCodes: ["JD04", "JD05", "JD06"] as const },
                { id: "JD_SDP", label: "Student Discipline Problems", itemCodes: ["JD07", "JD08", "JD09"] as const },
                { id: "JD_SD", label: "Student Diversity", itemCodes: ["JD10", "JD11", "JD12"] as const },
                { id: "JD_VD", label: "Value Dissonance", itemCodes: ["JD13", "JD14", "JD15"] as const },
            ] as const,
        },
        {
            id: "JR",
            label: "Job Resources (JR)",
            subscales: [
                { id: "JR_SS", label: "Supervisor Support", itemCodes: ["JR01", "JR02", "JR03", "JR04"] as const },
                { id: "JR_CS", label: "Colleague Support", itemCodes: ["JR05", "JR06", "JR07"] as const },
                { id: "JR_AUT", label: "Autonomy", itemCodes: ["JR08", "JR09", "JR10"] as const },
                { id: "JR_PDO", label: "Professional Development Opportunities", itemCodes: ["JR11", "JR12", "JR13"] as const },
                { id: "JR_CTE", label: "Collective Teacher Efficacy", itemCodes: ["JR14", "JR15"] as const },
            ] as const,
        },
        {
            id: "TSE",
            label: "Teacher Self-Efficacy (TSE)",
            subscales: [
                {
                    id: "TSE_IS",
                    label: "Instructional Strategies",
                    itemCodes: ["TSE01", "TSE02", "TSE03", "TSE04", "TSE05", "TSE06", "TSE07", "TSE08"] as const,
                },
                {
                    id: "TSE_CM",
                    label: "Classroom Management",
                    itemCodes: ["TSE09", "TSE10", "TSE11", "TSE12", "TSE13", "TSE14", "TSE15", "TSE16"] as const,
                },
                {
                    id: "TSE_SE",
                    label: "Student Engagement",
                    itemCodes: ["TSE17", "TSE18", "TSE19", "TSE20", "TSE21", "TSE22", "TSE23", "TSE24"] as const,
                },
            ] as const,
        },
        {
            id: "PC",
            label: "Pedagogical Competence (PC)",
            subscales: [
                { id: "PC_LD", label: "Learning Design", itemCodes: ["PC01", "PC02", "PC03", "PC04"] as const },
                { id: "PC_IS", label: "Implementation & Strategies", itemCodes: ["PC05", "PC06", "PC07", "PC08"] as const },
                { id: "PC_CM", label: "Classroom Management", itemCodes: ["PC09", "PC10", "PC11", "PC12"] as const },
                { id: "PC_AE", label: "Assessment & Evaluation", itemCodes: ["PC13", "PC14", "PC15", "PC16"] as const },
                { id: "PC_RPD", label: "Reflection & Professional Development", itemCodes: ["PC17", "PC18", "PC19", "PC20"] as const },
                { id: "PC_IIV", label: "Integration of Islamic Values", itemCodes: ["PC21", "PC22", "PC23", "PC24"] as const },
            ] as const,
        },
        {
            id: "TWB",
            label: "Teacher's Well-Being (TWB)",
            subscales: [
                { id: "TWB_PA", label: "Positive Affect (last 2 weeks)", itemCodes: ["TWB01", "TWB02", "TWB03", "TWB04", "TWB05", "TWB06", "TWB07", "TWB08", "TWB09", "TWB10", "TWB11", "TWB12", "TWB13", "TWB14"] as const },
                { id: "TWB_EXH", label: "Emotional Exhaustion", itemCodes: ["EXH01", "EXH02", "EXH03"] as const },
            ] as const,
        },
    ] satisfies readonly ConstructDef[],

    /**
     * Reverse scoring rule (Likert 1–5): 1↔5, 2↔4, 3 tetap.
     * Apply ONLY if you compute TWB into one direction where higher = better.
     * If you keep Exhaustion as its own construct (higher = more exhausted), do NOT reverse.
     */
    scoring: {
        reverseLikert5Map: { 1: 5, 2: 4, 3: 3, 4: 2, 5: 1 } as const,
        reverseItemsIfTwbHigherIsBetter: ["EXH01", "EXH02", "EXH03"] as const,
    },

    items: [
        // ===== JD (1–15) =====
        { no: 1, code: "JD01", constructId: "JD", subscaleId: "JD_WTP", scaleId: "AGREE_1_5", prompt: "Saya merasa beban kerja saya terlalu berat." },
        { no: 2, code: "JD02", constructId: "JD", subscaleId: "JD_WTP", scaleId: "AGREE_1_5", prompt: "Saya sering merasa terburu-buru dalam pekerjaan saya." },
        { no: 3, code: "JD03", constructId: "JD", subscaleId: "JD_WTP", scaleId: "AGREE_1_5", prompt: "Saya tidak memiliki cukup waktu untuk mempersiapkan pelajaran dengan baik." },

        { no: 4, code: "JD04", constructId: "JD", subscaleId: "JD_ED", scaleId: "AGREE_1_5", prompt: "Pekerjaan saya dengan siswa sangat menuntut secara emosional." },
        { no: 5, code: "JD05", constructId: "JD", subscaleId: "JD_ED", scaleId: "AGREE_1_5", prompt: "Saya sering merasa tertekan secara emosional saat bekerja dengan siswa." },
        { no: 6, code: "JD06", constructId: "JD", subscaleId: "JD_ED", scaleId: "AGREE_1_5", prompt: "Saya merasa sulit mengatasi kebutuhan emosional siswa." },

        { no: 7, code: "JD07", constructId: "JD", subscaleId: "JD_SDP", scaleId: "AGREE_1_5", prompt: "Pengajaran saya sering terganggu oleh siswa yang tidak disiplin." },
        { no: 8, code: "JD08", constructId: "JD", subscaleId: "JD_SDP", scaleId: "AGREE_1_5", prompt: "Saya sering sulit mempertahankan ketertiban dan disiplin di kelas." },
        { no: 9, code: "JD09", constructId: "JD", subscaleId: "JD_SDP", scaleId: "AGREE_1_5", prompt: "Masalah perilaku siswa sering menimbulkan stres bagi saya." },

        { no: 10, code: "JD10", constructId: "JD", subscaleId: "JD_SD", scaleId: "AGREE_1_5", prompt: "Di kelas saya ada variasi yang besar dalam kebutuhan siswa." },
        { no: 11, code: "JD11", constructId: "JD", subscaleId: "JD_SD", scaleId: "AGREE_1_5", prompt: "Saya memiliki siswa dengan kemampuan yang sangat berbeda di kelas saya." },
        { no: 12, code: "JD12", constructId: "JD", subscaleId: "JD_SD", scaleId: "AGREE_1_5", prompt: "Siswa saya sangat beragam dalam motivasi belajar." },

        { no: 13, code: "JD13", constructId: "JD", subscaleId: "JD_VD", scaleId: "AGREE_1_5", prompt: "Saya mengalami dilema antara mengajar nilai Islam dan memenuhi target kurikulum nasional." },
        { no: 14, code: "JD14", constructId: "JD", subscaleId: "JD_VD", scaleId: "AGREE_1_5", prompt: "Nilai-nilai yang saya ajarkan kadang tidak sejalan dengan konteks sosial sekolah atau masyarakat." },
        { no: 15, code: "JD15", constructId: "JD", subscaleId: "JD_VD", scaleId: "AGREE_1_5", prompt: "Saya merasa beban moral yang berat dalam membimbing karakter dan spiritualitas siswa sesuai nilai Islam." },

        // ===== JR (16–30) =====
        { no: 16, code: "JR01", constructId: "JR", subscaleId: "JR_SS", scaleId: "AGREE_1_5", prompt: "Pimpinan sekolah memberikan dukungan ketika saya menghadapi kesulitan dalam mengajar PAI." },
        { no: 17, code: "JR02", constructId: "JR", subscaleId: "JR_SS", scaleId: "AGREE_1_5", prompt: "Pimpinan sekolah menghargai usaha saya dalam membina akhlak dan karakter siswa." },
        { no: 18, code: "JR03", constructId: "JR", subscaleId: "JR_SS", scaleId: "AGREE_1_5", prompt: "Saya dapat berdiskusi secara terbuka dengan pimpinan sekolah tentang masalah yang terjadi di kelas." },
        { no: 19, code: "JR04", constructId: "JR", subscaleId: "JR_SS", scaleId: "AGREE_1_5", prompt: "Pimpinan sekolah membantu menyediakan sarana atau sumber belajar yang saya butuhkan." },

        { no: 20, code: "JR05", constructId: "JR", subscaleId: "JR_CS", scaleId: "AGREE_1_5", prompt: "Rekan guru bersedia berbagi bahan ajar atau strategi pembelajaran yang bermanfaat." },
        { no: 21, code: "JR06", constructId: "JR", subscaleId: "JR_CS", scaleId: "AGREE_1_5", prompt: "Saya merasa didukung oleh rekan kerja ketika menghadapi masalah perilaku siswa." },
        { no: 22, code: "JR07", constructId: "JR", subscaleId: "JR_CS", scaleId: "AGREE_1_5", prompt: "Rekan guru membantu saya mencari solusi saat saya mengalami kesulitan mengajar." },

        { no: 23, code: "JR08", constructId: "JR", subscaleId: "JR_AUT", scaleId: "AGREE_1_5", prompt: "Saya memiliki kebebasan untuk memilih metode pembelajaran yang sesuai dengan kebutuhan siswa." },
        { no: 24, code: "JR09", constructId: "JR", subscaleId: "JR_AUT", scaleId: "AGREE_1_5", prompt: "Saya dapat menyesuaikan materi PAI dengan konteks siswa tanpa tekanan yang berlebihan." },
        { no: 25, code: "JR10", constructId: "JR", subscaleId: "JR_AUT", scaleId: "AGREE_1_5", prompt: "Saya memiliki keleluasaan menentukan cara penilaian yang adil dan relevan." },

        { no: 26, code: "JR11", constructId: "JR", subscaleId: "JR_PDO", scaleId: "AGREE_1_5", prompt: "Saya mendapatkan kesempatan mengikuti pelatihan/pengembangan kompetensi yang relevan." },
        { no: 27, code: "JR12", constructId: "JR", subscaleId: "JR_PDO", scaleId: "AGREE_1_5", prompt: "Sekolah memfasilitasi saya untuk meningkatkan kualitas pengajaran PAI." },
        { no: 28, code: "JR13", constructId: "JR", subscaleId: "JR_PDO", scaleId: "AGREE_1_5", prompt: "Saya menerima umpan balik yang konstruktif untuk memperbaiki cara mengajar saya." },

        { no: 29, code: "JR14", constructId: "JR", subscaleId: "JR_CTE", scaleId: "AGREE_1_5", prompt: "Nilai-nilai yang saya pegang sejalan dengan visi dan budaya sekolah." },
        { no: 30, code: "JR15", constructId: "JR", subscaleId: "JR_CTE", scaleId: "AGREE_1_5", prompt: "Sekolah mendukung kegiatan/iklim yang memperkuat nilai-nilai Islam dalam pembinaan siswa." },

        // ===== TSE (31–54) =====
        { no: 31, code: "TSE01", constructId: "TSE", subscaleId: "TSE_IS", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu mengajukan pertanyaan yang tepat untuk menilai pemahaman siswa." },
        { no: 32, code: "TSE02", constructId: "TSE", subscaleId: "TSE_IS", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu menjelaskan konsep PAI dengan cara yang mudah dipahami siswa." },
        { no: 33, code: "TSE03", constructId: "TSE", subscaleId: "TSE_IS", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu menggunakan berbagai metode agar siswa lebih mudah belajar." },
        { no: 34, code: "TSE04", constructId: "TSE", subscaleId: "TSE_IS", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu menyesuaikan cara mengajar ketika siswa terlihat bingung." },
        { no: 35, code: "TSE05", constructId: "TSE", subscaleId: "TSE_IS", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu memberi contoh yang relevan dengan kehidupan sehari-hari siswa." },
        { no: 36, code: "TSE06", constructId: "TSE", subscaleId: "TSE_IS", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu merancang tugas yang mendorong pemahaman bukan sekadar hafalan." },
        { no: 37, code: "TSE07", constructId: "TSE", subscaleId: "TSE_IS", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu menilai hasil belajar siswa secara akurat dan adil." },
        { no: 38, code: "TSE08", constructId: "TSE", subscaleId: "TSE_IS", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu membantu siswa berpikir lebih kritis tentang nilai dan akhlak." },

        { no: 39, code: "TSE09", constructId: "TSE", subscaleId: "TSE_CM", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu menetapkan aturan kelas yang jelas dan konsisten." },
        { no: 40, code: "TSE10", constructId: "TSE", subscaleId: "TSE_CM", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu menangani siswa yang mengganggu tanpa menghabiskan banyak waktu belajar." },
        { no: 41, code: "TSE11", constructId: "TSE", subscaleId: "TSE_CM", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu menjaga ketertiban kelas selama pembelajaran berlangsung." },
        { no: 42, code: "TSE12", constructId: "TSE", subscaleId: "TSE_CM", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu mengelola transisi kegiatan (misalnya diskusi ke tugas) dengan lancar." },
        { no: 43, code: "TSE13", constructId: "TSE", subscaleId: "TSE_CM", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu menangani perilaku menantang dengan cara yang tepat." },
        { no: 44, code: "TSE14", constructId: "TSE", subscaleId: "TSE_CM", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu mencegah masalah disiplin sebelum terjadi." },
        { no: 45, code: "TSE15", constructId: "TSE", subscaleId: "TSE_CM", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu menegakkan konsekuensi secara adil ketika aturan dilanggar." },
        { no: 46, code: "TSE16", constructId: "TSE", subscaleId: "TSE_CM", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu menciptakan suasana kelas yang aman dan saling menghormati." },

        { no: 47, code: "TSE17", constructId: "TSE", subscaleId: "TSE_SE", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu memotivasi siswa yang kurang berminat pada pelajaran PAI." },
        { no: 48, code: "TSE18", constructId: "TSE", subscaleId: "TSE_SE", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu membuat siswa aktif berpartisipasi dalam pembelajaran." },
        { no: 49, code: "TSE19", constructId: "TSE", subscaleId: "TSE_SE", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu membantu siswa melihat manfaat pelajaran PAI bagi hidup mereka." },
        { no: 50, code: "TSE20", constructId: "TSE", subscaleId: "TSE_SE", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu melibatkan siswa yang pasif agar mau ikut belajar." },
        { no: 51, code: "TSE21", constructId: "TSE", subscaleId: "TSE_SE", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu membangun hubungan positif dengan siswa yang sulit diajak bekerja sama." },
        { no: 52, code: "TSE22", constructId: "TSE", subscaleId: "TSE_SE", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu bekerja sama dengan orang tua/wali untuk mendukung perkembangan siswa." },
        { no: 53, code: "TSE23", constructId: "TSE", subscaleId: "TSE_SE", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu meningkatkan kepercayaan diri siswa dalam proses belajar." },
        { no: 54, code: "TSE24", constructId: "TSE", subscaleId: "TSE_SE", scaleId: "CAPABILITY_1_5", prompt: "Saya mampu menumbuhkan semangat siswa untuk berperilaku baik dan berakhlak." },

        // ===== PC (55–78) =====
        { no: 55, code: "PC01", constructId: "PC", subscaleId: "PC_LD", scaleId: "AGREE_1_5", prompt: "Saya menyusun RPP/lesson plan dengan tujuan pembelajaran yang jelas." },
        { no: 56, code: "PC02", constructId: "PC", subscaleId: "PC_LD", scaleId: "AGREE_1_5", prompt: "Saya menentukan indikator dan materi sesuai kurikulum dan kebutuhan siswa." },
        { no: 57, code: "PC03", constructId: "PC", subscaleId: "PC_LD", scaleId: "AGREE_1_5", prompt: "Saya merancang aktivitas pembelajaran yang bervariasi dan terstruktur." },
        { no: 58, code: "PC04", constructId: "PC", subscaleId: "PC_LD", scaleId: "AGREE_1_5", prompt: "Saya menyiapkan media/sumber belajar yang relevan sebelum mengajar." },

        { no: 59, code: "PC05", constructId: "PC", subscaleId: "PC_IS", scaleId: "AGREE_1_5", prompt: "Saya membuka pelajaran dengan apersepsi yang mengaitkan materi dengan pengalaman siswa." },
        { no: 60, code: "PC06", constructId: "PC", subscaleId: "PC_IS", scaleId: "AGREE_1_5", prompt: "Saya menjelaskan materi secara runtut dan menggunakan contoh yang konkret." },
        { no: 61, code: "PC07", constructId: "PC", subscaleId: "PC_IS", scaleId: "AGREE_1_5", prompt: "Saya menerapkan strategi yang mendorong diskusi, tanya jawab, atau kolaborasi." },
        { no: 62, code: "PC08", constructId: "PC", subscaleId: "PC_IS", scaleId: "AGREE_1_5", prompt: "Saya menyesuaikan strategi mengajar ketika kondisi kelas berubah." },

        { no: 63, code: "PC09", constructId: "PC", subscaleId: "PC_CM", scaleId: "AGREE_1_5", prompt: "Saya menetapkan rutinitas kelas yang membantu pembelajaran berjalan efektif." },
        { no: 64, code: "PC10", constructId: "PC", subscaleId: "PC_CM", scaleId: "AGREE_1_5", prompt: "Saya mengelola waktu pembelajaran agar semua kegiatan penting tercapai." },
        { no: 65, code: "PC11", constructId: "PC", subscaleId: "PC_CM", scaleId: "AGREE_1_5", prompt: "Saya menangani gangguan kelas dengan cara yang mendidik, bukan sekadar menghukum." },
        { no: 66, code: "PC12", constructId: "PC", subscaleId: "PC_CM", scaleId: "AGREE_1_5", prompt: "Saya menciptakan iklim kelas yang kondusif dan menghargai perbedaan siswa." },

        { no: 67, code: "PC13", constructId: "PC", subscaleId: "PC_AE", scaleId: "AGREE_1_5", prompt: "Saya merancang penilaian yang sesuai tujuan (kognitif, afektif, psikomotor)." },
        { no: 68, code: "PC14", constructId: "PC", subscaleId: "PC_AE", scaleId: "AGREE_1_5", prompt: "Saya menggunakan berbagai bentuk penilaian (tes, tugas, observasi, portofolio)." },
        { no: 69, code: "PC15", constructId: "PC", subscaleId: "PC_AE", scaleId: "AGREE_1_5", prompt: "Saya memberikan umpan balik yang spesifik agar siswa tahu bagian yang harus diperbaiki." },
        { no: 70, code: "PC16", constructId: "PC", subscaleId: "PC_AE", scaleId: "AGREE_1_5", prompt: "Saya menggunakan hasil penilaian untuk memperbaiki pembelajaran berikutnya." },

        { no: 71, code: "PC17", constructId: "PC", subscaleId: "PC_RPD", scaleId: "AGREE_1_5", prompt: "Saya merefleksikan pengajaran saya setelah selesai mengajar." },
        { no: 72, code: "PC18", constructId: "PC", subscaleId: "PC_RPD", scaleId: "AGREE_1_5", prompt: "Saya meminta masukan dari rekan/atasan untuk meningkatkan kualitas mengajar." },
        { no: 73, code: "PC19", constructId: "PC", subscaleId: "PC_RPD", scaleId: "AGREE_1_5", prompt: "Saya mengikuti kegiatan pengembangan profesional secara berkala." },
        { no: 74, code: "PC20", constructId: "PC", subscaleId: "PC_RPD", scaleId: "AGREE_1_5", prompt: "Saya mencoba pendekatan baru berdasarkan evaluasi dan kebutuhan siswa." },

        { no: 75, code: "PC21", constructId: "PC", subscaleId: "PC_IIV", scaleId: "AGREE_1_5", prompt: "Saya mengintegrasikan nilai Islam (akhlak/adab) dalam materi dan aktivitas pembelajaran." },
        { no: 76, code: "PC22", constructId: "PC", subscaleId: "PC_IIV", scaleId: "AGREE_1_5", prompt: "Saya mengaitkan materi PAI dengan pembentukan karakter dan kebiasaan baik siswa." },
        { no: 77, code: "PC23", constructId: "PC", subscaleId: "PC_IIV", scaleId: "AGREE_1_5", prompt: "Saya mencontohkan perilaku yang sesuai nilai Islam dalam interaksi di kelas." },
        { no: 78, code: "PC24", constructId: "PC", subscaleId: "PC_IIV", scaleId: "AGREE_1_5", prompt: "Saya membimbing siswa menerapkan nilai Islam dalam situasi nyata (sekolah/rumah/masyarakat)." },

        // ===== TWB (79–95) =====
        { no: 79, code: "TWB01", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya merasa optimis tentang masa depan." },
        { no: 80, code: "TWB02", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya merasa diri saya bermanfaat." },
        { no: 81, code: "TWB03", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya merasa rileks." },
        { no: 82, code: "TWB04", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya merasa tertarik pada orang lain." },
        { no: 83, code: "TWB05", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya merasa punya energi yang cukup." },
        { no: 84, code: "TWB06", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya mampu menangani masalah dengan baik." },
        { no: 85, code: "TWB07", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya berpikir dengan jernih." },
        { no: 86, code: "TWB08", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya merasa nyaman dengan diri saya." },
        { no: 87, code: "TWB09", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya merasa dekat dengan orang lain." },
        { no: 88, code: "TWB10", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya merasa percaya diri." },
        { no: 89, code: "TWB11", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya mampu mengambil keputusan sendiri." },
        { no: 90, code: "TWB12", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya merasa dicintai/diterima." },
        { no: 91, code: "TWB13", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya tertarik mempelajari hal-hal baru." },
        { no: 92, code: "TWB14", constructId: "TWB", subscaleId: "TWB_PA", scaleId: "FREQ_2W_1_5", prompt: "Selama dua minggu terakhir, saya merasa ceria." },

        { no: 93, code: "EXH01", constructId: "TWB", subscaleId: "TWB_EXH", scaleId: "FREQ_2W_1_5", prompt: "Saya merasa lelah secara emosional karena pekerjaan saya sebagai guru PAI." },
        { no: 94, code: "EXH02", constructId: "TWB", subscaleId: "TWB_EXH", scaleId: "FREQ_2W_1_5", prompt: "Saya merasa terkuras setelah selesai mengajar." },
        { no: 95, code: "EXH03", constructId: "TWB", subscaleId: "TWB_EXH", scaleId: "FREQ_2W_1_5", prompt: "Saya merasa capek ketika bangun pagi dan harus menghadapi hari mengajar lagi." },
    ] satisfies readonly ItemDef[],

    // Convenience: stable ordering for rendering (1..95)
    order: Array.from({ length: 95 }, (_, i) => i + 1),
} as const;

export type InstrumentConfig = typeof INSTRUMENT_CONFIG;

/** Optional helper (UI): get items already in correct order */
export const getOrderedItems = (): readonly ItemDef[] => {
    // items are already inserted in order, but this keeps you safe if you refactor later
    return [...INSTRUMENT_CONFIG.items].sort((a, b) => a.no - b.no);
};

// Compute Hash at runtime once
import { computeInstrumentHash } from './hash';
export const CURRENT_INSTRUMENT_HASH = computeInstrumentHash(INSTRUMENT_CONFIG);
