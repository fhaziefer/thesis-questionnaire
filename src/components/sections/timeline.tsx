import { Lock, ClipboardList, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
    {
        icon: Lock,
        title: "Validasi Token",
        desc: "Verifikasi kode akses unik",
        active: true,
    },
    {
        icon: ClipboardList,
        title: "Pengisian Kuesioner",
        desc: "~10-15 Menit pengerjaan",
        active: false,
    },
    {
        icon: CheckCircle,
        title: "Selesai",
        desc: "Data tersimpan otomatis",
        active: false,
    },
];

export function Timeline() {
    return (
        <section className="w-full max-w-4xl px-4 md:px-0">
            <div className="relative grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-6">
                {/* Connecting line for desktop */}
                <div className="absolute top-6 left-0 hidden md:block w-full h-[2px] bg-border -z-10 transform translate-y-1/2" />

                {steps.map((step, index) => (
                    <div key={index} className="flex flex-col items-center gap-4 text-center group">
                        <div className={cn(
                            "w-14 h-14 rounded-full flex items-center justify-center shadow-lg relative z-10 transition-colors border-2 bg-card",
                            step.active
                                ? "border-primary text-primary"
                                : "border-border text-muted-foreground group-hover:border-primary group-hover:text-primary"
                        )}>
                            <step.icon className="w-6 h-6" />
                        </div>
                        <div className="flex flex-col gap-1">
                            <h3 className="text-base font-bold">{step.title}</h3>
                            <p className="text-sm text-muted-foreground">{step.desc}</p>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}
