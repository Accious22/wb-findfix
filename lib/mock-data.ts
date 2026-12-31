/**
 * Shared mock data used until a screen is connected to live data (issue FF-12).
 * Screens that use it must show <SampleDataNotice /> (components/ui/sample-data-notice.tsx).
 *
 * Everything here is invented: names, emails (example.com), and phone numbers are not real.
 * Barangays are in Cabuyao, Laguna, the assumed pilot city. Prices are placeholders until the
 * catalog is set by the Admin (FF-22). IDs are readable strings; real IDs are UUIDs, so code
 * must never depend on an ID's format.
 */

import type {
  Customer,
  Job,
  JobPhoto,
  JobStatusHistory,
  Property,
  Review,
  Role,
  Service,
  ServiceArea,
  ServiceCategory,
  ServiceTier,
  Technician,
  TechnicianServiceArea,
  TechnicianSkill,
  UserWithRole,
} from "@/types";

// ---------------------------------------------------------------- Areas

export const mockAreas = [
  { id: "area-banay-banay", name: "Banay-Banay", city: "Cabuyao", is_active: true },
  { id: "area-pulo", name: "Pulo", city: "Cabuyao", is_active: true },
  { id: "area-sala", name: "Sala", city: "Cabuyao", is_active: true },
  { id: "area-mamatid", name: "Mamatid", city: "Cabuyao", is_active: true },
  { id: "area-marinig", name: "Marinig", city: "Cabuyao", is_active: true },
] satisfies ServiceArea[];

// ---------------------------------------------------------------- Users (all four roles)

export const mockUsers = [
  {
    id: "user-customer-ana",
    full_name: "Ana Reyes",
    email: "ana.reyes@example.com",
    phone: "+63 900 000 0001",
    area_id: "area-pulo",
    is_active: true,
    created_at: "2026-11-02T02:15:00Z",
    role: "customer",
  },
  {
    id: "user-customer-carlo",
    full_name: "Carlo Santos",
    email: "carlo.santos@example.com",
    phone: "+63 900 000 0002",
    area_id: "area-sala",
    is_active: true,
    created_at: "2026-11-05T06:40:00Z",
    role: "customer",
  },
  {
    id: "user-tech-ramon",
    full_name: "Ramon Dela Cruz",
    email: "ramon.delacruz@example.com",
    phone: "+63 900 000 0011",
    area_id: "area-pulo",
    is_active: true,
    created_at: "2026-10-20T01:00:00Z",
    role: "technician",
  },
  {
    id: "user-tech-liza",
    full_name: "Liza Mercado",
    email: "liza.mercado@example.com",
    phone: "+63 900 000 0012",
    area_id: "area-banay-banay",
    is_active: true,
    created_at: "2026-10-22T03:30:00Z",
    role: "technician",
  },
  {
    id: "user-tech-jun",
    full_name: "Jun Villanueva",
    email: "jun.villanueva@example.com",
    phone: "+63 900 000 0013",
    area_id: "area-mamatid",
    is_active: true,
    created_at: "2026-12-01T08:00:00Z",
    role: "technician",
  },
  {
    id: "user-coordinator-mia",
    full_name: "Mia Bautista",
    email: "mia.bautista@example.com",
    phone: "+63 900 000 0021",
    area_id: null,
    is_active: true,
    created_at: "2026-10-01T00:00:00Z",
    role: "coordinator",
  },
  {
    id: "user-admin-paolo",
    full_name: "Paolo Garcia",
    email: "paolo.garcia@example.com",
    phone: null,
    area_id: null,
    is_active: true,
    created_at: "2026-10-01T00:00:00Z",
    role: "admin",
  },
] satisfies UserWithRole[];

/** One sample account per role, for route guards and role dashboards before auth exists. */
export const mockUserByRole: Record<Role, UserWithRole> = {
  customer: mockUsers[0],
  technician: mockUsers[2],
  coordinator: mockUsers[5],
  admin: mockUsers[6],
};

export const mockCustomers = [
  { profile_id: "user-customer-ana", customer_type: "household" },
  { profile_id: "user-customer-carlo", customer_type: "landlord" },
] satisfies Customer[];

// ---------------------------------------------------------------- Catalog

