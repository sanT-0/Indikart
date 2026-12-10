import { Entity, PrimaryKey, Property, Enum, Index, Unique } from "@mikro-orm/core"
import { MedusaModel } from "@medusajs/modules-sdk"

export enum ExportDocType {
  COMMERCIAL_INVOICE = "commercial_invoice",
  PACKING_LIST = "packing_list",
  CERTIFICATE_OF_ORIGIN = "certificate_of_origin",
  SHIPPING_BILL = "shipping_bill",
  BRC_FIRC = "brc_firc",
}

export enum ShippingBillStatus {
  DRAFT = "draft",
  SUBMITTED = "submitted",
  ASSESSED = "assessed",
  PAID = "paid",
  LET_EXPORT_ORDER = "let_export_order",
  EXPORTED = "exported",
}

@Entity({ tableName: "hs_code" })
export class HSCode extends MedusaModel {
  @Property({ unique: true })
  code!: string

  @Property()
  description!: string

  @Property({ nullable: true })
  parent_code?: string

  @Property({ default: 0 })
  level: number = 0

  @Property({ default: true })
  is_active: boolean = true

  @Property({ nullable: true })
  gst_rate?: number

  @Property({ nullable: true })
  export_policy?: string

  @Property({ nullable: true })
  import_policy?: string

  @Property({ type: "jsonb", nullable: true })
  metadata?: Record<string, any>
}

@Entity({ tableName: "product_export_compliance" })
export class ProductExportCompliance extends MedusaModel {
  @Property({ unique: true })
  product_id!: string

  @Property({ default: true })
  is_exportable: boolean = true

  @Property()
  hs_code!: string

  @Property({ default: "IN" })
  origin_country: string = "IN"

  @Property({ nullable: true })
  manufacturer?: string

  @Property({ type: "jsonb", nullable: true })
  certifications?: string[]

  @Property({ default: false })
  requires_license: boolean = false

  @Property({ nullable: true })
  license_type?: string

  @Property({ nullable: true })
  license_number?: string

  @Property({ nullable: true })
  license_expiry?: Date

  @Property({ type: "jsonb", nullable: true })
  restricted_countries?: string[]

  @Property({ nullable: true })
  restricted_ports?: string[]

  @Property({ type: "decimal", precision: 5, scale: 2, default: 0 })
  export_price_adjustment: number = 0

  @Property({ nullable: true })
  export_brand_name?: string
}

@Entity({ tableName: "commercial_invoice" })
export class CommercialInvoice extends MedusaModel {
  @Property({ unique: true })
  order_id!: string

  @Property()
  invoice_number!: string

  @Property()
  invoice_date!: Date

  @Property()
  seller_name!: string

  @Property()
  seller_address!: string

  @Property()
  seller_gstin!: string

  @Property()
  seller_iec!: string

  @Property()
  buyer_name!: string

  @Property()
  buyer_address!: string

  @Property()
  buyer_country!: string

  @Property({ nullable: true })
  buyer_tax_id?: string

  @Property({ type: "jsonb" })
  items!: CommercialInvoiceItem[]

  @Property({ type: "decimal", precision: 15, scale: 2 })
  total_value!: number

  @Property()
  currency_code!: string

  @Property({ type: "decimal", precision: 10, scale: 6 })
  exchange_rate!: number

  @Property({ nullable: true })
  incoterms?: string

  @Property({ nullable: true })
  port_of_loading?: string

  @Property({ nullable: true })
  port_of_discharge?: string

  @Property({ nullable: true })
  vessel_flight?: string

  @Property({ nullable: true })
  pdf_url?: string

  @Property({ default: false })
  is_submitted: boolean = false
}

export interface CommercialInvoiceItem {
  hs_code: string
  description: string
  quantity: number
  unit: string
  unit_price: number
  total_price: number
  origin_country: string
  weight_kg: number
}

