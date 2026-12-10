import { Entity, PrimaryKey, Property, ManyToOne, OneToMany, Cascade, Enum, Unique, Index } from "@mikro-orm/core"
import { MedusaModel } from "@medusajs/modules-sdk"

export enum VendorKYCStatus {
  PENDING = "pending",
  VERIFIED = "verified",
  REJECTED = "rejected",
  EXPIRED = "expired",
}

export enum VendorFulfillmentType {
  OWN_INVENTORY = "own_inventory",
  DROPSHIP = "dropship",
  MARKETPLACE = "marketplace",
}

export enum VendorPayoutSchedule {
  WEEKLY = "weekly",
  BIWEEKLY = "biweekly",
  MONTHLY = "monthly",
}

export enum VendorPayoutStatus {
  PENDING = "pending",
  PROCESSING = "processing",
  COMPLETED = "completed",
  FAILED = "failed",
  CANCELLED = "cancelled",
}

@Entity({ tableName: "vendor" })
export class Vendor extends MedusaModel {
  @Property()
  user_id!: string

  @Property()
  company_name!: string

  @Property({ unique: true })
  gstin!: string

  @Property()
  pan!: string

  @Property({ nullable: true })
  iec?: string

  @Embedded(() => Address)
  address!: Address

  @Embedded(() => BankAccount)
  bank_account!: BankAccount

  @Enum(() => VendorKYCStatus)
  kyc_status: VendorKYCStatus = VendorKYCStatus.PENDING

  @OneToMany(() => VendorKYC, (kyc) => kyc.vendor, { cascade: [Cascade.ALL] })
  kyc_documents = new Collection<VendorKYC>(this)

  @Property({ type: "decimal", precision: 5, scale: 2, default: 0 })
  commission_rate: number = 0

  @Enum(() => VendorPayoutSchedule)
  payout_schedule: VendorPayoutSchedule = VendorPayoutSchedule.MONTHLY

  @Enum(() => VendorFulfillmentType)
  fulfillment_type: VendorFulfillmentType = VendorFulfillmentType.OWN_INVENTORY

  @Embedded(() => Address)
  shipping_origin!: Address

  @Embedded(() => VendorCapability)
  capabilities!: VendorCapability

  @Embedded(() => VendorRating)
  ratings!: VendorRating

  @Property({ nullable: true })
  metadata?: Record<string, any>
}

@Embeddable()
export class Address {
  @Property()
  first_name!: string

  @Property()
  last_name!: string

  @Property()
  company?: string

  @Property()
  address_1!: string

  @Property({ nullable: true })
  address_2?: string

  @Property()
  city!: string

  @Property()
  state!: string

  @Property()
  postal_code!: string

  @Property()
  country_code!: string

  @Property({ nullable: true })
  phone?: string
}

@Embeddable()
export class BankAccount {
  @Property()
  account_holder_name!: string

  @Property()
  account_number!: string

  @Property()
  ifsc_code!: string

  @Property()
  bank_name!: string

  @Property()
  branch_name!: string

  @Property({ nullable: true })
  account_type?: string
}

@Entity({ tableName: "vendor_kyc" })
export class VendorKYC extends MedusaModel {
  @ManyToOne(() => Vendor, { onDelete: "CASCADE" })
  vendor!: Vendor

  @Property()
  document_type!: string

  @Property()
  document_url!: string

  @Property({ nullable: true })
  verified_at?: Date

  @Property({ nullable: true })
  verified_by?: string

  @Property({ nullable: true })
  rejection_reason?: string
}

@Embeddable()
export class VendorCapability {
  @Property({ default: false })
  export_ready: boolean = false

  @Property({ default: false })
  domestic_ready: boolean = false

  @Property({ default: false })
  cod_supported: boolean = false

  @Property({ type: "decimal", precision: 10, scale: 2, default: 30 })
  max_order_weight_kg: number = 30
}

@Embeddable()
export class VendorRating {
  @Property({ type: "decimal", precision: 3, scale: 2, default: 0 })
  avg_rating: number = 0

  @Property({ default: 0 })
  total_orders: number = 0

  @Property({ type: "decimal", precision: 5, scale: 2, default: 0 })
  on_time_ship_rate: number = 0
}

@Entity({ tableName: "vendor_bank_account" })
export class VendorBankAccount extends MedusaModel {
  @ManyToOne(() => Vendor, { onDelete: "CASCADE" })
  vendor!: Vendor

  @Property()
  account_holder_name!: string

  @Property()
  account_number!: string

  @Property()
  ifsc_code!: string

  @Property()
  bank_name!: string

  @Property()
  branch_name!: string

  @Property({ default: true })
  is_primary: boolean = true

  @Property({ nullable: true })
  verified_at?: Date
}

@Entity({ tableName: "vendor_payout" })
export class VendorPayout extends MedusaModel {
  @ManyToOne(() => Vendor, { onDelete: "CASCADE" })
  vendor!: Vendor

  @Property({ type: "decimal", precision: 15, scale: 2 })
  amount!: number

  @Property({ type: "decimal", precision: 15, scale: 2, default: 0 })
  tds_amount: number = 0

  @Property({ type: "decimal", precision: 15, scale: 2, default: 0 })
  net_amount!: number

  @Property()
  period_start!: Date

  @Property()
  period_end!: Date

  @Enum(() => VendorPayoutStatus)
  status: VendorPayoutStatus = VendorPayoutStatus.PENDING

  @Property({ nullable: true })
  razorpayx_payout_id?: string

  @Property({ nullable: true })
  failure_reason?: string

  @Property({ nullable: true })
  processed_at?: Date

  @Property({ nullable: true })
  completed_at?: Date
}