export const mockCategories = [
  { id: "cat-aircon", name: "Aircon Cleaning", description: "Window and split-type aircon care.", commission_rate: null },
  { id: "cat-plumbing", name: "Plumbing", description: "Leaks, clogs, and fixture repair.", commission_rate: null },
  { id: "cat-electrical", name: "Electrical Repair", description: "Outlets, switches, and wiring faults.", commission_rate: 0.18 },
  { id: "cat-computer", name: "Computer Troubleshooting", description: "Laptop and desktop diagnosis and repair.", commission_rate: null },
] satisfies ServiceCategory[];

export const mockServices = [
  { id: "svc-aircon-split", category_id: "cat-aircon", name: "Split-type Aircon Cleaning", description: "Indoor and outdoor unit cleaning.", is_active: true },
  { id: "svc-plumbing-leak", category_id: "cat-plumbing", name: "Leak Repair", description: "Faucet, pipe, and toilet leaks.", is_active: true },
  { id: "svc-electrical-outlet", category_id: "cat-electrical", name: "Outlet and Switch Repair", description: "Replace or repair outlets and switches.", is_active: true },
  { id: "svc-computer-diagnosis", category_id: "cat-computer", name: "Computer Diagnosis and Repair", description: "Slow, crashing, or non-booting computers.", is_active: true },
] satisfies Service[];

export const mockTiers = [
  { id: "tier-aircon-basic", service_id: "svc-aircon-split", level: "basic", price: 800, inclusions: ["Filter and cover cleaning", "Visual check"], exclusions: ["Freon refill", "Parts"], warranty_days: 7 },
  { id: "tier-aircon-standard", service_id: "svc-aircon-split", level: "standard", price: 1500, inclusions: ["Chemical wash of indoor unit", "Outdoor unit cleaning", "Drain line flush"], exclusions: ["Freon refill", "Parts"], warranty_days: 14 },
  { id: "tier-aircon-complex", service_id: "svc-aircon-split", level: "complex", price: 2800, inclusions: ["Full overhaul of indoor and outdoor units", "Pressure check"], exclusions: ["Parts"], warranty_days: 30 },
  { id: "tier-plumbing-basic", service_id: "svc-plumbing-leak", level: "basic", price: 500, inclusions: ["One faucet or fitting", "Washer replacement"], exclusions: ["Pipe replacement", "Parts over 200 pesos"], warranty_days: 7 },
  { id: "tier-plumbing-standard", service_id: "svc-plumbing-leak", level: "standard", price: 1200, inclusions: ["Up to three fixtures", "Exposed pipe repair"], exclusions: ["Concealed pipes", "Parts"], warranty_days: 14 },
  { id: "tier-electrical-basic", service_id: "svc-electrical-outlet", level: "basic", price: 500, inclusions: ["One outlet or switch"], exclusions: ["Rewiring", "Parts"], warranty_days: 7 },
  { id: "tier-electrical-standard", service_id: "svc-electrical-outlet", level: "standard", price: 1100, inclusions: ["Up to four outlets or switches", "Circuit test"], exclusions: ["Panel work", "Parts"], warranty_days: 14 },
  { id: "tier-computer-basic", service_id: "svc-computer-diagnosis", level: "basic", price: 400, inclusions: ["Diagnosis", "Software cleanup"], exclusions: ["Data recovery", "Parts"], warranty_days: 7 },
  { id: "tier-computer-standard", service_id: "svc-computer-diagnosis", level: "standard", price: 900, inclusions: ["Diagnosis", "OS reinstall with driver setup"], exclusions: ["Data recovery", "Parts"], warranty_days: 14 },
] satisfies ServiceTier[];

// ---------------------------------------------------------------- Technicians

export const mockTechnicians = [
  { profile_id: "user-tech-ramon", status: "active", home_area_id: "area-pulo", experience_years: 8, bio: "Aircon and electrical specialist.", approved_at: "2026-10-25T02:00:00Z" },
  { profile_id: "user-tech-liza", status: "active", home_area_id: "area-banay-banay", experience_years: 5, bio: "Plumbing and household repairs.", approved_at: "2026-10-27T05:30:00Z" },
  { profile_id: "user-tech-jun", status: "pending", home_area_id: "area-mamatid", experience_years: 3, bio: "Computer repair technician.", approved_at: null },
] satisfies Technician[];

