import { Hero } from "@/components/sections/hero";
import { Timeline } from "@/components/sections/timeline";
import { About } from "@/components/sections/about";
import { INSTRUMENT_CONFIG } from "@/lib/instrument_config";

export default function Home() {
  return (
    <main className="flex flex-col min-h-screen transition-colors duration-200 bg-background text-foreground font-sans">

      {/* Full Width Hero Gradient */}
      <div className="flex flex-col items-center justify-start flex-1 w-full gap-12 py-8 hero-bg-gradient md:py-16 lg:gap-20">
        <div className="w-full max-w-7xl px-4 mx-auto md:px-10 flex flex-col items-center gap-12 lg:gap-20">
          <Hero />

          <Timeline />
          <About />
        </div>
      </div>

      <footer className="w-full border-t bg-background">
        <div className="py-6 text-center text-muted-foreground text-sm max-w-7xl mx-auto">
          © 2024 Research Survey • Yusuf Fadlulloh. All rights reserved.
        </div>
      </footer>

    </main>
  );
}
