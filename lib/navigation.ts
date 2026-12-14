import type { Role } from "@/types";

/** Display name of each role. */
export const ROLE_LABEL: Record<Role, string> = {
  customer: "Customer",
  technician: "Technician",
  coordinator: "Coordinator",
  admin: "Admin",
};

export type NavItem = {
  label: string;
  href: string;
  /** False until the screen is built; shown as "Soon" instead of a broken link. */
  available: boolean;
};

/** Navigation for each role (FF-10). Items flip to available as their issues land. */
export const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  customer: [
    { label: "Home", href: "/customer", available: true },
    { label: "Services", href: "/customer/services", available: true },
<<<<<<< HEAD
    { label: "My jobs", href: "/customer/jobs", available: true },
    { label: "Profile", href: "/profile", available: false }, // FF-13
=======
    { label: "My jobs", href: "/customer/jobs", available: false }, // FF-21
    { label: "Profile", href: "/profile", available: true },
>>>>>>> origin/dev
  ],
  technician: [
    { label: "Home", href: "/technician", available: true },
    { label: "Offers", href: "/technician/offers", available: false },
    { label: "Jobs", href: "/technician/jobs", available: false },
    { label: "Profile", href: "/profile", available: true },
  ],
  coordinator: [
    { label: "Home", href: "/coordinator", available: true },
    { label: "Dispatch", href: "/coordinator/dispatch", available: false }, // FF-34
    { label: "Payments", href: "/coordinator/payments", available: false },
    { label: "Profile", href: "/profile", available: true },
  ],
  admin: [
    { label: "Home", href: "/admin", available: true },
    { label: "Users", href: "/admin/users", available: false },
    { label: "Catalog", href: "/admin/catalog", available: false },
    { label: "Profile", href: "/profile", available: true },
  ],
};