@Entity({ tableName: "packing_list" })
export class PackingList extends MedusaModel {
  @Property({ unique: true })
  order_id!: string

  @Property()
  list_number!: string

  @Property()
  list_date!: Date

  @Property({ type: "jsonb" })
  packages!: PackingListPackage[]

  @Property({ type: "decimal", precision: 10, scale: 2 })
  total_weight_kg!: number

  @Property({ type: "decimal", precision: 10, scale: 2 })
  total_volume_cbm!: number

  @Property({ nullable: true })
  pdf_url?: string
}

export interface PackingListPackage {
  package_number: string
  package_type: string
  quantity: number
  length_cm: number
  width_cm: number
  height_cm: number
  weight_kg: number
  items: { hs_code: string; description: string; quantity: number }[]
}

@Entity({ tableName: "certificate_of_origin" })
export class CertificateOfOrigin extends MedusaModel {
  @Property({ unique: true })
  order_id!: string

  @Property()
  coo_number!: string

  @Property()
  issue_date!: Date

  @Property()
  expiry_date!: Date

  @Property()
  issuing_authority!: string

  @Property()
  preferential_treatment!: string

  @Property({ nullable: true })
  pdf_url?: string

  @Property({ default: false })
  is_submitted: boolean = false
}

@Entity({ tableName: "shipping_bill" })
export class ShippingBill extends MedusaModel {
  @Property({ unique: true })
  order_id!: string

  @Property()
  sb_number!: string

  @Property()
  sb_date!: Date

  @Property()
  iec_number!: string

  @Property()
  ad_code!: string

  @Property()
  port_code!: string

  @Enum(() => ShippingBillStatus)
  status: ShippingBillStatus = ShippingBillStatus.DRAFT

  @Property({ type: "jsonb" })
  items!: ShippingBillItem[]

  @Property({ type: "decimal", precision: 15, scale: 2 })
  total_fob_value!: number

  @Property({ type: "decimal", precision: 15, scale: 2, default: 0 })
  duty_amount: number = 0

  @Property({ nullable: true })
  assessed_at?: Date

  @Property({ nullable: true })
  let_export_order_date?: Date

  @Property({ nullable: true })
  exported_at?: Date

  @Property({ nullable: true })
  pdf_url?: string

  @Property({ nullable: true })
  acknowledgment_number?: string
}

export interface ShippingBillItem {
  hs_code: string
  description: string
  quantity: number
  unit: string
  fob_value: number
  weight_kg: number
  export_scheme?: string
}

@Entity({ tableName: "export_license" })
export class ExportLicense extends MedusaModel {
  @Property({ unique: true })
  vendor_id!: string

  @Property()
  license_type!: string

  @Property()
  license_number!: string

  @Property()
  issued_by!: string

  @Property()
  issue_date!: Date

  @Property()
  expiry_date!: Date

  @Property({ type: "jsonb", nullable: true })
  covered_hs_codes?: string[]

  @Property({ type: "jsonb", nullable: true })
  covered_countries?: string[]

  @Property({ nullable: true })
  pdf_url?: string

  @Property({ default: true })
  is_active: boolean = true
}

@Entity({ tableName: "brc_firc" })
export class BRC_FIRC extends MedusaModel {
  @Property({ unique: true })
  order_id!: string

  @Property()
  vendor_id!: string

  @Property()
  type!: "BRC" | "FIRC"

  @Property()
  reference_number!: string

  @Property()
  issue_date!: Date

  @Property()
  bank_name!: string

  @Property({ type: "decimal", precision: 15, scale: 2 })
  amount_inr!: number

  @Property({ type: "decimal", precision: 15, scale: 2 })
  amount_foreign!: number

  @Property()
  foreign_currency!: string

  @Property({ type: "decimal", precision: 10, scale: 6 })
  exchange_rate!: number

  @Property({ nullable: true })
  pdf_url?: string

  @Property({ default: false })
  is_submitted_to_bank: boolean = false
}
