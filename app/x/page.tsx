import SocialEdition from "@/app/components/SocialEdition";
export const revalidate = 60;
export const metadata = {
  title: "Beyond the post | The Touchline Dribble",
  robots: { index: false, follow: true },
};
export default function Page() {
  return <SocialEdition source="x" />;
}
