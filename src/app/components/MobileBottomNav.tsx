import { Link, usePathname } from "@/lib/router-compat";
import { Home, Newspaper, Flame, User, Shield } from "lucide-react";
import { useUserPreferences } from "../hooks/useUserPreferences";
import { topicPath } from "../lib/contentPaths";

export function MobileBottomNav() {
    const pathname = usePathname() || "/";
    const { fanClub } = useUserPreferences();

    // Hide on admin page
    if (pathname.includes("pitchside-manage")) return null;

    const tabs = [
        { to: "/", label: "Home", icon: Home },
        { to: "/stories", label: "Stories", icon: Newspaper },
    ];

    if (fanClub?.name) {
        tabs.push({ 
            to: topicPath(fanClub.name), 
            label: fanClub.name.length > 8 ? fanClub.name.substring(0, 7) + "." : fanClub.name, 
            icon: Shield 
        });
    } else {
        tabs.push({ to: "/debates", label: "Debate", icon: Flame });
    }

    tabs.push({ to: "/profile", label: "Profile", icon: User });

    return (
        <nav className="fixed bottom-4 left-4 right-4 z-50 sm:hidden">
            <div className="bg-[#082e25] rounded-2xl shadow-lg border border-border pb-[max(0rem,calc(env(safe-area-inset-bottom)-1rem))]">
                <div className="flex items-center justify-around px-2 py-2">
                    {tabs.map((tab) => {
                        const isActive = tab.to === "/"
                            ? pathname === "/"
                            : pathname.startsWith(tab.to);

                        return (
                            <Link
                                key={tab.to}
                                to={tab.to}
                                aria-current={isActive ? "page" : undefined}
                                className={`flex flex-col items-center gap-1 px-1 py-1.5 rounded-2xl transition-all duration-300 min-w-[56px] ${
                                    isActive
                                        ? "text-[#c4f877] bg-[#c4f877]/5"
                                        : "text-white active:scale-95 hover:bg-black/5 dark:hover:bg-white/5"
                                }`}
                            >
                                <div className="relative">
                                    <tab.icon
                                        className={`w-5 h-5 transition-all duration-300 ${
                                            isActive ? "stroke-[2.5]" : "stroke-[1.5]"
                                        }`}
                                    />
                                    {isActive && (
                                        <div className="absolute -bottom-[6px] left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#c4f877]" />
                                    )}
                                </div>
                                <span className={`text-[11px] font-bold tracking-wide leading-tight transition-all duration-200 ${
                                    isActive ? "text-[#c4f877]" : ""
                                }`}>
                                    {tab.label}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </nav>
    );
}
