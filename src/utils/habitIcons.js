import {
  Apple,
  BookOpen,
  Brain,
  CheckCircle2,
  Code,
  Coffee,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Heart,
  Moon,
  Music,
  PenTool,
  Sparkles,
  Sprout,
  Sun,
  Target,
  Timer
} from 'lucide-react';

export const HABIT_ICON_OPTIONS = [
  { name: 'CheckCircle2', label: 'Padrão', Icon: CheckCircle2 },
  { name: 'BookOpen', label: 'Leitura', Icon: BookOpen },
  { name: 'Droplets', label: 'Água', Icon: Droplets },
  { name: 'Dumbbell', label: 'Treino', Icon: Dumbbell },
  { name: 'Timer', label: 'Foco', Icon: Timer },
  { name: 'Moon', label: 'Sono', Icon: Moon },
  { name: 'Sun', label: 'Manhã', Icon: Sun },
  { name: 'Flame', label: 'Energia', Icon: Flame },
  { name: 'Heart', label: 'Saúde', Icon: Heart },
  { name: 'Brain', label: 'Mente', Icon: Brain },
  { name: 'Apple', label: 'Nutrição', Icon: Apple },
  { name: 'Footprints', label: 'Caminhada', Icon: Footprints },
  { name: 'Sprout', label: 'Crescimento', Icon: Sprout },
  { name: 'Target', label: 'Meta', Icon: Target },
  { name: 'Code', label: 'Código', Icon: Code },
  { name: 'PenTool', label: 'Escrita', Icon: PenTool },
  { name: 'Music', label: 'Música', Icon: Music },
  { name: 'Coffee', label: 'Rotina', Icon: Coffee },
  { name: 'Sparkles', label: 'Destaque', Icon: Sparkles }
];

const ICON_BY_NAME = Object.fromEntries(HABIT_ICON_OPTIONS.map((i) => [i.name, i.Icon]));

export function getHabitIcon(iconName) {
  return ICON_BY_NAME[iconName] || CheckCircle2;
}
