import type { ComponentChildren } from 'preact';

type IconProps = {
  children: ComponentChildren;
  size?: number;
};

function Icon({ children, size = 20 }: IconProps) {
  return (
    <svg
      class="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function ArrowRightIcon() {
  return (
    <Icon size={18}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </Icon>
  );
}

export function ArrowDownIcon() {
  return (
    <Icon size={18}>
      <path d="M12 5v14" />
      <path d="m6 13 6 6 6-6" />
    </Icon>
  );
}

export function ArrowUpRightIcon() {
  return (
    <Icon size={18}>
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </Icon>
  );
}

export function EyeIcon() {
  return (
    <Icon size={18}>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.6" />
    </Icon>
  );
}

export function EyeOffIcon() {
  return (
    <Icon size={18}>
      <path d="m4 4 16 16" />
      <path d="M9.9 5.7A9.7 9.7 0 0 1 12 5.5c6 0 9.5 6 9.5 6a16 16 0 0 1-3.2 3.8" />
      <path d="M6.2 7.8A16.8 16.8 0 0 0 2.5 11.5s3.5 6 9.5 6c1.1 0 2.1-.2 3-.5" />
      <path d="M10.2 10.2a2.6 2.6 0 0 0 3.6 3.6" />
    </Icon>
  );
}

export function MailIcon() {
  return (
    <Icon size={18}>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4.5 8 7.5 5.4L19.5 8" />
    </Icon>
  );
}

export function LockIcon() {
  return (
    <Icon size={18}>
      <rect x="4.5" y="10" width="15" height="10.5" rx="3" />
      <path d="M8 10V7.8a4 4 0 0 1 8 0V10" />
      <path d="M12 14.3v2.2" />
    </Icon>
  );
}

export function GlobeIcon() {
  return (
    <Icon size={16}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18Z" />
    </Icon>
  );
}

export function LogOutIcon() {
  return (
    <Icon size={18}>
      <path d="M10 5H6.5A2.5 2.5 0 0 0 4 7.5v9A2.5 2.5 0 0 0 6.5 19H10" />
      <path d="m14.5 8.5 3.5 3.5-3.5 3.5" />
      <path d="M18 12H9" />
    </Icon>
  );
}

export function GridIcon() {
  return (
    <Icon>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </Icon>
  );
}

export function HangerIcon() {
  return (
    <Icon>
      <path d="M12 10V8.5a2.5 2.5 0 1 1 2.5 2.5c-.9.2-1.5.7-1.5 1.5v.8" />
      <path d="m12 13.3-9 4.8a1.2 1.2 0 0 0 .6 2.2h16.8a1.2 1.2 0 0 0 .6-2.2l-9-4.8Z" />
    </Icon>
  );
}

export function BagIcon() {
  return (
    <Icon>
      <path d="M5.5 8h13l1 11.5h-15L5.5 8Z" />
      <path d="M9 9V7a3 3 0 0 1 6 0v2" />
    </Icon>
  );
}

export function BoxIcon() {
  return (
    <Icon>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
      <path d="m4.3 7.7 7.7 4.2 7.7-4.2" />
      <path d="M12 12v9" />
    </Icon>
  );
}

export function TagIcon() {
  return (
    <Icon>
      <path d="M20 13.5 13.2 20.3a2 2 0 0 1-2.8 0L3.8 13.7a2 2 0 0 1-.6-1.4V5.5a2 2 0 0 1 2-2h6.8a2 2 0 0 1 1.4.6l6.6 6.6a2 2 0 0 1 0 2.8Z" />
      <circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none" />
    </Icon>
  );
}

export function AlertIcon() {
  return (
    <Icon>
      <path d="M10.3 4.2 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4.5" />
      <path d="M12 17h.01" />
    </Icon>
  );
}

export function SparkleIcon() {
  return (
    <Icon size={17}>
      <path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z" />
      <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
    </Icon>
  );
}

export function CloseIcon() {
  return (
    <Icon size={18}>
      <path d="m6 6 12 12" />
      <path d="M18 6 6 18" />
    </Icon>
  );
}

export function CheckIcon() {
  return (
    <Icon size={18}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Icon>
  );
}

export function BellIcon() {
  return (
    <Icon size={18}>
      <path d="M6 9a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 13 6 9Z" />
      <path d="M10 18a2 2 0 0 0 4 0" />
    </Icon>
  );
}

export function PlusIcon() {
  return (
    <Icon size={18}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Icon>
  );
}

export function TrashIcon() {
  return (
    <Icon size={18}>
      <path d="M4 7h16" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
      <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    </Icon>
  );
}
