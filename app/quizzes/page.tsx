import { Header } from "@/app/components/Header";
import { Footer } from "@/app/components/Footer";
import Interactive from "@/app/components/Interactive";
export const metadata = {
  title: "Football quizzes",
  alternates: { canonical: "https://www.thetouchlinedribble.in/quizzes" },
};
export default function Page() {
  return (
    <>
      <Header />
      <Interactive page="quizzes" />
      <Footer />
    </>
  );
}
