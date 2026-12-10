import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Button, Card, Input, JOB_STATUSES, Select, StatusBadge, Table, type TableColumn } from "@/components/ui";
import { formatCurrency } from "@/lib/utils";
import { InteractiveDemo } from "./interactive-demo";

export const metadata: Metadata = { title: "UI components" };

type SampleJob = { id: string; service: string; customer: string; price: number; status: (typeof JOB_STATUSES)[number] };

// Sample data for the demo only.
const sampleJobs: SampleJob[] = [
  { id: "JOB-1001", service: "Aircon cleaning", customer: "Maria Santos", price: 1200, status: "Assigned" },
  { id: "JOB-1002", service: "Laptop screen repair", customer: "Jose Reyes", price: 3500, status: "In Progress" },
  { id: "JOB-1003", service: "Plumbing leak fix", customer: "Ana Cruz", price: 900, status: "Escalated" },
  { id: "JOB-1004", service: "Washing machine repair", customer: "Mark Dela Cruz", price: 1800, status: "Closed" },
];

const jobColumns: TableColumn<SampleJob>[] = [
  { key: "id", header: "Job" },
  { key: "service", header: "Service" },
  { key: "customer", header: "Customer" },
  { key: "price", header: "Price", align: "right", render: (job) => formatCurrency(job.price) },
  { key: "status", header: "Status", render: (job) => <StatusBadge status={job.status} /> },
];

const categories = [
  { value: "aircon", label: "Aircon" },
  { value: "appliances", label: "Appliances" },
  { value: "electronics", label: "Electronics" },
  { value: "plumbing", label: "Plumbing" },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function UiDemoPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">UI components</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Shared building blocks from <code className="font-mono text-sm">components/ui</code>. Import them with{" "}
          <code className="font-mono text-sm">import {"{ Button }"} from &quot;@/components/ui&quot;</code>.
        </p>
      </header>

      <Section title="Button">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
          <Button loading>Saving</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
        </div>
        <div className="max-w-sm">
          <Button fullWidth size="lg">
            Full width (phones)
          </Button>
        </div>
      </Section>

      <Section title="Input and select">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input name="demo-name" label="Full name" placeholder="Juan Dela Cruz" required />
          <Input name="demo-email" type="email" label="Email" placeholder="you@example.com" hint="We send booking updates here." />
          <Input name="demo-phone" type="tel" label="Mobile number" defaultValue="0917" error="Enter an 11-digit mobile number." />
          <Input name="demo-disabled" label="Disabled" defaultValue="Read only" disabled />
          <Select name="demo-category" label="Service category" placeholder="Choose a category" options={categories} required />
          <Select name="demo-category-error" label="With error" placeholder="Choose a category" options={categories} error="Pick a category." />
        </div>
      </Section>

      <Section title="Status badge">
        <div className="flex flex-wrap gap-2">
          {JOB_STATUSES.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge tone="success">Verified</StatusBadge>
          <StatusBadge tone="warning">Pending review</StatusBadge>
          <StatusBadge tone="danger">Suspended</StatusBadge>
        </div>
      </Section>

      <Section title="Table">
        <Table caption="Sample jobs" columns={jobColumns} rows={sampleJobs} rowKey={(job) => job.id} />
        <Table caption="Empty table" columns={jobColumns} rows={[]} rowKey={(job) => job.id} emptyMessage="No jobs yet." />
      </Section>

      <Section title="Card">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card
            title="Aircon cleaning"
            description="Split type, 1.5 HP"
            action={<StatusBadge status="Assigned" />}
            footer={
              <>
                <Button variant="secondary" size="sm">
                  Reschedule
                </Button>
                <Button size="sm">Track job</Button>
              </>
            }
          >
            <p className="text-sm text-gray-600 dark:text-gray-400">Dec 12, 2026, 10:00 AM · {formatCurrency(1200)}</p>
          </Card>
          <Card title="Plain card">
            <p className="text-sm text-gray-600 dark:text-gray-400">A card with only a title and content.</p>
          </Card>
        </div>
      </Section>

      <Section title="Modal and toast">
        <InteractiveDemo />
      </Section>
    </main>
  );
}
