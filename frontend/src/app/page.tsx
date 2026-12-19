import { HeroSection } from "@/components/HeroSection";
import { MlaProfileCard } from "@/components/MlaProfileCard";
import { RequestTabs } from "@/components/RequestTabs";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:space-y-8 sm:py-10">
        <MlaProfileCard />
        <RequestTabs />
      </main>
    </>
  );
}
