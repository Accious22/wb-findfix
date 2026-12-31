/**
 * Sample notifications used until the notifications table lands (FF-46). Kept next to
 * lib/mock-data.ts with the same rules: everything is invented, and any screen that shows it
 * must show <SampleDataNotice />. Each one matches an entry in mockJobStatusHistory.
 */

import type { Notification } from "@/types";

export const mockNotifications = [
  // Customer: Ana Reyes
  { id: "ntf-1", recipient_id: "user-customer-ana", job_id: "job-1", type: "payment_verified", title: "Payment verified", body: "Your payment for FIX-2026-000001 is verified and the job is closed.", read_at: "2026-11-21T03:00:00Z", created_at: "2026-11-21T02:00:00Z" },
  { id: "ntf-2", recipient_id: "user-customer-ana", job_id: "job-6", type: "status_changed", title: "Job completed", body: "Liza Mercado finished FIX-2026-000006. Check the work and confirm it.", read_at: null, created_at: "2026-12-05T08:30:00Z" },
  { id: "ntf-3", recipient_id: "user-customer-ana", job_id: "job-3", type: "job_assigned", title: "Technician assigned", body: "Ramon Dela Cruz will handle FIX-2026-000003.", read_at: "2026-12-06T02:30:00Z", created_at: "2026-12-06T02:10:00Z" },
  { id: "ntf-4", recipient_id: "user-customer-ana", job_id: "job-8", type: "job_assigned", title: "Technician assigned", body: "Ramon Dela Cruz will handle FIX-2026-000008.", read_at: null, created_at: "2026-12-10T02:40:00Z" },

  // Customer: Carlo Santos (never shown to Ana)
  { id: "ntf-5", recipient_id: "user-customer-carlo", job_id: "job-2", type: "status_changed", title: "Work in progress", body: "Liza Mercado started work on FIX-2026-000002.", read_at: null, created_at: "2026-12-07T05:15:00Z" },

  // Technician: Ramon Dela Cruz
  { id: "ntf-6", recipient_id: "user-tech-ramon", job_id: "job-1", type: "payment_verified", title: "Payment verified", body: "The payment for FIX-2026-000001 is verified and the job is closed.", read_at: "2026-11-21T04:00:00Z", created_at: "2026-11-21T02:00:00Z" },
  { id: "ntf-7", recipient_id: "user-tech-ramon", job_id: "job-3", type: "job_assigned", title: "Job assigned to you", body: "FIX-2026-000003 is on your schedule.", read_at: "2026-12-06T02:20:00Z", created_at: "2026-12-06T02:10:00Z" },
  { id: "ntf-8", recipient_id: "user-tech-ramon", job_id: "job-8", type: "offer_received", title: "New job offer", body: "Split-type Aircon Cleaning in Pulo (FIX-2026-000008).", read_at: null, created_at: "2026-12-10T02:00:05Z" },
  { id: "ntf-9", recipient_id: "user-tech-ramon", job_id: "job-8", type: "job_assigned", title: "Job assigned to you", body: "FIX-2026-000008 is on your schedule.", read_at: null, created_at: "2026-12-10T02:40:00Z" },

  // Coordinator: Mia Bautista
  { id: "ntf-10", recipient_id: "user-coordinator-mia", job_id: "job-6", type: "status_changed", title: "Job completed", body: "Liza Mercado finished FIX-2026-000006. The customer has not confirmed it yet.", read_at: "2026-12-05T09:00:00Z", created_at: "2026-12-05T08:30:00Z" },
  { id: "ntf-11", recipient_id: "user-coordinator-mia", job_id: "job-4", type: "status_changed", title: "Job escalated", body: "All offers for FIX-2026-000004 expired. Assign a technician by hand.", read_at: null, created_at: "2026-12-06T13:00:00Z" },

  // Admin: Paolo Garcia
  { id: "ntf-12", recipient_id: "user-admin-paolo", job_id: "job-1", type: "status_changed", title: "Job closed", body: "FIX-2026-000001 is closed after its payment was verified.", read_at: "2026-11-21T05:00:00Z", created_at: "2026-11-21T02:00:00Z" },
  { id: "ntf-13", recipient_id: "user-admin-paolo", job_id: "job-4", type: "status_changed", title: "Job escalated", body: "No technician accepted FIX-2026-000004.", read_at: null, created_at: "2026-12-06T13:00:00Z" },
] satisfies Notification[];
