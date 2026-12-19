import { Header } from "@/app/components/Header";
import { Footer } from "@/app/components/Footer";
import Interactive from "@/app/components/Interactive";
export const metadata = {
  title: "Blind player comparisons",
  alternates: { canonical: "https://www.thetouchlinedribble.in/blind" },
};
export default function Page() {
  return (
    <>
      <Header />
      <Interactive page="blind" />
      <Footer />
    </>
  );
}
