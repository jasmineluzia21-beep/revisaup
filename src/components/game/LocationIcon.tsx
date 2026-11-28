import { BookOpen, FlaskConical, Hospital, Pill, Siren, Stethoscope, type LucideIcon } from "lucide-react";
import type { LocationId } from "@/lib/game/types";

export const LOCATION_ICONS: Record<LocationId, LucideIcon> = {
  ubs: Stethoscope,
  hospital: Hospital,
  laboratorio: FlaskConical,
  farmacia: Pill,
  biblioteca: BookOpen,
  emergencia: Siren,
};
