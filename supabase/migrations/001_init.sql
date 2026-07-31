-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- clients
CREATE TABLE clients (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR NOT NULL,
  company         VARCHAR,
  address         TEXT,
  contact_phone   VARCHAR NOT NULL,
  contact_phone_2 VARCHAR,
  email           VARCHAR,
  created_at      TIMESTAMP DEFAULT now()
);

-- quotations
CREATE TABLE quotations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_number  VARCHAR UNIQUE NOT NULL,
  client_id         UUID NOT NULL REFERENCES clients(id),
  event_type        VARCHAR NOT NULL,
  venue             VARCHAR NOT NULL,
  event_date        DATE NOT NULL,
  event_time        TIME NOT NULL,
  pax               INTEGER NOT NULL,
  dining_style      VARCHAR NOT NULL,
  event_notes       TEXT,
  status            VARCHAR NOT NULL DEFAULT 'draft',
  unit_price        DECIMAL(12,2) NOT NULL DEFAULT 0,
  qty               INTEGER NOT NULL DEFAULT 1,
  subtotal          DECIMAL(12,2) NOT NULL DEFAULT 0,
  tax               DECIMAL(12,2) NOT NULL DEFAULT 0,
  discount          DECIMAL(12,2) NOT NULL DEFAULT 0,
  total             DECIMAL(12,2) NOT NULL DEFAULT 0,
  issue_date        DATE NOT NULL,
  valid_until       DATE NOT NULL,
  created_at        TIMESTAMP DEFAULT now()
);

-- quotation_items
CREATE TABLE quotation_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id  UUID NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
  menu_item     VARCHAR NOT NULL,
  notes         VARCHAR,
  sort_order    INTEGER NOT NULL DEFAULT 0
);

-- invoices
CREATE TABLE invoices (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number  VARCHAR UNIQUE NOT NULL,
  quotation_id    UUID REFERENCES quotations(id),
  client_id       UUID NOT NULL REFERENCES clients(id),
  event_type      VARCHAR NOT NULL,
  venue           VARCHAR NOT NULL,
  event_date      DATE NOT NULL,
  event_time      TIME NOT NULL,
  pax             INTEGER NOT NULL,
  dining_style    VARCHAR NOT NULL,
  unit_price      DECIMAL(12,2) NOT NULL DEFAULT 0,
  qty             INTEGER NOT NULL DEFAULT 1,
  subtotal        DECIMAL(12,2) NOT NULL DEFAULT 0,
  tax             DECIMAL(12,2) NOT NULL DEFAULT 0,
  discount        DECIMAL(12,2) NOT NULL DEFAULT 0,
  total           DECIMAL(12,2) NOT NULL DEFAULT 0,
  issue_date      DATE NOT NULL,
  due_date        DATE NOT NULL,
  status          VARCHAR NOT NULL DEFAULT 'unpaid',
  bank_name       VARCHAR NOT NULL DEFAULT 'CIMB',
  account_name    VARCHAR NOT NULL DEFAULT 'Jesrin Catering',
  account_number  VARCHAR NOT NULL DEFAULT '8008153909',
  created_at      TIMESTAMP DEFAULT now()
);

-- invoice_items
CREATE TABLE invoice_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id  UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  menu_item   VARCHAR NOT NULL,
  notes       VARCHAR,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- employees
CREATE TABLE employees (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR NOT NULL,
  ic_number       VARCHAR NOT NULL,
  position        VARCHAR,
  contact_phone   VARCHAR,
  bank_name       VARCHAR,
  bank_account    VARCHAR,
  daily_rate      DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at      TIMESTAMP DEFAULT now()
);

-- payslips
CREATE TABLE payslips (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payslip_number      VARCHAR UNIQUE NOT NULL,
  employee_id         UUID NOT NULL REFERENCES employees(id),
  business_name       VARCHAR NOT NULL DEFAULT 'Jesrin Catering',
  business_address    TEXT NOT NULL DEFAULT 'Ground Floor, Lot. 215, Jalan Haji Taha, 93400 Kuching, Sarawak.',
  period_month        SMALLINT CHECK (period_month BETWEEN 1 AND 12),
  period_year         SMALLINT CHECK (period_year  BETWEEN 2000 AND 2100),
  payment_date        DATE NOT NULL,
  daily_rate          DECIMAL(10,2) NOT NULL DEFAULT 0,
  days_worked         INTEGER NOT NULL DEFAULT 0,
  gross_pay           DECIMAL(10,2) NOT NULL DEFAULT 0,
  late_deduction      DECIMAL(10,2) NOT NULL DEFAULT 0,
  absent_deduction    DECIMAL(10,2) NOT NULL DEFAULT 0,
  damages_deduction   DECIMAL(10,2) NOT NULL DEFAULT 0,
  other_deduction     DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_deductions    DECIMAL(10,2) NOT NULL DEFAULT 0,
  net_pay             DECIMAL(10,2) NOT NULL DEFAULT 0,
  status              VARCHAR NOT NULL DEFAULT 'draft',
  created_at          TIMESTAMP DEFAULT now()
);

-- payslip_attendance
CREATE TABLE payslip_attendance (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payslip_id  UUID NOT NULL REFERENCES payslips(id) ON DELETE CASCADE,
  date        DATE NOT NULL,
  status      VARCHAR NOT NULL,
  remarks     VARCHAR,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- company_info (single-row config table)
CREATE TABLE company_info (
  id                  INTEGER PRIMARY KEY DEFAULT 1,
  name                VARCHAR NOT NULL DEFAULT 'Jesrin Catering',
  address             TEXT,
  phone               VARCHAR,
  email               VARCHAR,
  registration_number VARCHAR,
  bank_name           VARCHAR NOT NULL DEFAULT 'CIMB',
  account_name        VARCHAR NOT NULL DEFAULT 'Jesrin Catering',
  account_number      VARCHAR NOT NULL DEFAULT '8008153909',
  updated_at          TIMESTAMP DEFAULT now(),
  CONSTRAINT single_row CHECK (id = 1)
);

INSERT INTO company_info (id, name, address, phone, bank_name, account_name, account_number)
VALUES (
  1,
  'Jesrin Catering',
  'Ground Floor, Lot. 215, Jalan Haji Taha, 93400 Kuching, Sarawak.',
  '011-3334-2346',
  'CIMB',
  'Jesrin Catering',
  '8008153909'
);

-- Indexes
CREATE INDEX idx_quotations_client_id       ON quotations(client_id);
CREATE INDEX idx_quotations_status          ON quotations(status);
CREATE INDEX idx_quotation_items_quotation_id ON quotation_items(quotation_id);
CREATE INDEX idx_invoices_client_id         ON invoices(client_id);
CREATE INDEX idx_invoices_quotation_id      ON invoices(quotation_id);
CREATE INDEX idx_invoices_status            ON invoices(status);
CREATE INDEX idx_invoice_items_invoice_id   ON invoice_items(invoice_id);
CREATE INDEX idx_payslips_employee_id       ON payslips(employee_id);
CREATE INDEX idx_payslips_status            ON payslips(status);
CREATE INDEX idx_payslips_period            ON payslips(period_year, period_month);
CREATE INDEX idx_payslip_attendance_payslip_id ON payslip_attendance(payslip_id);
