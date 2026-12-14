import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Download,
  Eye,
  LayoutGrid,
  List,
  Menu,
  Minus,
  MoveHorizontal,
  MoveVertical,
  Pencil,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trash2,
  User,
  X,
  type LucideProps,
} from "lucide-react";

/**
 * Vocabulário de ícones da interface, todo em cima do lucide-react. Passa por
 * aqui em vez de cada tela importar da biblioteca para o traço ficar num lugar
 * só — 16px e stroke 1.5 é o peso do texto do sistema.
 */
const styled =
  (Icon: (props: LucideProps) => React.ReactNode) => (props: LucideProps) =>
    <Icon size={16} strokeWidth={1.5} {...props} />;

export const PencilIcon = styled(Pencil);
export const TrashIcon = styled(Trash2);
export const PlusIcon = styled(Plus);
export const MinusIcon = styled(Minus);
export const CloseIcon = styled(X);
export const CheckIcon = styled(Check);
export const DownloadIcon = styled(Download);
export const CameraIcon = styled(Camera);
export const SparklesIcon = styled(Sparkles);
export const ArrowLeftIcon = styled(ArrowLeft);
export const ArrowRightIcon = styled(ArrowRight);
export const MoveHorizontalIcon = styled(MoveHorizontal);
export const MoveVerticalIcon = styled(MoveVertical);
export const EyeIcon = styled(Eye);
export const RetryIcon = styled(RotateCcw);
export const MenuIcon = styled(Menu);
export const GridIcon = styled(LayoutGrid);
export const ListIcon = styled(List);
export const CartIcon = styled(ShoppingBag);
export const UserIcon = styled(User);

// As marcas ficam à mão: o lucide não distribui logotipos.
const brand = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

type BrandProps = { className?: string; size?: number };

export function InstagramIcon({ className, size = 16 }: BrandProps) {
  return (
    <svg {...brand} width={size} height={size} className={className}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function WhatsAppIcon({ className, size = 16 }: BrandProps) {
  return (
    <svg {...brand} width={size} height={size} className={className}>
      <path d="M3.5 20.5l1.3-4a8 8 0 1 1 3 2.9z" />
      <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5.6 0 1-.5 1-1l-1.4-.7-1 .8a5.6 5.6 0 0 1-2.2-2.2l.8-1L11 9.5c-.5 0-1 .4-1 1z" />
    </svg>
  );
}

/** "G" colorido do Google (as cores fazem parte da marca). */
export function GoogleIcon({ className, size = 16 }: BrandProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.7-4.9H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.4a7.2 7.2 0 0 1 0-4.8V6.5h-4a12 12 0 0 0 0 11z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.5l4 3.1C6.3 6.8 8.9 4.8 12 4.8z" />
    </svg>
  );
}
