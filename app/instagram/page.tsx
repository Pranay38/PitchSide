import SocialEdition from "@/app/components/SocialEdition";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Behind the Reels | The Touchline Dribble",
  robots: { index: false, follow: true },
};
export default function Page() {
  return <SocialEdition source="instagram" />;
}