export const mockTechnicianSkills = [
  { technician_id: "user-tech-ramon", category_id: "cat-aircon" },
  { technician_id: "user-tech-ramon", category_id: "cat-electrical" },
  { technician_id: "user-tech-liza", category_id: "cat-plumbing" },
  { technician_id: "user-tech-jun", category_id: "cat-computer" },
] satisfies TechnicianSkill[];

export const mockTechnicianServiceAreas = [
  { technician_id: "user-tech-ramon", area_id: "area-pulo" },
  { technician_id: "user-tech-ramon", area_id: "area-sala" },
  { technician_id: "user-tech-liza", area_id: "area-banay-banay" },
  { technician_id: "user-tech-liza", area_id: "area-pulo" },
  { technician_id: "user-tech-liza", area_id: "area-sala" },
  { technician_id: "user-tech-jun", area_id: "area-mamatid" },
  { technician_id: "user-tech-jun", area_id: "area-marinig" },
] satisfies TechnicianServiceArea[];

// ---------------------------------------------------------------- Proof photos and ratings

/** Before and after proof photos (job_photos, REQ-TEC-05). Drawings stand in for real photos. */
export const mockJobPhotos = [
  { id: "photo-1-before", job_id: "job-1", uploaded_by: "user-tech-ramon", kind: "before", storage_path: "/sample-photos/aircon-before.svg", created_at: "2026-11-20T01:12:00Z" },
  { id: "photo-1-after", job_id: "job-1", uploaded_by: "user-tech-ramon", kind: "after", storage_path: "/sample-photos/aircon-after.svg", created_at: "2026-11-20T02:40:00Z" },
  { id: "photo-6-before", job_id: "job-6", uploaded_by: "user-tech-liza", kind: "before", storage_path: "/sample-photos/sink-before.svg", created_at: "2026-12-05T07:22:00Z" },
  { id: "photo-6-after", job_id: "job-6", uploaded_by: "user-tech-liza", kind: "after", storage_path: "/sample-photos/sink-after.svg", created_at: "2026-12-05T08:28:00Z" },
] satisfies JobPhoto[];

/** One review per job, by its customer (reviews, REQ-CUS-08). job-1 has none, so it can be rated. */
export const mockReviews = [
  { id: "review-56", job_id: "job-56", stars: 5, comment: "Quick and tidy. The valve has not dripped since.", created_at: "2026-11-11T07:00:00Z" },
  { id: "review-57", job_id: "job-57", stars: 5, comment: "Explained the fault before fixing it.", created_at: "2026-11-13T03:00:00Z" },
  { id: "review-58", job_id: "job-58", stars: 4, comment: null, created_at: "2026-11-16T09:00:00Z" },
] satisfies Review[];

// ---------------------------------------------------------------- Properties and jobs

export const mockProperties = [
  { id: "prop-ana-home", customer_id: "user-customer-ana", label: "Home", address_line: "12 Sampaguita St.", area_id: "area-pulo" },
  { id: "prop-carlo-unit-1", customer_id: "user-customer-carlo", label: "Apartment Unit 1", address_line: "45 Rizal Ave., Unit 1", area_id: "area-sala" },
  { id: "prop-carlo-unit-2", customer_id: "user-customer-carlo", label: "Apartment Unit 2", address_line: "45 Rizal Ave., Unit 2", area_id: "area-sala" },
] satisfies Property[];

