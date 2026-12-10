import { Entity, PrimaryKey, Property, ManyToOne, Enum, Index } from "@mikro-orm/core"
import { MedusaModel } from "@medusajs/modules-sdk"

export enum PayoutStatus {
  PENDING = "pending",
  PROCESSING = "processing",
  COMPLETED = "completed",
  FAILED = "failed",
  CANCELLED = "cancelled",
}

export enum ReconciliationStatus {
  PENDING = "pending",
  MATCHED = "matched",
  DISCREPANCY = "discrepancy",
  RESOLVED = "resolved",
}

@Entity({ tableName: "vendor_payout" })
export class VendorPayout extends MedusaModel {
  @Property()
  vendor_id!: string

  @Property({ type: "decimal", precision: 15, scale: 2 })
  gross_amount!: number

  @Property({ type: "decimal", precision: 15, scale: 2, default: 0 })
  commission_amount: number = 0

  @Property({ type: "decimal", precision: 15, scale: 2, default: 0 })
  tds_amount: number = 0

  @Property({ type: "decimal", precision: 15, scale: 2, default: 0 })
  shipping_deduction: number = 0

  @Property({ type: "decimal", precision: 15, scale: 2, default: 0 })
  gateway_fee_deduction: number = 0

  @Property({ type: "decimal", precision: 15, scale: 2 })
  net_amount!: number

  @Property()
  period_start!: Date

  @Property()
  period_end!: Date

  @Enum(() => PayoutStatus)
  status: PayoutStatus = PayoutStatus.PENDING

  @Property({ nullable: true })
  razorpayx_payout_id?: string

  @Property({ nullable: true })
  razorpayx_fund_account_id?: string

  @Property({ nullable: true })
  failure_reason?: string

  @Property({ nullable: true })
  processed_at?: Date

  @Property({ nullable: true })
  completed_at?: Date
}

@Entity({ tableName: "payout_ledger" })
export class PayoutLedger extends MedusaModel {
  @Property()
  vendor_id!: string

  @Property()
  order_id!: string

  @Property()
  line_item_id!: string

  @Property({ type: "decimal", precision: 15, scale: 2 })
  sale_amount!: number

  @Property({ type: "decimal", precision: 15, scale: 2 })
  commission_amount!: number

  @Property({ type: "decimal", precision: 15, scale: 2, default: 0 })
  tds_amount: number = 0

  @Property({ type: "decimal", precision: 15, scale: 2, default: 0 })
  shipping_deduction: number = 0

  @Property({ type: "decimal", precision: 15, scale: 2, default: 0 })
  gateway_fee_deduction: number = 0

  @Property({ type: "decimal", precision: 15, scale: 2 })
  net_amount!: number

  @Property()
  payout_id!: string

  @Property()
  status: string = "pending"
}

@Entity({ tableName: "tds_record" })
export class TDSRecord extends MedusaModel {
  @Property()
  vendor_id!: string

  @Property()
  payout_id!: string

  @Property()
  financial_year!: string

  @Property()
  quarter!: number

  @Property({ type: "decimal", precision: 15, scale: 2 })
  gross_amount!: number

  @Property({ type: "decimal", precision: 5, scale: 2 })
  tds_rate: number = 10.0

  @Property({ type: "decimal", precision: 15, scale: 2 })
  tds_amount!: number

  @Property({ nullable: true })
  challan_number?: string

  @Property({ nullable: true })
  challan_date?: Date

  @Property({ nullable: true })
  certificate_number?: string

  @Property({ nullable: true })
  certificate_date?: Date

  @Property({ default: false })
  deposited: boolean = false

  @Property({ nullable: true })
  deposited_at?: Date
}

@Entity({ tableName: "reconciliation" })
export class Reconciliation extends MedusaModel {
  @Property()
  vendor_id!: string

  @Property()
  period_start!: Date

  @Property()
  period_end!: Date

  @Property({ type: "decimal", precision: 15, scale: 2 })
  expected_amount!: number

  @Property({ type: "decimal", precision: 15, scale: 2 })
  actual_amount!: number

  @Property({ type: "decimal", precision: 15, scale: 2, default: 0 })
  discrepancy: number = 0

  @Enum(() => ReconciliationStatus)
  status: ReconciliationStatus = ReconciliationStatus.PENDING

  @Property({ type: "jsonb", nullable: true })
  discrepancies?: ReconciliationDiscrepancy[]

  @Property({ nullable: true })
  resolved_at?: Date

  @Property({ nullable: true })
  resolved_by?: string
}

export interface ReconciliationDiscrepancy {
  type: "missing_order" | "amount_mismatch" | "duplicate" | "fee_mismatch"
  order_id: string
  expected: number
  actual: number
  description: string
}
