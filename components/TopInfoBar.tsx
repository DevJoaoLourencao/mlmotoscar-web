import { Clock, MapPin, MessageCircle } from "lucide-react";
import { useSettings } from "./SettingsProvider";

export default function TopInfoBar() {
  const { settings } = useSettings();

  const formatPhoneForWhatsApp = (phone: string) => phone.replace(/\D/g, "");

  return (
    <div className="relative z-50 w-full shrink-0 bg-black text-white text-xs md:text-sm">
      <div className="container mx-auto px-4 py-2.5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-center leading-relaxed">
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            settings.address,
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:flex items-center gap-1.5 hover:opacity-80 transition-opacity"
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>{settings.address}</span>
        </a>

        <span className="hidden md:flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>
            {settings.openingHoursWeekdays} e {settings.openingHoursWeekend}
          </span>
        </span>

        <a
          href={`https://wa.me/55${formatPhoneForWhatsApp(settings.phonePrimary)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 hover:opacity-80 transition-opacity font-medium"
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>Fale no WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