/** Jobs across the lifecycle so screens can show every common status. */
export const mockJobs = [
  { id: "job-1", ticket: "FIX-2026-000001", customer_id: "user-customer-ana", property_id: "prop-ana-home", service_tier_id: "tier-aircon-standard", technician_id: "user-tech-ramon", status: "closed", scheduled_date: "2026-11-20", slot_start: "09:00", slot_end: "11:00", price_snapshot: 1500, commission_rate_snapshot: 0.15, is_urgent: false, description: "Aircon not cooling well.", created_at: "2026-11-18T03:10:00Z" },
  // Finished jobs with a rating (FF-58), so technician averages have something to average.
  { id: "job-56", ticket: "FIX-2026-000056", customer_id: "user-customer-ana", property_id: "prop-ana-home", service_tier_id: "tier-plumbing-basic", technician_id: "user-tech-liza", status: "closed", scheduled_date: "2026-11-11", slot_start: "13:00", slot_end: "15:00", price_snapshot: 500, commission_rate_snapshot: 0.15, is_urgent: false, description: "Shower valve dripping.", created_at: "2026-11-09T02:00:00Z" },
  { id: "job-57", ticket: "FIX-2026-000057", customer_id: "user-customer-carlo", property_id: "prop-carlo-unit-1", service_tier_id: "tier-electrical-standard", technician_id: "user-tech-ramon", status: "closed", scheduled_date: "2026-11-13", slot_start: "08:00", slot_end: "10:00", price_snapshot: 1100, commission_rate_snapshot: 0.18, is_urgent: false, description: "Two dead outlets in the kitchen.", created_at: "2026-11-11T05:00:00Z" },
  { id: "job-58", ticket: "FIX-2026-000058", customer_id: "user-customer-carlo", property_id: "prop-carlo-unit-2", service_tier_id: "tier-plumbing-standard", technician_id: "user-tech-liza", status: "closed", scheduled_date: "2026-11-16", slot_start: "10:00", slot_end: "12:00", price_snapshot: 1200, commission_rate_snapshot: 0.15, is_urgent: false, description: "Toilet and sink both leaking.", created_at: "2026-11-14T03:00:00Z" },
  { id: "job-2", ticket: "FIX-2026-000002", customer_id: "user-customer-carlo", property_id: "prop-carlo-unit-1", service_tier_id: "tier-plumbing-basic", technician_id: "user-tech-liza", status: "in_progress", scheduled_date: "2026-12-07", slot_start: "13:00", slot_end: "15:00", price_snapshot: 500, commission_rate_snapshot: 0.15, is_urgent: false, description: "Kitchen faucet dripping.", created_at: "2026-12-05T07:45:00Z" },
  { id: "job-3", ticket: "FIX-2026-000003", customer_id: "user-customer-ana", property_id: "prop-ana-home", service_tier_id: "tier-electrical-basic", technician_id: "user-tech-ramon", status: "assigned", scheduled_date: "2026-12-09", slot_start: "10:00", slot_end: "12:00", price_snapshot: 500, commission_rate_snapshot: 0.18, is_urgent: false, description: "Bedroom outlet sparks when plugging in.", created_at: "2026-12-06T01:20:00Z" },
  { id: "job-4", ticket: "FIX-2026-000004", customer_id: "user-customer-carlo", property_id: "prop-carlo-unit-2", service_tier_id: "tier-computer-standard", technician_id: null, status: "escalated", scheduled_date: "2026-12-10", slot_start: "14:00", slot_end: "16:00", price_snapshot: 900, commission_rate_snapshot: 0.15, is_urgent: false, description: "Office laptop will not boot.", created_at: "2026-12-06T09:00:00Z" },
  { id: "job-5", ticket: "FIX-2026-000005", customer_id: "user-customer-carlo", property_id: "prop-carlo-unit-1", service_tier_id: "tier-aircon-basic", technician_id: null, status: "requested", scheduled_date: "2026-12-12", slot_start: "08:00", slot_end: "10:00", price_snapshot: 800, commission_rate_snapshot: 0.15, is_urgent: false, description: null, created_at: "2026-12-07T00:30:00Z" },
  { id: "job-6", ticket: "FIX-2026-000006", customer_id: "user-customer-ana", property_id: "prop-ana-home", service_tier_id: "tier-plumbing-standard", technician_id: "user-tech-liza", status: "completed", scheduled_date: "2026-12-05", slot_start: "15:00", slot_end: "17:00", price_snapshot: 1200, commission_rate_snapshot: 0.15, is_urgent: true, description: "Water leaking under the sink, floor getting wet.", created_at: "2026-12-04T11:05:00Z" },
] satisfies Job[];

