import { Header } from "@/app/components/Header";
import { Footer } from "@/app/components/Footer";
import Interactive from "@/app/components/Interactive";
export const metadata = {
  title: "Champions League player comparisons",
  alternates: { canonical: "https://www.thetouchlinedribble.in/compare" },
};
export default function Page() {
  return (
    <>
      <Header />
      <Interactive page="compare" />
      <Footer />
    </>
  );
}
