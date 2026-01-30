import { Lock, ShieldCheck, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
    {
        icon: Lock,
        title: "Data Terenkripsi",
        desc: "Seluruh data yang dikumpulkan dilindungi dengan enkripsi AES-256 untuk keamanan maksimal.",
    },
    {
        icon: ShieldCheck,
        title: "Anonimitas Terjamin",
        desc: "Identitas partisipan dirahasiakan sepenuhnya dan hanya digunakan untuk keperluan agregasi statistik.",
    },
    {
        icon: GraduationCap,
        title: "Kontribusi Akademik",
        desc: "Jawaban Anda berkontribusi langsung pada pengembangan literatur dan kebijakan pendidikan Islam.",
    },
];

export function About() {
    return (
        <section id="about" className="flex flex-col w-full max-w-5xl gap-10 py-10 px-4 border-t md:px-0">
            <div className="flex flex-col items-start justify-between gap-8 md:flex-row">
                <div className="flex flex-col max-w-xl gap-4">
                    <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Tentang Penelitian</h2>
                    <p className="leading-relaxed text-muted-foreground">
                        Penelitian ini bertujuan untuk mengumpulkan data terstruktur demi meningkatkan kualitas pendidikan agama. Kami menggunakan pendekatan kuantitatif untuk memetakan kebutuhan guru di lapangan.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {features.map((feature, index) => (
                    <div key={index} className="flex flex-col gap-4 p-6 transition-colors border rounded-xl bg-card hover:border-primary/50">
                        <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 text-primary">
                            <feature.icon className="w-6 h-6" />
                        </div>
                        <div className="flex flex-col gap-2">
                            <h3 className="text-lg font-bold">{feature.title}</h3>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                {feature.desc}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
            <div className="flex flex-col items-center justify-center w-full pt-8 mt-10 border-t">
                <Button
                    variant="ghost"
                    className="h-10 px-8 text-sm font-bold rounded-lg bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary"
                >
                    Login Peneliti
                </Button>
            </div>
        </section>
    );
}
