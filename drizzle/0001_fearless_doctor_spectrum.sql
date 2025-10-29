CREATE TYPE "public"."billing_cycle" AS ENUM('profile', 'fixed', 'monthly');--> statement-breakpoint
CREATE TYPE "public"."customer_status" AS ENUM('active', 'suspended', 'terminated');--> statement-breakpoint
CREATE TYPE "public"."device_status" AS ENUM('online', 'offline', 'warning', 'error');--> statement-breakpoint
CREATE TYPE "public"."device_type" AS ENUM('olt', 'router', 'mikrotik', 'switch', 'access_point', 'onu');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('male', 'female');--> statement-breakpoint
CREATE TYPE "public"."invoice_status" AS ENUM('draft', 'issued', 'paid', 'overdue', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('tripay', 'duitku', 'manual', 'transfer');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('pending', 'success', 'failed', 'expired');--> statement-breakpoint
CREATE TYPE "public"."reconnection_method" AS ENUM('from_isolation_date', 'from_payment_date');--> statement-breakpoint
CREATE TYPE "public"."service_status" AS ENUM('active', 'suspended', 'terminated');--> statement-breakpoint
CREATE TYPE "public"."ticket_priority" AS ENUM('low', 'medium', 'high', 'urgent');--> statement-breakpoint
CREATE TYPE "public"."ticket_status" AS ENUM('open', 'in_progress', 'resolved', 'closed');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('admin', 'technician', 'customer');--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" text NOT NULL,
	"old_values" jsonb,
	"new_values" jsonb,
	"ip_address" text,
	"user_agent" text,
	"isp_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "background_job" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"data" jsonb NOT NULL,
	"opts" jsonb,
	"status" text DEFAULT 'waiting' NOT NULL,
	"result" jsonb,
	"error" text,
	"progress" integer DEFAULT 0,
	"started_at" timestamp,
	"completed_at" timestamp,
	"failed_at" timestamp,
	"next_run_at" timestamp,
	"attempts" integer DEFAULT 0,
	"max_attempts" integer DEFAULT 3,
	"cron_expression" text,
	"isp_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "billing_profile" (
	"id" text PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"name" text NOT NULL,
	"cycle_type" "billing_cycle" NOT NULL,
	"due_days" integer DEFAULT 5 NOT NULL,
	"enable_tax" boolean DEFAULT false NOT NULL,
	"tax_rate" numeric(5, 2) DEFAULT 0,
	"auto_billing" boolean DEFAULT true NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"isp_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customer" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"customer_id" text NOT NULL,
	"nik" text,
	"gender" "gender",
	"birth_date" timestamp,
	"company" text,
	"tax_id" text,
	"status" "customer_status" DEFAULT 'active' NOT NULL,
	"registration_date" timestamp DEFAULT now() NOT NULL,
	"notes" text,
	"isp_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "customer_customer_id_unique" UNIQUE("customer_id"),
	CONSTRAINT "customer_nik_unique" UNIQUE("nik")
);
--> statement-breakpoint
CREATE TABLE "customer_service" (
	"id" text PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"package_id" text NOT NULL,
	"service_id" text NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	"ip_address" text,
	"mac_address" text,
	"activation_date" timestamp DEFAULT now() NOT NULL,
	"status" "service_status" DEFAULT 'active' NOT NULL,
	"billing_cycle" "billing_cycle" NOT NULL,
	"reconnection_method" "reconnection_method" DEFAULT 'from_isolation_date' NOT NULL,
	"isolation_date" timestamp,
	"last_invoice_date" timestamp,
	"next_invoice_date" timestamp,
	"isolation_user_group" text,
	"nas_id" text,
	"mikrotik_profile" text,
	"isp_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "customer_service_service_id_unique" UNIQUE("service_id"),
	CONSTRAINT "customer_service_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "hotspot_voucher" (
	"id" text PRIMARY KEY NOT NULL,
	"voucher_code" text NOT NULL,
	"package_id" text NOT NULL,
	"profile" text NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"time_limit" text,
	"data_limit" text,
	"uptime_limit" text,
	"status" text DEFAULT 'available' NOT NULL,
	"used_at" timestamp,
	"used_by" text,
	"expires_at" timestamp,
	"generated_by" text NOT NULL,
	"qr_code" text,
	"isp_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "hotspot_voucher_voucher_code_unique" UNIQUE("voucher_code"),
	CONSTRAINT "hotspot_voucher_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "invoice" (
	"id" text PRIMARY KEY NOT NULL,
	"invoice_number" text NOT NULL,
	"customer_id" text NOT NULL,
	"service_id" text NOT NULL,
	"billing_profile_id" text NOT NULL,
	"period_start" timestamp NOT NULL,
	"period_end" timestamp NOT NULL,
	"due_date" timestamp NOT NULL,
	"issue_date" timestamp DEFAULT now() NOT NULL,
	"subtotal" numeric(10, 2) NOT NULL,
	"tax_amount" numeric(10, 2) DEFAULT 0,
	"total_amount" numeric(10, 2) NOT NULL,
	"paid_amount" numeric(10, 2) DEFAULT 0,
	"status" "invoice_status" DEFAULT 'draft' NOT NULL,
	"items" jsonb NOT NULL,
	"notes" text,
	"isp_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "invoice_invoice_number_unique" UNIQUE("invoice_number")
);
--> statement-breakpoint
CREATE TABLE "isp_configuration" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"display_name" text NOT NULL,
	"domain" text,
	"logo" text,
	"contact_email" text,
	"contact_phone" text,
	"address" text,
	"tax_enabled" boolean DEFAULT false NOT NULL,
	"tax_rate" numeric(5, 2) DEFAULT 0,
	"currency" text DEFAULT 'IDR' NOT NULL,
	"timezone" text DEFAULT 'Asia/Jakarta' NOT NULL,
	"date_format" text DEFAULT 'DD/MM/YYYY' NOT NULL,
	"settings" jsonb,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "network_device" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"type" "device_type" NOT NULL,
	"brand" text,
	"model" text,
	"ip_address" text NOT NULL,
	"port" integer DEFAULT 161,
	"username" text NOT NULL,
	"password" text NOT NULL,
	"snmp_community" text,
	"location" text,
	"coordinates" text,
	"status" "device_status" DEFAULT 'offline' NOT NULL,
	"last_seen" timestamp,
	"configuration" jsonb,
	"metadata" jsonb,
	"isp_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "network_device_ip_address_unique" UNIQUE("ip_address")
);
--> statement-breakpoint
CREATE TABLE "notification" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"type" text NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"metadata" jsonb,
	"expires_at" timestamp,
	"isp_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment" (
	"id" text PRIMARY KEY NOT NULL,
	"invoice_id" text NOT NULL,
	"payment_number" text NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"method" "payment_method" NOT NULL,
	"gateway" text,
	"gateway_reference" text,
	"gateway_fee" numeric(10, 2) DEFAULT 0,
	"status" "payment_status" DEFAULT 'pending' NOT NULL,
	"payment_date" timestamp,
	"expires_at" timestamp,
	"metadata" jsonb,
	"notes" text,
	"isp_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "payment_payment_number_unique" UNIQUE("payment_number")
);
--> statement-breakpoint
CREATE TABLE "service_package" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"type" text NOT NULL,
	"speed" text,
	"quota" text,
	"period_days" integer NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"tax_rate" numeric(5, 2) DEFAULT 0,
	"is_active" boolean DEFAULT true NOT NULL,
	"setup_fee" numeric(10, 2) DEFAULT 0,
	"isolation_package_id" text,
	"isp_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "support_ticket" (
	"id" text PRIMARY KEY NOT NULL,
	"ticket_number" text NOT NULL,
	"customer_id" text NOT NULL,
	"assigned_to" text,
	"subject" text NOT NULL,
	"description" text NOT NULL,
	"category" text NOT NULL,
	"priority" "ticket_priority" DEFAULT 'medium' NOT NULL,
	"status" "ticket_status" DEFAULT 'open' NOT NULL,
	"resolution" text,
	"resolved_at" timestamp,
	"created_by" text NOT NULL,
	"isp_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "support_ticket_ticket_number_unique" UNIQUE("ticket_number")
);
--> statement-breakpoint
CREATE TABLE "ticket_response" (
	"id" text PRIMARY KEY NOT NULL,
	"ticket_id" text NOT NULL,
	"user_id" text NOT NULL,
	"message" text NOT NULL,
	"is_internal" boolean DEFAULT false NOT NULL,
	"attachments" jsonb,
	"created_by" text NOT NULL,
	"isp_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "email_verified" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "updated_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "role" "user_role" DEFAULT 'customer' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "address" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "last_login_at" timestamp;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "isp_id" text;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_profile" ADD CONSTRAINT "billing_profile_customer_id_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer" ADD CONSTRAINT "customer_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_service" ADD CONSTRAINT "customer_service_customer_id_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_service" ADD CONSTRAINT "customer_service_package_id_service_package_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."service_package"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hotspot_voucher" ADD CONSTRAINT "hotspot_voucher_package_id_service_package_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."service_package"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hotspot_voucher" ADD CONSTRAINT "hotspot_voucher_generated_by_user_id_fk" FOREIGN KEY ("generated_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_customer_id_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_service_id_customer_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."customer_service"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_billing_profile_id_billing_profile_id_fk" FOREIGN KEY ("billing_profile_id") REFERENCES "public"."billing_profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_invoice_id_invoice_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoice"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_ticket" ADD CONSTRAINT "support_ticket_customer_id_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_ticket" ADD CONSTRAINT "support_ticket_assigned_to_user_id_fk" FOREIGN KEY ("assigned_to") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_ticket" ADD CONSTRAINT "support_ticket_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_response" ADD CONSTRAINT "ticket_response_ticket_id_support_ticket_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "public"."support_ticket"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_response" ADD CONSTRAINT "ticket_response_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_response" ADD CONSTRAINT "ticket_response_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_log_user_id_idx" ON "audit_log" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "audit_log_action_idx" ON "audit_log" USING btree ("action");--> statement-breakpoint
CREATE INDEX "audit_log_entity_idx" ON "audit_log" USING btree ("entity");--> statement-breakpoint
CREATE INDEX "audit_log_created_at_idx" ON "audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "background_job_status_idx" ON "background_job" USING btree ("status");--> statement-breakpoint
CREATE INDEX "background_job_next_run_at_idx" ON "background_job" USING btree ("next_run_at");--> statement-breakpoint
CREATE INDEX "background_job_name_idx" ON "background_job" USING btree ("name");--> statement-breakpoint
CREATE INDEX "customer_customer_id_idx" ON "customer" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "customer_user_id_idx" ON "customer" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "customer_service_service_id_idx" ON "customer_service" USING btree ("service_id");--> statement-breakpoint
CREATE INDEX "customer_service_customer_id_idx" ON "customer_service" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "customer_service_status_idx" ON "customer_service" USING btree ("status");--> statement-breakpoint
CREATE INDEX "customer_service_next_invoice_date_idx" ON "customer_service" USING btree ("next_invoice_date");--> statement-breakpoint
CREATE INDEX "hotspot_voucher_voucher_code_idx" ON "hotspot_voucher" USING btree ("voucher_code");--> statement-breakpoint
CREATE INDEX "hotspot_voucher_username_idx" ON "hotspot_voucher" USING btree ("username");--> statement-breakpoint
CREATE INDEX "hotspot_voucher_status_idx" ON "hotspot_voucher" USING btree ("status");--> statement-breakpoint
CREATE INDEX "invoice_invoice_number_idx" ON "invoice" USING btree ("invoice_number");--> statement-breakpoint
CREATE INDEX "invoice_customer_id_idx" ON "invoice" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "invoice_status_idx" ON "invoice" USING btree ("status");--> statement-breakpoint
CREATE INDEX "invoice_due_date_idx" ON "invoice" USING btree ("due_date");--> statement-breakpoint
CREATE INDEX "network_device_ip_address_idx" ON "network_device" USING btree ("ip_address");--> statement-breakpoint
CREATE INDEX "network_device_type_idx" ON "network_device" USING btree ("type");--> statement-breakpoint
CREATE INDEX "network_device_status_idx" ON "network_device" USING btree ("status");--> statement-breakpoint
CREATE INDEX "notification_user_id_idx" ON "notification" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "notification_is_read_idx" ON "notification" USING btree ("is_read");--> statement-breakpoint
CREATE INDEX "notification_created_at_idx" ON "notification" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "payment_payment_number_idx" ON "payment" USING btree ("payment_number");--> statement-breakpoint
CREATE INDEX "payment_invoice_id_idx" ON "payment" USING btree ("invoice_id");--> statement-breakpoint
CREATE INDEX "payment_status_idx" ON "payment" USING btree ("status");--> statement-breakpoint
CREATE INDEX "payment_gateway_reference_idx" ON "payment" USING btree ("gateway_reference");--> statement-breakpoint
CREATE INDEX "support_ticket_ticket_number_idx" ON "support_ticket" USING btree ("ticket_number");--> statement-breakpoint
CREATE INDEX "support_ticket_customer_id_idx" ON "support_ticket" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "support_ticket_status_idx" ON "support_ticket" USING btree ("status");--> statement-breakpoint
CREATE INDEX "support_ticket_priority_idx" ON "support_ticket" USING btree ("priority");--> statement-breakpoint
CREATE INDEX "user_email_idx" ON "user" USING btree ("email");--> statement-breakpoint
CREATE INDEX "user_role_idx" ON "user" USING btree ("role");