/** Status changes for each job, oldest first (job_status_history; FF-21 booking detail). */
export const mockJobStatusHistory = [
  { job_id: "job-1", from_status: null, to_status: "requested", actor_id: "user-customer-ana", note: null, created_at: "2026-11-18T03:10:00Z" },
  { job_id: "job-1", from_status: "requested", to_status: "awaiting_assignment", actor_id: null, note: null, created_at: "2026-11-18T03:10:05Z" },
  { job_id: "job-1", from_status: "awaiting_assignment", to_status: "assigned", actor_id: "user-tech-ramon", note: null, created_at: "2026-11-18T04:02:00Z" },
  { job_id: "job-1", from_status: "assigned", to_status: "en_route", actor_id: "user-tech-ramon", note: null, created_at: "2026-11-20T00:40:00Z" },
  { job_id: "job-1", from_status: "en_route", to_status: "arrived", actor_id: "user-tech-ramon", note: null, created_at: "2026-11-20T01:05:00Z" },
  { job_id: "job-1", from_status: "arrived", to_status: "in_progress", actor_id: "user-tech-ramon", note: null, created_at: "2026-11-20T01:10:00Z" },
  { job_id: "job-1", from_status: "in_progress", to_status: "completed", actor_id: "user-tech-ramon", note: "Before and after photos uploaded.", created_at: "2026-11-20T02:45:00Z" },
  { job_id: "job-1", from_status: "completed", to_status: "confirmed", actor_id: "user-customer-ana", note: null, created_at: "2026-11-20T05:00:00Z" },
  { job_id: "job-1", from_status: "confirmed", to_status: "closed", actor_id: "user-coordinator-mia", note: "Payment verified.", created_at: "2026-11-21T02:00:00Z" },
  { job_id: "job-56", from_status: null, to_status: "requested", actor_id: "user-customer-ana", note: null, created_at: "2026-11-09T02:00:00Z" },
  { job_id: "job-56", from_status: "requested", to_status: "awaiting_assignment", actor_id: null, note: null, created_at: "2026-11-09T02:00:05Z" },
  { job_id: "job-56", from_status: "awaiting_assignment", to_status: "assigned", actor_id: "user-tech-liza", note: null, created_at: "2026-11-09T02:20:00Z" },
  { job_id: "job-56", from_status: "assigned", to_status: "en_route", actor_id: "user-tech-liza", note: null, created_at: "2026-11-11T04:35:00Z" },
  { job_id: "job-56", from_status: "en_route", to_status: "arrived", actor_id: "user-tech-liza", note: null, created_at: "2026-11-11T05:00:00Z" },
  { job_id: "job-56", from_status: "arrived", to_status: "in_progress", actor_id: "user-tech-liza", note: null, created_at: "2026-11-11T05:05:00Z" },
  { job_id: "job-56", from_status: "in_progress", to_status: "completed", actor_id: "user-tech-liza", note: "Before and after photos uploaded.", created_at: "2026-11-11T06:10:00Z" },
  { job_id: "job-56", from_status: "completed", to_status: "confirmed", actor_id: "user-customer-ana", note: null, created_at: "2026-11-11T07:00:00Z" },
  { job_id: "job-56", from_status: "confirmed", to_status: "closed", actor_id: "user-coordinator-mia", note: "Payment verified.", created_at: "2026-11-12T01:00:00Z" },
  { job_id: "job-57", from_status: null, to_status: "requested", actor_id: "user-customer-carlo", note: null, created_at: "2026-11-11T05:00:00Z" },
  { job_id: "job-57", from_status: "requested", to_status: "awaiting_assignment", actor_id: null, note: null, created_at: "2026-11-11T05:00:05Z" },
  { job_id: "job-57", from_status: "awaiting_assignment", to_status: "assigned", actor_id: "user-tech-ramon", note: null, created_at: "2026-11-11T05:25:00Z" },
  { job_id: "job-57", from_status: "assigned", to_status: "en_route", actor_id: "user-tech-ramon", note: null, created_at: "2026-11-12T23:40:00Z" },
  { job_id: "job-57", from_status: "en_route", to_status: "arrived", actor_id: "user-tech-ramon", note: null, created_at: "2026-11-13T00:00:00Z" },
  { job_id: "job-57", from_status: "arrived", to_status: "in_progress", actor_id: "user-tech-ramon", note: null, created_at: "2026-11-13T00:05:00Z" },
  { job_id: "job-57", from_status: "in_progress", to_status: "completed", actor_id: "user-tech-ramon", note: "Before and after photos uploaded.", created_at: "2026-11-13T01:40:00Z" },
  { job_id: "job-57", from_status: "completed", to_status: "confirmed", actor_id: "user-customer-carlo", note: null, created_at: "2026-11-13T03:00:00Z" },
  { job_id: "job-57", from_status: "confirmed", to_status: "closed", actor_id: "user-coordinator-mia", note: "Payment verified.", created_at: "2026-11-14T02:00:00Z" },
  { job_id: "job-58", from_status: null, to_status: "requested", actor_id: "user-customer-carlo", note: null, created_at: "2026-11-14T03:00:00Z" },
  { job_id: "job-58", from_status: "requested", to_status: "awaiting_assignment", actor_id: null, note: null, created_at: "2026-11-14T03:00:05Z" },
  { job_id: "job-58", from_status: "awaiting_assignment", to_status: "assigned", actor_id: "user-tech-liza", note: null, created_at: "2026-11-14T03:30:00Z" },
  { job_id: "job-58", from_status: "assigned", to_status: "en_route", actor_id: "user-tech-liza", note: null, created_at: "2026-11-16T01:35:00Z" },
  { job_id: "job-58", from_status: "en_route", to_status: "arrived", actor_id: "user-tech-liza", note: null, created_at: "2026-11-16T02:00:00Z" },
  { job_id: "job-58", from_status: "arrived", to_status: "in_progress", actor_id: "user-tech-liza", note: null, created_at: "2026-11-16T02:05:00Z" },
  { job_id: "job-58", from_status: "in_progress", to_status: "completed", actor_id: "user-tech-liza", note: "Before and after photos uploaded.", created_at: "2026-11-16T03:50:00Z" },
  { job_id: "job-58", from_status: "completed", to_status: "confirmed", actor_id: "user-customer-carlo", note: null, created_at: "2026-11-16T09:00:00Z" },
  { job_id: "job-58", from_status: "confirmed", to_status: "closed", actor_id: "user-coordinator-mia", note: "Payment verified.", created_at: "2026-11-17T02:00:00Z" },
  { job_id: "job-2", from_status: null, to_status: "requested", actor_id: "user-customer-carlo", note: null, created_at: "2026-12-05T07:45:00Z" },
  { job_id: "job-2", from_status: "requested", to_status: "awaiting_assignment", actor_id: null, note: null, created_at: "2026-12-05T07:45:05Z" },
  { job_id: "job-2", from_status: "awaiting_assignment", to_status: "assigned", actor_id: "user-tech-liza", note: null, created_at: "2026-12-05T08:30:00Z" },
  { job_id: "job-2", from_status: "assigned", to_status: "in_progress", actor_id: "user-tech-liza", note: null, created_at: "2026-12-07T05:15:00Z" },
  { job_id: "job-3", from_status: null, to_status: "requested", actor_id: "user-customer-ana", note: null, created_at: "2026-12-06T01:20:00Z" },
  { job_id: "job-3", from_status: "requested", to_status: "awaiting_assignment", actor_id: null, note: null, created_at: "2026-12-06T01:20:05Z" },
  { job_id: "job-3", from_status: "awaiting_assignment", to_status: "assigned", actor_id: "user-tech-ramon", note: null, created_at: "2026-12-06T02:10:00Z" },
  { job_id: "job-4", from_status: null, to_status: "requested", actor_id: "user-customer-carlo", note: null, created_at: "2026-12-06T09:00:00Z" },
  { job_id: "job-4", from_status: "requested", to_status: "awaiting_assignment", actor_id: null, note: null, created_at: "2026-12-06T09:00:05Z" },
  { job_id: "job-4", from_status: "awaiting_assignment", to_status: "escalated", actor_id: null, note: "All offers expired.", created_at: "2026-12-06T13:00:00Z" },
  { job_id: "job-5", from_status: null, to_status: "requested", actor_id: "user-customer-carlo", note: null, created_at: "2026-12-07T00:30:00Z" },
  { job_id: "job-6", from_status: null, to_status: "requested", actor_id: "user-customer-ana", note: null, created_at: "2026-12-04T11:05:00Z" },
  { job_id: "job-6", from_status: "requested", to_status: "awaiting_assignment", actor_id: null, note: null, created_at: "2026-12-04T11:05:05Z" },
  { job_id: "job-6", from_status: "awaiting_assignment", to_status: "assigned", actor_id: "user-tech-liza", note: null, created_at: "2026-12-04T11:40:00Z" },
  { job_id: "job-6", from_status: "assigned", to_status: "in_progress", actor_id: "user-tech-liza", note: null, created_at: "2026-12-05T07:20:00Z" },
  { job_id: "job-6", from_status: "in_progress", to_status: "completed", actor_id: "user-tech-liza", note: "Before and after photos uploaded.", created_at: "2026-12-05T08:30:00Z" },
] satisfies JobStatusHistory[];
