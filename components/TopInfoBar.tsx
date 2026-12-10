import { Clock, MapPin, MessageCircle } from "lucide-react";
import { useSettings } from "./SettingsProvider";

export default function TopInfoBar() {
  const { settings } = useSettings();

  const formatPhoneForWhatsApp = (phone: string) => phone.replace(/\D/g, "");

  return (
    <div className="relative z-50 w-full shrink-0 bg-black text-white text-xs md:text-[0.8125rem] xl:text-sm">
      <div className="container mx-auto px-4 py-1 md:py-1.5 xl:py-2.5 flex flex-wrap items-center justify-center gap-x-5 xl:gap-x-6 gap-y-2 text-center leading-relaxed">
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            settings.address,
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Abrir endereço no Google Maps"
          className="flex min-h-11 lg:min-h-0 w-full max-w-full items-center justify-center gap-1.5 text-center hover:opacity-80 transition-opacity sm:w-auto"
        >
          <MapPin className="h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0 text-primary" />
          <span className="min-w-0 break-words leading-snug">
            {settings.address}
          </span>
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
          className="hidden min-h-11 lg:min-h-0 items-center gap-1.5 px-2 hover:opacity-80 transition-opacity font-medium sm:flex"
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>Fale no WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
