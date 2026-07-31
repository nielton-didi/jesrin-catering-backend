-- attendance_sheets
CREATE TABLE attendance_sheets (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id           UUID NOT NULL REFERENCES employees(id),
  period_month          SMALLINT NOT NULL CHECK (period_month BETWEEN 1 AND 12),
  period_year           SMALLINT NOT NULL CHECK (period_year BETWEEN 2000 AND 2100),
  days_worked           NUMERIC(5,1) NOT NULL DEFAULT 0,
  generated_payslip_id  UUID REFERENCES payslips(id) ON DELETE SET NULL,
  created_at            TIMESTAMP DEFAULT now(),
  CONSTRAINT uq_attendance_sheets_employee_period UNIQUE (employee_id, period_month, period_year)
);

-- attendance_records
CREATE TABLE attendance_records (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_sheet_id   UUID NOT NULL REFERENCES attendance_sheets(id) ON DELETE CASCADE,
  date                  DATE NOT NULL,
  status                VARCHAR NOT NULL,
  remarks               VARCHAR,
  sort_order            INTEGER NOT NULL DEFAULT 0
);

-- soft link from payslip back to the sheet it was generated from
ALTER TABLE payslips ADD COLUMN attendance_sheet_id UUID REFERENCES attendance_sheets(id) ON DELETE SET NULL;

-- days_worked can now include half-day increments
ALTER TABLE payslips ALTER COLUMN days_worked TYPE NUMERIC(5,1);

-- Indexes
CREATE INDEX idx_attendance_sheets_employee_id ON attendance_sheets(employee_id);
CREATE INDEX idx_attendance_sheets_period ON attendance_sheets(period_year, period_month);
CREATE INDEX idx_attendance_records_attendance_sheet_id ON attendance_records(attendance_sheet_id);
CREATE INDEX idx_payslips_attendance_sheet_id ON payslips(attendance_sheet_id);
